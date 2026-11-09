# Sửa lỗi đăng ký và bổ sung chẩn đoán CI — 18/10/2026

**Phiên bản tiếp theo cùng ngày:** đã sửa thêm các vấn đề modal/popup từ log CI mới và nghiệm thu lại **75/75 E2E**. Xem [CI_DIALOG_FIX_2026-10-18.md](CI_DIALOG_FIX_2026-10-18.md). Kết quả 30 ca và manifest dưới đây thuộc riêng lượt sửa đăng ký trước đó.

## Triệu chứng và giới hạn kết luận

Log GitHub Actions do người dùng cung cấp: 54 passed, 10 skipped, một ca Mobile WebKit thất bại vì vẫn ở `/register` sau khi bấm tạo tài khoản. Không có trace/error-context của run đó, nên chưa xác định được chính xác request nào đã thất bại trên runner.

Đã tái hiện bằng API FastAPI → Worker → D1 local riêng và WebKit với cấu hình iPhone 13: bốn lượt đăng ký thông thường đều qua; khi cố ý ngắt request `GET /auth/me` ngay sau `POST /auth/register` HTTP 201, phiên bản cũ bị kẹt ở `/register` đúng triệu chứng được báo. Đây là một lỗi đã xác minh; chưa coi fault injection này là bằng chứng nguyên nhân duy nhất của run GitHub.

## Thay đổi

- `authApi.getMe` thử lại đúng một lần khi Axios gặp lỗi transport (`ERR_NETWORK`, `ECONNABORTED`, `ETIMEDOUT`). Các HTTP error, hủy request và lỗi lập trình được trả về ngay.
- Sau khi tài khoản đã được tạo nhưng hồ sơ vẫn không tải được, form giữ thông báo rõ tài khoản đã tồn tại và có đường đăng nhập. Chặn gửi lại lệnh tạo tài khoản trong trạng thái này và khi đang xử lý.
- Hai ca E2E mới dùng API/D1 thật: mất một response đọc hồ sơ rồi phục hồi; mất kết nối kéo dài, thấy thông báo và đăng nhập lại bằng chính tài khoản đã tạo. Kiểm tra số lần POST đăng ký là một, số lần đọc hồ sơ có giới hạn, refresh cookie vẫn hoạt động.
- Helper đăng ký của hai ca parent planner kiểm tra dữ liệu form, blur mật khẩu, xác nhận HTTP 201 rồi mới kiểm tra điều hướng. Khi lỗi, đính kèm timeline HTTP/request failure và thông báo trên form; không ghi body, password, header hoặc token.
- Ca phục hồi từ trang đăng ký chờ URL và heading trang đăng nhập trước khi nhập: React Router có thể còn giữ form cũ trong lúc tải trang mới.

## Kết quả kiểm chứng

- Frontend unit: **9 passed**, gồm ba ca mới về phục hồi đọc hồ sơ và giới hạn retry.
- Oxlint, TypeScript/Vite build và đúng lệnh CI `ruff check app/ tests/ ../scripts/`: **qua**.
- Matrix cuối: **30/30 passed, 9,2 phút, một worker, không skip** — hai ca đăng ký mới, hai ca parent planner, reliability và workspace UI trên cả năm cấu hình. Ca parent planner từng lỗi trong log CI đã qua trên Mobile WebKit (36,8 giây) trong lượt này.

Bản ghi: [ci-registration-20261018.json](verification/ci-registration-20261018.json). Đã lưu sáu log không chứa credentials tại [verification/ci-registration-20261018](verification/ci-registration-20261018/), cùng commit nền và SHA-256 của tám tệp source thay đổi. Source đó không đổi trong lượt nghiệm thu cuối. Lượt thử trước có lỗi fixture nhập vào form cũ trong lúc chuyển route; kết quả lỗi không được ghép vào lượt cuối thành một bộ xanh.

State test riêng: `/tmp/studyplanner-ci-register-20261018`, cổng frontend/API/Worker `5195/8031/8811`. Đã dừng supervisor của bộ test và xác nhận ba cổng riêng đều đóng; giữ state D1 test. Dữ liệu local chính và service đang chạy của người dùng được giữ nguyên.

## Cách chạy lại các ca liên quan

Khởi động stack test riêng sau khi đã cài dependencies và cấu hình theo `LOCAL_GUIDE.md`:

```bash
LEARNING_ENGINE_ENABLED=true LEARNING_CONTENT_PREVIEW=true \
backend/.venv/bin/python scripts/dev_local.py \
  --api-port 8031 --worker-port 8811 --frontend-port 5195 \
  --test-state-dir /tmp/studyplanner-ci-register-20261018
```

Terminal khác:

```bash
E2E_BASE_URL=http://127.0.0.1:5195 \
E2E_API_BASE_URL=http://127.0.0.1:8031 \
E2E_OUTBOX_DIR=/tmp/studyplanner-ci-register-20261018/mail-outbox \
E2E_CROSS_BROWSER=true E2E_LIVE_LEARNING=true \
npm --prefix frontend run e2e -- \
  e2e/auth-registration.spec.ts e2e/parent-planner.spec.ts \
  e2e/reliability.spec.ts e2e/workspace-ui.spec.ts --workers=1
```

Trong riêng lượt sửa đăng ký này chưa chạy lại toàn bộ 75 ca hoặc hosted GitHub Actions; lượt modal tiếp theo đã chạy đầy đủ 75 ca local như ghi ở đầu tài liệu. Trong workflow hiện tại, mười ca live learning được chạy ở bước riêng với `E2E_LIVE_LEARNING=true`; bước browser đầu sẽ skip nhóm này. Nếu bước đầu fail, bước live riêng không được thực hiện.
