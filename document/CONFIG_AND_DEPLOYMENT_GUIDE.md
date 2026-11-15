# Hướng Dẫn Cấu Hình & Triển Khai Toàn Diện (Deployment & Config Guide)

Tài liệu cấu hình local cho FastAPI → private Worker adapter → Cloudflare D1. Luồng này đã được kiểm thử với D1 local; adapter và migration mới chưa được triển khai lên remote.

Cách dựng cả ba dịch vụ cùng lúc: từ thư mục gốc chạy `cp .env.compose.example .env.compose`, đặt hai secret local trong file mới, sau đó `docker compose --env-file .env.compose up --build`. Compose dùng Worker Wrangler với D1 **local** và volume lưu dữ liệu, không kết nối D1 remote; mặc định nhập 456 unit có receipt owner-approved. Đây là blanket owner approval, không phải review sư phạm độc lập. Đặt `LEARNING_CONTENT_PREVIEW=true` trong `.env.compose` để chạy acceptance path với nội dung ở trạng thái draft preview. Máy phát triển dùng để soạn cấu hình chưa cài Docker nên bước chạy container vẫn cần xác nhận trên máy có Docker; xem [README](../README.md#docker-compose-worker--d1-local--fastapi--vite).

---

## 1. Thông Tin Dịch Vụ Cloudflare

| Thông số | Giá trị | Mục đích sử dụng |
|---|---|---|
| **Account ID** | Chưa xác minh cho dự án này | Cần xác định account chứa D1 trước khi thao tác remote |
| **API Token** | `YOUR_CLOUDFLARE_API_TOKEN` | Token điều khiển Pages và D1 |
| **Pages Project** | `ai-study-planner` | Tên dự án Cloudflare Pages |
| **Production Domain** | `https://ai-study-planner-2wk.pages.dev` | Domain được ghi trong cấu hình cũ; cần kiểm tra lại sau deploy |
| **D1 Database Name** | `study_planner_db` trong cả hai Wrangler configs | Remote UUID vẫn phải được xác minh trước khi backup hoặc migrate |

---

## 2. Thiết Lập GitHub Secrets (Cho CI/CD)

PR/Push chỉ chạy kiểm thử. Deploy cần chạy thủ công `workflow_dispatch` trên `main` với `deploy=true` sau khi đối soát D1 remote, backup, migrate và cấu hình dịch vụ. Cần đặt các secrets sau cho môi trường `production`:

Truy cập: **GitHub Repo → Settings → Secrets and variables → Actions** và thêm:

1. `CLOUDFLARE_API_TOKEN`:
   ```
   YOUR_CLOUDFLARE_API_TOKEN
   ```
2. `CLOUDFLARE_ACCOUNT_ID`:
   ```
   <ACCOUNT_ID_CHUA_XAC_MINH>
   ```
3. `RENDER_DEPLOY_HOOK_URL`: *(Lấy từ Render Dashboard → Web Service → Settings → Deploy Hook)*

---

## 3. Khởi Tạo Cơ Sở Dữ Liệu Cloudflare D1

### D1 local (không dùng tài khoản Cloudflare)

```bash
cd cloudflare/d1-adapter
npm ci
cp .dev.vars.example .dev.vars
# Đổi GATEWAY_SECRET trong .dev.vars thành một chuỗi ngẫu nhiên.
npm run migrate:local
npm run dev
```

Migrations hiện gồm `0001`–`0035`: 56 môn/lớp, 449 Topic, 67 nhánh Tin học/Công nghệ/thể thao và schema cho Learning Engine (version nội dung, attempt, evidence/mastery, Gemini quota/audit, giới hạn planner). D1 local đã qua cài mới/nâng cấp/restore ở các lượt kiểm thử; seed preview có tính lặp. Adapter chỉ nhận lệnh nghiệp vụ cố định với `x-gateway-secret`, browser gọi FastAPI. Ngoại ngữ 1 là Tiếng Anh; Giáo dục địa phương khóa chờ tỉnh/thành; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi. Catalog và coverage bài học là hai phạm vi khác nhau; xem [kiểm kê chương trình](CURRICULUM_COVERAGE.md) và [coverage bài học](learning-content/coverage.json).

**Remote:** `scripts/setup_cloudflare_d1.ps1` chỉ xác minh token và so khớp name/UUID với hai Wrangler configs; script không tạo database hay áp dụng migration. Repo cấu hình D1 `study_planner_db` với UUID `e7dce4e1-c20e-4233-8095-be89d99aa0b1`. Kiểm tra chỉ đọc ngày 04/10/2026 trên hai account Cloudflare hiện đăng nhập cho thấy **không account nào có D1 cùng tên hoặc UUID này**. Cần account của riêng AI Study Planner hoặc xác nhận đây là database chưa được tạo. Nếu dự án dùng D1 mới, cập nhật đồng bộ hai Wrangler configs sau khi xác minh quyền sở hữu; không áp dụng migration lên một D1 chỉ vì tên giống nhau. Chưa có backup, migration hay deployment remote cho dự án này. Token Cloudflare cũ từng nằm trong file tracked và cần được thu hồi nếu đã dùng thật.

Trên macOS/Linux có thể kiểm tra read-only bằng `python scripts/verify_d1_remote.py --account-id <ACCOUNT_ID>` từ thư mục gốc. Script đọc hai Wrangler configs và danh sách D1 remote, trả lỗi nếu tên/UUID không khớp; không tạo database. Trên Windows có thể dùng `scripts/setup_cloudflare_d1.ps1`.

Sau khi name/UUID remote khớp cả hai Wrangler configs, chạy script xác minh ở trên rồi xuất bản sao SQL bằng Wrangler đang cài trong `cloudflare/d1-adapter`:

```bash
mkdir -p backups
cd cloudflare/d1-adapter
./node_modules/.bin/wrangler d1 export DB --remote --output ../../backups/d1-before-migration.sql
```

`backups/` đã được gitignore vì file export có thể chứa dữ liệu học sinh. Kiểm tra file có schema và dữ liệu dự kiến, đối chiếu bảng `d1_migrations` và số dòng quan trọng trước khi chạy `wrangler d1 migrations apply DB --remote`. Thử phục hồi bản export trên database staging riêng trước khi cần phục hồi production; không chạy `d1 execute DB --remote --file <backup>` lên production nếu chưa xác nhận mục tiêu và trạng thái dữ liệu hiện tại. Sau khi adapter được deploy với D1 binding đã kiểm tra, đặt URL Worker và secret chung vào Render; khi `/ready` đạt, cấu hình `API_ORIGIN` ở Pages rồi chạy smoke staging trước khi phát hành frontend.

---

## 4. Cấu Hình Biến Môi Trường Backend (.env)

File `backend/.env` được giữ cục bộ trên máy và đã được thêm vào `.gitignore` để không bao giờ bị lộ:

```ini
APP_NAME=AI Study Planner (Local Dev)
APP_DEBUG=false
ENVIRONMENT=development
SECRET_KEY=replace-with-a-random-local-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
REFRESH_TOKEN_EXPIRE_DAYS=7

# D1 là nguồn dữ liệu cho các route đã chuyển đổi
DATA_BACKEND=d1
D1_ADAPTER_URL=http://127.0.0.1:8787
D1_ADAPTER_SECRET=use-the-same-value-as-GATEWAY_SECRET
# Chỉ dùng cho test/route legacy khi DATA_BACKEND=sqlite
DATABASE_URL=sqlite+aiosqlite:///./study_planner.db

# Gemini AI API Key
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_TIMEOUT_SECONDS=20

# CORS
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173","https://ai-study-planner-2wk.pages.dev","https://ai-study-planner.pages.dev"]
```

---

## 5. Lệnh Triển Khai Nhanh Bằng Tay

### Sửa Render dừng với lỗi HTTPS FRONTEND_URL

Nếu log báo `Staging/production require an HTTPS FRONTEND_URL`, ứng dụng đã dừng khi kiểm tra cấu hình, trước khi Uvicorn mở cổng. Thông báo `No open ports detected` là hệ quả; giữ start command hiện tại dùng `$PORT`.

Domain frontend được chủ dự án xác nhận ngày 31/10/2026: `https://ai-study-planner-2wk.pages.dev`. Trong **Render Dashboard → service backend → Environment**, thêm hoặc sửa đúng hai giá trị:

```ini
FRONTEND_URL=https://ai-study-planner-2wk.pages.dev
CORS_ORIGINS=["https://ai-study-planner-2wk.pages.dev"]
```

`FRONTEND_URL` là origin frontend, không phải domain Render/Worker và không có `/login` hay đường dẫn khác. `CORS_ORIGINS` là JSON array; không thêm origin localhost trong production. Chọn **Save and deploy** để chạy lại build hiện có với cấu hình mới, theo [hướng dẫn Render](https://render.com/docs/configure-environment-variables). Sửa `.env` trên máy local không cập nhật biến của service Render.

`render.yaml` đã đặt hai giá trị này cho Blueprint. Service hiện có trước đây dùng `sync: false` cần được sửa trực tiếp trên dashboard hoặc đồng bộ Blueprint; chỉ push code không đảm bảo biến cũ đã được cập nhật.

Giữ `ENVIRONMENT=production`. Kiểm tra các biến production còn lại đã cấu hình: `DATA_BACKEND=d1`, `APP_DEBUG=false`, `LEARNING_CONTENT_PREVIEW=false`, Worker HTTPS, hai secret riêng tối thiểu 32 ký tự và `MAIL_BACKEND=disabled`. Dự án không dùng email nên không cần biến SMTP. Sau khi app khởi động, `/ready` cần trả 200 để xác nhận adapter/D1 sẵn sàng. Nếu nhận 503, xem cấu hình Worker/D1 và migrations; đó là bước kiểm tra sau lỗi khởi động này.

### Sửa lỗi `Chưa cấu hình Gemini để đọc ảnh`

Lỗi `OCR_NOT_CONFIGURED` trả HTTP 503 trước khi gọi Gemini. `render.yaml` cố ý khai báo `GEMINI_API_KEY` là `sync: false`, nên phải tự đặt key trên **Render Dashboard → backend service → Environment**; không đưa key vào repo, frontend, hoặc tin nhắn. Đặt `GEMINI_MODEL=gemini-3.5-flash-lite` (model mặc định đang dùng trong repo), sau đó chọn **Save and deploy**. Kiểm tra key không để trống, không phải giá trị mẫu, thuộc dự án Google AI có quyền gọi model và không có khoảng trắng thừa. Việc sửa `.env` local hoặc chỉ push code không cập nhật biến trên service Render đang chạy.

Nếu deploy local, đặt hai biến tương tự trong `backend/.env` rồi khởi động lại backend. SDK `google-genai` đã được khai báo trong `backend/requirements.txt`; cài lại dependency nếu môi trường backend được dựng trước khi có dependency này.

Nếu đã đặt key mà lỗi đổi thành `OCR_PROVIDER_FAILED`, server đã nhận cấu hình nhưng request tới Gemini thất bại. Xem log backend theo `diagnostic`, `provider_code` và `model` để phân biệt key/model không hợp lệ, schema, ảnh, billing hoặc giới hạn vùng; log không ghi API key hay nội dung ảnh. Không kiểm tra bằng cách đưa key vào URL hoặc log.

### Sửa lỗi SQLAlchemy không tải được dialect HTTPS

Nếu log báo `Can't load plugin: sqlalchemy.dialects:https`, biến `DATABASE_URL` đã bị đặt thành URL HTTPS của Worker/D1. URL Worker phải nằm trong `D1_ADAPTER_URL`, không phải `DATABASE_URL`. Với `DATA_BACKEND=d1`, backend không tạo SQLAlchemy engine/session; `DATABASE_URL` cũ được bỏ qua. Xóa biến này khỏi Render để tránh nhầm với kết nối D1.

Nếu Worker `/health` trả 401, kiểm tra `GATEWAY_SECRET` của Worker và `D1_ADAPTER_SECRET` của Render phải giống hệt nhau. Chỉ nhập giá trị khi sửa biến trên dashboard, không thêm tên biến hoặc dấu nháy bao quanh. Backend `/ready` sẽ tiếp tục trả 503 nếu Worker từ chối secret hoặc database chưa đủ migrations.

### Đăng ký trả `401 Invalid or expired session`

`POST /api/v1/auth/register` không yêu cầu access token hay refresh cookie. Nếu nhận thông báo này ở bản backend cũ, Worker có thể đang từ chối kết nối nội bộ (`401 {"error":"unauthorized"}`), nhưng backend đã chuyển nhầm thành lỗi session. Bản sửa phân biệt trường hợp này bằng `503 D1 adapter authentication failed`; refresh session hết hạn vẫn trả 401.

Để khôi phục đăng ký trên production, kiểm tra `D1_ADAPTER_URL` trên Render trỏ đúng Worker, rồi đặt `D1_ADAPTER_SECRET` trên Render giống hệt `GATEWAY_SECRET` của chính Worker đó (cùng môi trường production). Không dùng `SECRET_KEY` JWT thay cho secret kết nối này. Lưu cấu hình và deploy lại backend nếu cần; kiểm tra `/api/v1/ready` trên Pages trả 200 trước khi thử đăng ký lại. Sửa code hoặc file `.env` local không đồng bộ secret trên các dịch vụ đang chạy.

### Custom domain: logout/refresh trả `403 Origin not allowed`

Backend kiểm tra header `Origin` theo `CORS_ORIGINS` trước khi dùng refresh cookie. Khi chuyển sang domain riêng, cập nhật **Render service → Environment**:

```dotenv
CORS_ORIGINS=["https://aistudyplaner.online","https://ai-study-planner-2wk.pages.dev"]
FRONTEND_URL=https://aistudyplaner.online
```

Chọn **Save and deploy** để áp dụng. Giá trị origin không có dấu `/` cuối hoặc đường dẫn; không dùng wildcard. Nếu dùng thêm `www`, chỉ thêm origin đó sau khi đã cấu hình domain tương ứng. Thay đổi `.env.production` local hoặc push `render.yaml` không tự cập nhật biến trên service hiện có. Đăng nhập lại trên domain mới để nhận refresh cookie của domain đó trước khi kiểm tra logout.

### Deploy Frontend lên Cloudflare Pages:
```powershell
cd frontend
npm run build
npx wrangler pages deploy dist --project-name=ai-study-planner --branch=main
```

### Chạy Backend FastAPI:
```powershell
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

`render.yaml` đã cấu hình `DATA_BACKEND=d1`, `D1_ADAPTER_URL` và `D1_ADAPTER_SECRET` là biến bí mật phải đặt trong Render, và health check `/ready`. Đây mới là cấu hình trong repo; chưa chuyển production sang D1 hoặc deploy adapter khi database ID remote chưa được đối chiếu. Không deploy Render với D1 remote chưa migrate. Smoke test local: `cd backend && .venv/bin/python ../scripts/smoke_d1_local.py` sau khi Worker đã chạy. CI deploy chỉ được kích hoạt thủ công trên `main` sau khi hoàn tất các bước remote nêu trên.

E2E trình duyệt local: sau khi Worker và FastAPI D1 đã chạy, `cd frontend && npx playwright install chromium && npm run e2e`. Bài test mở Vite trên `127.0.0.1:5173`, gọi FastAPI ở `127.0.0.1:8000` và chạy cùng luồng trên desktop/mobile giả lập. Nếu dùng Chrome đã cài trên macOS, có thể đặt `E2E_CHROME_PATH` trỏ tới binary Chrome; `E2E_API_BASE_URL` cho phép chạy với backend thử nghiệm trên cổng khác. CI cấu hình cài Chromium/Firefox/WebKit và chạy 20 lượt sau smoke D1 local; chưa có bằng chứng workflow thật đã chạy.

`/health` là liveness FastAPI; `/ready` yêu cầu Worker/D1 có migration `0035` và các cột hiện hành, trả HTTP 503 (`DATA_UNAVAILABLE`) nếu nguồn dữ liệu chưa sẵn sàng. Render dùng `/ready`.

Staging/production phải đặt `ENVIRONMENT=staging`/`production`, `APP_DEBUG=false`, `DATA_BACKEND=d1`, hai secret ngẫu nhiên tối thiểu 32 ký tự, URL adapter HTTPS không chứa userinfo/path, và `CORS_ORIGINS` là JSON array các origin HTTPS cụ thể (không wildcard/path/origin local). Access token chỉ cho 1–60 phút; refresh 1–30 ngày. `render.yaml` yêu cầu nhập CORS khi tạo service và tắt auto deploy bằng `autoDeployTrigger: "off"`; deploy theo gate thủ công. Kiểm tra service đang có cũng áp dụng cấu hình này. Tham chiếu [Blueprint Render](https://render.com/docs/blueprint-spec#autodeploytrigger).

Local restore đã qua trên bản D1 tạm, so schema/hash nội dung 29 bảng. Bản export cần chuẩn bị thành file khác bằng `scripts/prepare_d1_restore.py`, tạo bảng trước dữ liệu và cài trigger sau dữ liệu lịch sử. Lệnh, kiểm tra và trình tự remote nằm trong [runbook](OPERATIONS_RUNBOOK.md). Không coi restore local là bằng chứng restore cloud.

Frontend local gọi `http://localhost:8000` theo mặc định. Với D1, API chỉ trả access token trong JSON; refresh token chỉ được đặt trong cookie HttpOnly. `/auth/refresh` và `/auth/logout` nhận cookie và yêu cầu Origin thuộc `CORS_ORIGINS`, không nhận refresh token từ JSON body. Production có Pages Function `frontend/functions/api/v1/[[path]].js` chuyển tiếp `/api/v1/*` tới FastAPI và giữ cookie trên cùng origin Pages. Đặt biến runtime `API_ORIGIN=https://<backend-render-domain>` trong Cloudflare Pages (chỉ origin, không có path); không đặt URL của Worker D1 tại đây. Giữ Pages domain trong `CORS_ORIGINS` của FastAPI. `_routes.json` giới hạn Functions chỉ chạy trên API.

Cloudflare mô tả [đường dẫn Function nhiều cấp và `_routes.json`](https://developers.cloudflare.com/pages/functions/routing/) cùng [biến môi trường runtime Pages](https://developers.cloudflare.com/pages/functions/bindings/). Cấu hình `API_ORIGIN` ở Pages cho cả production/preview theo môi trường tương ứng; không đưa biến này vào bundle Vite.

Workflow frontend hiện không đưa `VITE_API_BASE_URL` vào bundle production; client dùng `window.location.origin` và đi qua Pages Function. Khi tự build ngoài workflow, không đặt URL Render khác site trực tiếp nếu vẫn dùng refresh cookie. Custom domain API cùng site cần được cấu hình riêng nếu thay đường proxy.

## Khôi phục mật khẩu

Theo yêu cầu chủ dự án ngày 31/10/2026, production dùng `MAIL_BACKEND=disabled`, không yêu cầu SMTP. API quên mật khẩu qua email trả 503 khi tắt; không tạo reset token, gửi thư hay ghi email ra file. Đổi mật khẩu khi đã đăng nhập và đặt lại mật khẩu học sinh bởi phụ huynh vẫn giữ nguyên. Trên Render hiện có, đổi `MAIL_BACKEND=smtp` thành `disabled` rồi deploy bản code mới; có thể xóa các biến SMTP cũ.

Local có thể chủ động dùng `MAIL_BACKEND=file`, `MAIL_OUTBOX_DIR=.local/mail-outbox` để kiểm thử email. Nếu bật lại SMTP sau này bằng `MAIL_BACKEND=smtp`, cần host/credentials thật và STARTTLS; chế độ file không được dùng trong staging/production.
