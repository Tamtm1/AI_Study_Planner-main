# Vận hành và phát hành AI Study Planner

Cập nhật **08/10/2026**. D1 local đã kiểm tra trên bản sao; staging/production chưa triển khai. Thực hiện trong đúng repo AI Study Planner, đối chiếu account và UUID trước mọi thao tác cloud.

## 1. Cổng phát hành

1. Chốt phiên bản code; chạy CI backend, frontend và `compose-smoke`. Local Learning Engine hiện có 141 Python, 39 Worker (lượt trước), frontend lint/build và Chromium desktop/mobile E2E 2/2; legacy baseline có 20 lượt browser trên Chromium/Firefox/WebKit. Storage smoke đã kiểm tra 35 migration, import 53 owner-approved unit và restore local. Compose/container thật chưa được chạy trên máy này; chi tiết ở [biên bản](LEARNING_ACCEPTANCE.md).
2. Xác minh account, D1 name/UUID trong cả hai Wrangler configs, Worker binding, Render service và Pages project. `scripts/verify_d1_remote.py --account-id <account>` chỉ đọc, không tạo tài nguyên.
3. Nếu D1 chưa tồn tại, chốt account và database riêng cho app trước khi tạo. Dùng database staging riêng với config/binding riêng; không trỏ staging vào dữ liệu production. Nếu DB đã có dữ liệu, backup và diễn tập restore trước migration.
4. Áp dụng migration, deploy Worker, FastAPI, rồi Pages; kiểm tra `/ready`. Chạy [UAT](FULL_FLOW_TEST_GUIDE.md) và smoke thật trên staging, kể cả sau restart; lưu kết quả và migration/version.
5. Chỉ phát hành production sau các cổng trên; dùng cùng artifact đã qua CI, backup trước thay đổi, theo dõi lỗi và kiểm tra lại hai vai trò.

`render.yaml` đặt `autoDeployTrigger: "off"`; workflow deploy chỉ chạy thủ công. Service Render/Pages hiện có phải được đối chiếu riêng với cấu hình repo. Tham chiếu [Blueprint Render](https://render.com/docs/blueprint-spec#autodeploytrigger).

## 2. Cấu hình triển khai

| Nơi đặt | Cấu hình bắt buộc |
|---|---|
| Worker | D1 binding đúng môi trường; secret `GATEWAY_SECRET`; quota Gemini/login/register trong Wrangler vars |
| FastAPI | `DATA_BACKEND=d1`, `APP_DEBUG=false`, `ENVIRONMENT=staging` hoặc `production`; `SECRET_KEY` và `D1_ADAPTER_SECRET` ngẫu nhiên ≥32 ký tự; secret adapter khớp Worker; adapter URL là HTTPS origin |
| FastAPI | `CORS_ORIGINS` JSON array chỉ origin HTTPS frontend thật; access 30 phút, refresh 7 ngày; Gemini key/model nếu dùng AI |
| FastAPI | `FRONTEND_URL` HTTPS frontend thật; `MAIL_BACKEND=disabled` vì dự án không dùng email. Không cần biến SMTP; quên mật khẩu qua email bị tắt. |
| Pages | Runtime `API_ORIGIN` = HTTPS origin FastAPI; browser gọi `/api/v1/*` cùng origin qua Pages Function |
| GitHub | Account/API token đúng dự án và Render deploy hook trong environment production; không đưa secrets vào repo/artifact |

Local vẫn cho HTTP loopback. Staging/production từ chối HTTP, origin wildcard/path, secrets mẫu/ngắn hoặc SQLite. Đừng sao chép CORS local vào Render.

Xác minh cookie refresh HttpOnly/Secure, đăng nhập sau reload, refresh rotation, logout và Origin lạ bị chặn. Kiểm tra địa chỉ peer sau reverse proxy trước khi điều chỉnh hạn mức auth; ứng dụng không tin header forwarded tùy ý. Mặc định 30 login/peer+email và 20 register/peer mỗi 15 phút; hết lượt có `Retry-After`. Gemini mặc định 10 lượt thử/phụ huynh/ngày UTC, dùng chung cho các con.

## 3. Local và smoke

Worker, API và Vite chạy theo [setup backend](backend/SETUP_GUIDE.md), [setup frontend](frontend/SETUP_GUIDE.md). Kiểm tra từ thư mục gốc:

```bash
backend/.venv/bin/python scripts/verify_curriculum_catalog.py
backend/.venv/bin/python scripts/smoke_d1_local.py
backend/.venv/bin/python scripts/smoke_reliability.py
backend/.venv/bin/python scripts/smoke_curriculum_variants.py
backend/.venv/bin/python scripts/smoke_http.py --allow-test-writes --expect-ai fallback
```

Các smoke tạo tài khoản/dữ liệu giả. HTTP smoke yêu cầu flag ghi rõ; không chạy tùy tiện với database đang phục vụ người dùng. Để test `fallback`, backend phải không có key dùng được. Gemini thật: `cd backend` rồi `.venv/bin/python ../scripts/smoke_gemini.py --live`; một request dữ liệu giả, không in key. Smoke live trước đây đã qua local; môi trường mới vẫn cần xác nhận riêng.

Staging có thể dùng HTTP smoke qua origin Pages để kiểm tra cả proxy:

```bash
python scripts/smoke_http.py --api-origin https://<staging-pages-host> --frontend-origin https://<staging-pages-host> --allow-test-writes --expect-ai generated
```

Lần fallback cần cấu hình staging riêng không có key hoặc quota thử đã hết; không đổi cấu hình production để tạo lỗi. Dùng tài khoản thử riêng, lưu request ID và trạng thái AI, không lưu token/mật khẩu vào báo cáo.

Compose trên máy có Docker:

```bash
cp .env.compose.example .env.compose
# Đặt hai secret local ngẫu nhiên trong .env.compose.
docker compose --env-file .env.compose up --build --wait --wait-timeout 180
python scripts/smoke_http.py --allow-test-writes --expect-ai fallback
docker compose --env-file .env.compose down
```

Volume D1 được giữ khi `down`; `down --volumes` xóa dữ liệu local, chỉ dùng cho môi trường thử bỏ được. CI Compose có database thử riêng và xóa volume sau test.

## 4. Backup và diễn tập restore

### Local đã kiểm chứng

Dừng các thao tác ghi trong lúc chụp/so dữ liệu rồi chạy:

```bash
backend/.venv/bin/python scripts/verify_d1_restore.py
```

Script export D1 local, chuẩn bị file import, phục hồi vào thư mục Wrangler tạm, so schema/row count/hash từng bảng, kiểm tra FK và catalog, rồi xóa bản sao. Nó không có tùy chọn remote. Kết quả 04/10 sau migration 0030: schema/hash 29 bảng khớp, 449 Topic/67 nhánh đúng. Khởi động lại Worker/API/Vite với dữ liệu local hiện hành giữ nguyên schema/count/hash 29 bảng; `/ready` trả 200.

### Remote — thực hiện sau khi xác minh tài nguyên

1. Ghi account/UUID/migration/version và thời điểm backup; hạn chế ghi trong cửa sổ migration/restore. Chạy verifier read-only; kiểm kê row count và `PRAGMA foreign_key_check` trước thay đổi.
2. Export SQL vào kho backup riêng, bảo vệ quyền truy cập. Không commit SQL hay dùng log công khai để xem nội dung.

```bash
umask 077
mkdir -p backups
cd cloudflare/d1-adapter
./node_modules/.bin/wrangler d1 export DB --remote --output ../../backups/d1-before-release.sql
cd ../..
backend/.venv/bin/python scripts/prepare_d1_restore.py backups/d1-before-release.sql --output backups/d1-restore-import.sql
```

3. Giữ **bản export gốc**; file import mới tạo tất cả bảng trước, nạp dữ liệu rồi mới cài trigger/index. Trigger kiểm tra lớp/nhánh hiện tại không được chạy khi nạp kết quả lịch sử. D1 bật foreign key trong transaction; bước chuẩn bị chỉ defer trong import. Xem [D1 import/export](https://developers.cloudflare.com/d1/best-practices/import-export-data/) và [foreign keys](https://developers.cloudflare.com/d1/sql-api/foreign-keys/).
4. Chọn **database bản sao trống** đã xác minh riêng; import bằng `wrangler d1 execute <restore-copy-uuid> --remote --file <absolute-import-path>`. Không dùng `DB` của production cho bước thử. So schema, tất cả row count và nội dung/hash với backup; kiểm tra FK, migration `0035`, catalog 449/67. Script so hash hiện chỉ hỗ trợ local; remote cần ghi bằng chứng kiểm kê/so dữ liệu riêng.
5. Trỏ một Worker staging vào bản sao, thử đăng nhập và đọc kế hoạch/tiến độ/lịch sử. Chỉ sau khi restore bản sao đạt mới áp dụng migration remote mục tiêu và phát hành.

Lịch backup dự kiến: trước mỗi migration/phát hành và một lần mỗi ngày; giữ tối thiểu 7 bản ngày + 4 bản tuần trong kho riêng có giới hạn truy cập. Đây là chính sách dự kiến, **chưa có lịch cloud đã bật**; cần chủ hạ tầng chốt nơi lưu/lịch chạy và xác nhận lần restore định kỳ. Time Travel của D1 chỉ dùng sau khi xác minh khả năng/retention trên database thật, không thay bằng chứng diễn tập.

## 5. Log và cảnh báo

| Tín hiệu | Nguồn | Cách xử lý |
|---|---|---|
| `/ready` trả 503 | FastAPI health/Render | Kiểm tra Worker URL/secret, migration/schema D1, binding và lỗi adapter |
| `d1_command` warning | Log FastAPI | Đối chiếu command, status, latency và request ID; không cần đọc dữ liệu người dùng |
| `d1_command_failed` | Worker JSON log | Phân loại lỗi constraint/schema/database; không log SQL/params |
| `user_action` | Log FastAPI | Theo dõi generate/regenerate/complete/refresh status và latency |
| `gemini_enrichment` fallback | Log FastAPI | Phân biệt unconfigured/quota/timeout/output/API; xem quota và model trước khi tăng số lần thử |
| Auth 429 | HTTP `Retry-After` | Xem peer/proxy và hành vi thử; chờ cửa sổ reset, không bỏ limiter |

Ngưỡng khởi điểm của dự án để đo lại trên staging: readiness thất bại 3 lần liên tiếp cách 1 phút; 5xx trên 5% trong 5 phút có ít nhất 20 request; fallback do lỗi dịch vụ trên 20% trong 15 phút có ít nhất 10 lần thử. Không tính fallback do không cấu hình/key hoặc hết quota vào lỗi dịch vụ. Cần tạo monitor và kênh nhận cảnh báo ở hạ tầng thật; **repo chưa chứng minh cảnh báo đã hoạt động**.

## 6. Rollback và bàn giao

- Lỗi frontend/backend với schema vẫn tương thích: triển khai artifact phiên bản trước, kiểm tra `/ready`, cookie và hai vai trò. Migrations hiện bổ sung dữ liệu/cột; không tự chạy SQL drop để “undo”.
- Dữ liệu cần khôi phục: dừng/hạn chế ghi, giữ backup trạng thái hiện tại, restore bản đã kiểm chứng vào D1 trống riêng, so dữ liệu/FK, đổi binding của Worker đúng môi trường rồi smoke. Việc đổi binding production cần xác nhận mục tiêu và cửa sổ dữ liệu sẽ mất kể từ backup.
- Nếu rotate JWT secret, các phiên cũ sẽ cần đăng nhập lại. Rotate gateway secret phải đồng bộ Worker và Render; ghi thời điểm, không ghi giá trị secret vào biên bản.
- Bàn giao account/resource IDs, phiên bản migration, artifact/commit, URL, nơi giữ secrets/backup, lịch monitor và kết quả UAT. Nội dung chưa hỗ trợ và mức nghiệm thu sư phạm ghi trong [release scope](RELEASE_SCOPE_DRAFT.md).
