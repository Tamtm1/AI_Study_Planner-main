# 🤖 AI Study Planner — Personalization System

Hệ thống **AI-driven Personalization System for Out-of-Class Study Planning for Middle School Students** (C2SE.20 — Đại học Duy Tân).

Gợi ý và tối ưu hóa kế hoạch học tập ngoài giờ cho học sinh THCS ứng dụng mô hình AI (Google Gemini) và thuật toán phân bổ thời gian học tập.

---

## Bản local hiện tại

**Bản local sau audit A1–A12:** Study Player có autosave/resume, bài luyện/exit ticket, hai lượt luyện liên tiếp, chấm xác định và phụ huynh đánh giá tự luận theo rubric. Thời gian tương tác có heartbeat; completion gốc và luyện thêm được báo cáo riêng. Planner `greedy-topics-v7` xếp theo thời lượng thật và dùng cùng bộ phân bổ với preview.

Kho mặc định `local-v2.json` phủ **449/449 Topic**, gồm **456 unit / 2.752 câu**: 304 bài học có biến thể exit và 152 hoạt động không chấm điểm học thuật; có 32 quan hệ tiên quyết. `reviews-v2.json` ghi phê duyệt đúng hash/version theo chỉ đạo của chủ dự án; không phải thẩm định độc lập của giáo viên/chuyên gia. Version/attempt cũ được giữ nguyên. Ngoại ngữ 1 dùng Tiếng Anh; Giáo dục địa phương tiếp tục khóa khi chưa có nguồn tỉnh/thành.

Xem [báo cáo sửa A1–A12 và kiểm chứng](document/PROJECT_COMPLETION_REPORT.md), [contract thuật toán/review/thời gian](document/LEARNING_CONTRACT.md), [nghiệm thu](document/LEARNING_ACCEPTANCE.md) và [nội dung](document/learning-content/README.md). Deploy server để sau; screen reader thủ công và hosted CI phải có bằng chứng riêng.

Từ thư mục gốc, sau khi cài dependencies/cấu hình secrets:

```bash
backend/.venv/bin/python scripts/dev_local.py
```

Mở `http://127.0.0.1:5173`; tạo/tái tạo kế hoạch mới để nhận bài học tương tác. Task cũ giữ nhãn legacy. Ctrl+C dừng stack do lệnh này tạo. Deploy vẫn để sau.

Ứng dụng có đầy đủ luồng phụ huynh → cấu hình → tạo/tái tạo kế hoạch → học sinh thực hiện → tiến độ/báo cáo/lịch sử trên D1 local. Giao diện dành cho cả hai vai trò, desktop/điện thoại và sáng/tối; font Tiếng Việt lưu trong dự án. Có cấp/reset tài khoản học sinh, quên/đổi mật khẩu phụ huynh, dời lịch/học bù, vòng đời mục tiêu, báo cáo tuần, Pomodoro 25/5/15 phút và planner v7 dùng mức mục tiêu môn/ngày ôn. D1 chặn ghi lặp tiến độ và chồng giờ khi nhiều người thao tác.

**Chạy từ thư mục gốc khi đã cài thư viện/cấu hình:**

```bash
backend/.venv/bin/python scripts/dev_local.py
```

Mở `http://127.0.0.1:5173`; Ctrl+C dừng Worker, API và frontend, giữ dữ liệu. Xem [hướng dẫn local](document/LOCAL_GUIDE.md) và [test full luồng](document/FULL_FLOW_TEST_GUIDE.md). Server được triển khai sau theo yêu cầu của người dùng.

## 🏗️ Tech Stack

| Layer | Technology | Deploy Platform |
|---|---|---|
| **Frontend** | Vite + React 19 + TypeScript + Ant Design 6 | **Cloudflare Pages** |
| **State & Data** | Zustand + TanStack React Query v5 + Axios | — |
| **Backend** | FastAPI + Python 3.11; SQLAlchemy chỉ còn ở route legacy | **Render** (Web Service) |
| **Database** | Cloudflare D1 qua private Worker adapter | **Cloudflare D1** |
| **AI / Scheduling** | Greedy planner v7; Gemini bổ sung gợi ý theo lớp/mức học/phản hồi. Solver OR-Tools cũ lưu trong archive. | — |
| **CI / CD** | GitHub Actions (`backend.yml`, `frontend.yml`) | GitHub |

---

## 📁 Cấu trúc thư mục

```
AI_Study_Planner/
├── .github/workflows/      # GitHub Actions CI/CD (Render & Cloudflare Pages)
├── backend/                # FastAPI Application
│   ├── migrations/         # Schema D1 và seed đang chạy
│   ├── alembic/            # SQLite legacy, không migrate D1
│   ├── app/                # Source code (api, core, models, repositories, services...)
│   └── tests/              # Unit & Integration tests
├── frontend/               # React + TypeScript + Vite
│   ├── public/             # Static assets & _redirects (Cloudflare Pages SPA routing)
│   └── src/                # Features, components, router, stores
├── document/               # Tài liệu dự án
│   ├── backend/            # Hướng dẫn setup & cấu trúc backend
│   ├── frontend/           # Hướng dẫn setup & cấu trúc frontend
│   └── CodeReview/         # Tiêu chuẩn & Checklist review code (Senior Dev standard)
└── render.yaml             # Render Blueprint IaC configuration
```

---

## 🚀 Khởi chạy nhanh ở môi trường Local

Cách chạy một lệnh và chuẩn bị lần đầu: [LOCAL_GUIDE.md](document/LOCAL_GUIDE.md). Các cách chạy khác:

### Docker Compose (Worker + D1 local + FastAPI + Vite)

Trên máy đã cài Docker Compose, chạy từ thư mục gốc:

```bash
cp .env.compose.example .env.compose
# Đổi SECRET_KEY và D1_ADAPTER_SECRET; GEMINI_API_KEY có thể để trống.
# Nội dung mặc định là release owner-approved; đặt LEARNING_CONTENT_PREVIEW=true để thử preview.
docker compose --env-file .env.compose up --build
```

Frontend: `http://127.0.0.1:5173`; FastAPI: `http://127.0.0.1:8000/docs`; Worker: `http://127.0.0.1:8787/health` (cần secret). Compose áp dụng migration vào **D1 local** lúc Worker khởi động và giữ dữ liệu trong volume `d1_state`. `docker compose --env-file .env.compose down` tắt dịch vụ nhưng giữ dữ liệu. Cần để trống các cổng 5173/8000/8787 trước khi chạy Compose. Compose đã được build/chạy với D1 thật trong container ở môi trường thử riêng ngày 17/10; kiểm tra recreate giữ dữ liệu và HTTP smoke xem trong báo cáo nghiệm thu. Không dùng `down -v` nếu cần giữ dữ liệu.

Các bước bên dưới là cách chạy từng dịch vụ không cần Docker.

### Yêu cầu tiên quyết
- **Node.js**: 24 (đã kiểm thử; Worker test dùng node:sqlite) và `npm`
- **Python**: >= 3.11.x

### 1. D1 adapter local

```bash
cd cloudflare/d1-adapter
npm ci
cp .dev.vars.example .dev.vars
# Đặt GATEWAY_SECRET thành một giá trị riêng cho máy local.
npm run migrate:local
npm run dev
```

Chỉ dùng `--local` khi thử nghiệm. Adapter có secret ở server và không nhận SQL tùy ý. Không chạy migration `--remote` trước khi đối chiếu đúng database ID và sao lưu D1 remote.

### 2. Backend (FastAPI)

```bash
cd backend

# Tạo và kích hoạt virtual environment
python -m venv .venv
# Trên Windows (PowerShell):
.venv\Scripts\Activate.ps1
# Trên Linux/macOS:
source .venv/bin/activate

# Cài đặt dependencies
pip install -r requirements.txt

# Cấu hình file môi trường
copy .env.example .env   # Windows
# cp .env.example .env   # Linux/macOS

# Sửa DATA_BACKEND=d1, D1_ADAPTER_URL và D1_ADAPTER_SECRET trong .env.
# D1_ADAPTER_SECRET phải giống GATEWAY_SECRET trong cloudflare/d1-adapter/.dev.vars.
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- API liveness: `http://localhost:8000/health`
- Kiểm tra kết nối nguồn dữ liệu: `http://localhost:8000/ready` (trả 503 nếu D1/SQLite không sẵn sàng)
- Swagger UI Documentation: `http://localhost:8000/docs`

`DATA_BACKEND=sqlite` giữ cho test/route legacy; app chạy nghiệp vụ qua `DATA_BACKEND=d1`. Có auth, hồ sơ, cấp/đặt lại mật khẩu học sinh, môn/nhánh/lịch/mục tiêu, kế hoạch, task feedback, tiến độ và dashboard. D1 có 36 migration; catalog gồm 449 Topic, 67 lựa chọn Tin học/Công nghệ/thể thao. Planner chỉ chọn nội dung hợp lệ của nhánh đã chọn. Learning Engine có Study Player, bài luyện/exit ticket, chấm và evidence phía server, báo cáo phụ huynh, Gemini Tutor/Authoring có quota, cache và fallback. Kho nội dung local có 456 bài/2.752 câu, phủ 449 Topic; 392 bài do Gemini tạo và sau đó được chủ dự án duyệt theo receipt hash. V2 kế thừa baseline đã được owner duyệt, thêm 304 version học thuật mới với receipt `reviews-v2.json` đúng hash/version theo standing approval; không phải review độc lập của giáo viên/chuyên gia. Xem [coverage nội dung](document/learning-content/coverage-v2.json), [biên bản nghiệm thu Learning Engine](document/LEARNING_ACCEPTANCE.md) và [kiểm kê chương trình](document/CURRICULUM_COVERAGE.md). Ngoại ngữ 1 là Tiếng Anh; Giáo dục địa phương khóa chờ tỉnh/thành; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi. Chưa triển khai D1 remote.

Xem [phạm vi phát hành bản nháp](document/RELEASE_SCOPE_DRAFT.md) để biết giới hạn nội dung và các cổng còn phải qua trước production. [Hàng đợi 449 Topic](document/CURRICULUM_REVIEW_QUEUE.csv) ghi nhận owner sign-off cho phạm vi/catalog; điều này không thay thế xác nhận sư phạm độc lập.

Refresh token được lưu bằng cookie HttpOnly; access token chỉ giữ trong bộ nhớ trình duyệt. Pages Function `/api/v1/*` cho frontend gọi API cùng origin trong production; cần đặt runtime `API_ORIGIN` ở Pages trỏ tới FastAPI Render. `render.yaml` đã chuẩn bị `DATA_BACKEND=d1` và secret adapter nhưng chưa được triển khai với D1 remote.

Để chạy smoke test D1 local khi adapter đang mở:

```bash
cd backend
.venv/bin/python ../scripts/smoke_d1_local.py
.venv/bin/python ../scripts/smoke_curriculum_variants.py
.venv/bin/python ../scripts/verify_curriculum_catalog.py
# Dừng các thao tác ghi trong lúc diễn tập restore:
.venv/bin/python ../scripts/verify_d1_restore.py
```

Kiểm tra Gemini bằng một task Toán giả lập, không dùng dữ liệu học sinh: sau khi cài `backend/requirements.txt` và cấu hình `GEMINI_API_KEY`, chạy `cd backend && .venv/bin/python ../scripts/smoke_gemini.py --live`. Lệnh này gửi **một** request thật; kết quả `generated` nghĩa là Gemini đã trả gợi ý hợp lệ, `fallback` nghĩa là planner đã chuyển sang gợi ý hệ thống. Không chạy lệnh này trong CI mặc định. `GEMINI_TIMEOUT_SECONDS` phải từ 10 giây trở lên; mặc định là 20 giây. Khi tạo/tái tạo plan, Worker D1 cho phép tối đa 10 lần thử Gemini mỗi tài khoản phụ huynh mỗi ngày UTC (`GEMINI_DAILY_REQUEST_LIMIT` trong `cloudflare/d1-adapter/wrangler.toml`); hết hạn mức vẫn tạo plan bằng gợi ý hệ thống. Smoke Gemini độc lập không dùng hạn mức này.

### 3. Frontend (React + Vite)

```bash
cd frontend

# Cài đặt dependencies
npm install

# Cấu hình biến môi trường
copy .env.example .env   # Windows
# cp .env.example .env   # Linux/macOS

# Khởi chạy Vite Dev Server
npm run dev
```
- Frontend: `http://localhost:5173`

---

## 🚀 CI/CD & Deployment

Kiểm tra nhanh trước khi push, chạy từ thư mục gốc:

```bash
python3 scripts/check_local.py quick
```

Lệnh chạy lint/unit/build bằng dependencies local. Khi cần kiểm tra toàn bộ E2E Linux, mở Docker Desktop rồi chạy `python3 scripts/check_local.py all`; đây là bước tùy chọn, không chặn deploy. Cách chạy riêng một browser và đọc report/trace: [hướng dẫn kiểm tra Linux](document/CI_LINUX_CHECKS_2026-10-18.md).

Dự án đã tích hợp sẵn GitHub Actions:
- **Backend**: PR/Push chạy Ruff, Pytest, Worker test, smoke D1/catalog/nhánh và diễn tập restore. Push lên `main` tự gọi Render Deploy Hook sau khi cả backend và frontend đều qua. PR không deploy; có thể chạy lại thủ công bằng `workflow_dispatch` trên `main` với `deploy=true`. Cần đặt secret GitHub `RENDER_DEPLOY_HOOK_URL` trong environment `production` và chuẩn bị D1 remote trước khi push.
- **Frontend**: workflow backend gọi `frontend-checks.yml` để chạy lint, unit test, TypeScript và Vite build một lần; workflow kiểm tra này không chứa job deploy bị skip. Khi push `main` qua cả backend/frontend checks, job `deploy-frontend` deploy chính artifact đã kiểm tra lên Cloudflare Pages, độc lập với kết quả gọi Render Deploy Hook; PR không deploy. Có thể chạy workflow **Frontend CI/CD - Cloudflare Pages** thủ công trên `main` để kiểm tra và deploy, không cần chọn thêm checkbox. GitHub environment `production` cần `CLOUDFLARE_API_TOKEN` và `CLOUDFLARE_ACCOUNT_ID`; Pages production cần biến runtime `API_ORIGIN` trỏ tới HTTPS origin backend Render. Render Deploy Hook chỉ kích hoạt triển khai, không đảm bảo backend đã sẵn sàng; kiểm tra `/ready` sau khi Render hoàn tất.
- **Browser/Compose tùy chọn**: vào Actions → **Optional browser and Compose acceptance** → **Run workflow** khi cần kiểm tra năm cấu hình trình duyệt và Docker Compose. Các job này không chạy khi push/PR và không nằm trong điều kiện deploy Render. Nếu ruleset/branch protection cũ vẫn yêu cầu các check Browser E2E/Compose, bỏ chúng khỏi danh sách required checks trong GitHub Settings.

---

## 📖 Tài liệu dự án (Documentation)

- 📘 [Hướng dẫn chi tiết Setup Backend](./document/backend/SETUP_GUIDE.md)
- 🧭 [Quy tắc interval và slot preview](./document/planner-algorithm.md)
- 🏗️ [Kiến trúc MVP hiện tại](./document/architecture.md)
- 🗃️ [Schema và migration D1](./document/database.md)
- 📡 [Tổng quan API](./document/api.md)
- 💻 [Chạy và nghiệm thu local](./document/LOCAL_GUIDE.md)
- ✅ [Test đầy đủ luồng chức năng](./document/FULL_FLOW_TEST_GUIDE.md)
- 🔧 [Vận hành, backup/restore và rollback](./document/OPERATIONS_RUNBOOK.md)
- ⚛️ [Hướng dẫn chi tiết Setup Frontend](./document/frontend/SETUP_GUIDE.md)
- 🧐 [Senior Dev Code Review Rules & Guidelines](./document/CodeReview/CODE_REVIEW_GUIDELINES.md)
