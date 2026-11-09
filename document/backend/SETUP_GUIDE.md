# Chạy và phát triển backend FastAPI

Backend sản phẩm dùng **Cloudflare D1** qua Worker adapter. SQLite/SQLAlchemy trong repo chỉ phục vụ các route và bài test legacy; không phải database triển khai của planner. Cấu trúc và trạng thái migration xem [database.md](../database.md).

## Yêu cầu

- Python 3.11 trở lên; Node.js 24 (đã kiểm thử, gồm node:sqlite) và npm cho Wrangler D1 local.
- Ba cổng local còn trống: Worker `8787`, FastAPI `8000`, Vite `5173`.
- Docker chỉ cần nếu dùng [Compose](../../README.md#docker-compose-worker--d1-local--fastapi--vite).

## Chạy D1 local, FastAPI và frontend

Terminal 1, từ thư mục gốc:

```bash
cd cloudflare/d1-adapter
npm ci
cp .dev.vars.example .dev.vars
# Đặt GATEWAY_SECRET riêng cho local trong .dev.vars.
npm run migrate:local
npm run dev
```

Terminal 2:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Đặt DATA_BACKEND=d1, D1_ADAPTER_URL=http://127.0.0.1:8787.
# D1_ADAPTER_SECRET phải trùng GATEWAY_SECRET ở Worker.
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Terminal 3:

```bash
cd frontend
npm ci
cp .env.example .env
# VITE_API_BASE_URL=http://127.0.0.1:8000 cho local.
npm run dev
```

Trên Windows, dùng `py -3.11 -m venv .venv`, `.venv\Scripts\Activate.ps1` và `Copy-Item .env.example .env`; các lệnh còn lại tương tự. Không đưa `D1_ADAPTER_SECRET`, `SECRET_KEY` hoặc `GEMINI_API_KEY` vào frontend.

FastAPI: `/health` chỉ kiểm tra tiến trình; `/ready` gọi Worker và D1, trả 503 nếu nguồn dữ liệu chưa sẵn sàng; `/docs` là OpenAPI. Worker `/health` yêu cầu `x-gateway-secret`, vì Worker không phải API công khai cho browser.

## Cấu hình chính

| Biến backend | Giá trị local | Vai trò |
|---|---|---|
| `DATA_BACKEND` | `d1` | Dùng các luồng sản phẩm trên D1. |
| `D1_ADAPTER_URL` | `http://127.0.0.1:8787` | Worker adapter đang chạy. |
| `D1_ADAPTER_SECRET` | Trùng `GATEWAY_SECRET` | Xác thực FastAPI → Worker. |
| `SECRET_KEY` | Chuỗi ngẫu nhiên riêng | Ký access/refresh JWT. |
| `CORS_ORIGINS` | Mảng JSON chứa frontend origin | Kiểm tra CORS và Origin của refresh/logout. |
| `GEMINI_API_KEY` | Có thể để trống | Gợi ý AI khi đã cấu hình; planner fallback khi trống/lỗi. |
| `GEMINI_MODEL`, `GEMINI_TIMEOUT_SECONDS` | Xem `.env.example` | Model và thời gian chờ, tối thiểu 10 giây. |
| `FRONTEND_URL` | `http://127.0.0.1:5173` | Origin tạo liên kết đặt lại mật khẩu. |
| `MAIL_BACKEND`, `MAIL_OUTBOX_DIR` | `file`, `.local/mail-outbox` | MIME email local, không gửi ra ngoài; mở `.eml` bằng ứng dụng email. |
| `PASSWORD_RESET_MINUTES` | `30` | Link dùng một lần, TTL 5–60 phút. |
| `SMTP_*`, `MAIL_FROM` | Để trống SMTP khi local | Server yêu cầu SMTP với STARTTLS, frontend HTTPS. |

`backend/.env`, `cloudflare/d1-adapter/.dev.vars` và `.env.compose` là file local không đưa lên Git. Adapter giới hạn mặc định 10 lần thử Gemini mỗi tài khoản phụ huynh/ngày UTC; hết lượt vẫn có kế hoạch với gợi ý hệ thống.

## Kiểm thử

```bash
cd backend
.venv/bin/ruff check app/ tests/ ../scripts/
DATA_BACKEND=sqlite DATABASE_URL='sqlite+aiosqlite:///:memory:' ENVIRONMENT=test APP_DEBUG=false .venv/bin/python -m pytest -q
.venv/bin/python ../scripts/smoke_d1_local.py
.venv/bin/python ../scripts/smoke_curriculum_variants.py
.venv/bin/python ../scripts/verify_curriculum_catalog.py
.venv/bin/python ../scripts/verify_d1_restore.py
```

Lệnh smoke cần Worker D1 local và migration đã chạy. Bộ pytest hiện gồm các bài legacy SQLite cùng unit planner; bắt buộc đặt môi trường test như trên để không dùng nhầm `.env` D1. Để thử Gemini thật độc lập với dữ liệu học sinh, xem [README](../../README.md). E2E browser ở [hướng dẫn frontend](../frontend/SETUP_GUIDE.md).

## Triển khai

`render.yaml` và workflow backend đã chuẩn bị FastAPI, nhưng **chưa triển khai trên D1 remote**. Kiểm tra chỉ đọc ngày 04/10/2026 cho thấy hai account Cloudflare đang đăng nhập không có D1 trùng tên hoặc UUID trong Wrangler config. Khi đã xác minh đúng account/database, làm theo [hướng dẫn cấu hình và triển khai](../CONFIG_AND_DEPLOYMENT_GUIDE.md): backup, thử restore trên bản sao, migrate D1, deploy Worker, cấu hình Render, kiểm tra `/ready`, rồi mới triển khai Pages và chạy UAT. Không chạy migration remote chỉ dựa vào tên database. Secrets staging/production cần ≥32 ký tự, HTTPS và CORS origin chính xác; xem [runbook](../OPERATIONS_RUNBOOK.md).

Nếu port bị chiếm, đổi cổng backend và sửa `VITE_API_BASE_URL`; nếu Worker trả 401, đối chiếu hai gateway secret; nếu `/ready` trả 503, kiểm tra Worker và D1 local trước. Không dùng `alembic upgrade` để tạo schema D1.
