# Kiến trúc ứng dụng hiện tại

## Luồng request

```text
React/Vite trên Cloudflare Pages
  → Pages Function /api/v1/* cùng origin, access JWT → FastAPI trên Render
  → x-gateway-secret → Cloudflare Worker adapter
  → D1 binding DB → Cloudflare D1
```

Frontend không gọi Worker hay D1 trực tiếp. Pages Function chuyển tiếp API tới FastAPI bằng biến runtime `API_ORIGIN`; cookie refresh ở cùng origin với frontend. FastAPI xác thực JWT và vai trò, nhận input Pydantic, chạy planner Python; Worker nhận **lệnh nghiệp vụ cố định** và kiểm tra quyền theo actor trước khi query/ghi D1. Worker không nhận SQL từ request. Mỗi lệnh ghi nhiều bảng dùng D1 `batch()`; khi gặp lỗi, cả batch được rollback. Gemini chỉ bổ sung phương pháp và mô tả cho task đã được xếp giờ, môn và Topic; fallback deterministic khi thiếu key hoặc kết quả không hợp lệ.

## Nguồn dữ liệu và trạng thái

- `DATA_BACKEND=d1` dùng Worker/D1 cho các luồng MVP đã port. `DATA_BACKEND=sqlite` còn cho một số route legacy, không phải kho dữ liệu production.
- D1 migrations `0001`–`0035` là schema chính: catalog 449 Topic/67 nhánh và Learning Engine riêng. Snapshot chỉ dùng lớp, môn đã chọn và phần chung + nhánh đang chọn; D1 kiểm tra lại khi ghi. Biên bản nguồn không thay nghiệm thu giáo viên. Topic có catalog chưa đồng nghĩa có bài học; planner tương tác chỉ chọn unit có version hợp lệ. Xem [kiểm kê](CURRICULUM_COVERAGE.md) và [coverage bài học](learning-content/coverage.json).
- Auth: access JWT sống ngắn giữ trong bộ nhớ browser; refresh JWT được băm trong D1 và gửi bằng cookie HttpOnly. Refresh/logout yêu cầu Origin trong allowlist. Pages Function cung cấp đường API cùng origin; runtime `API_ORIGIN` cần được cấu hình khi deploy.
- `/health` kiểm tra liveness; `/ready` yêu cầu kết nối và migration/schema hiện hành. API trả 503 nếu adapter hoặc D1 chưa sẵn sàng. Staging/production từ chối secrets mẫu/ngắn, HTTP hoặc CORS wildcard/path.
- Hạn mức auth được kiểm đếm nguyên tử ở D1 qua bucket HMAC; quota Gemini theo phụ huynh. Không lưu key/token/dữ liệu học sinh trong log. Xem [API](api.md) và [runbook](OPERATIONS_RUNBOOK.md).

## Planner

Worker tải snapshot của học sinh; Python mở rộng lịch lặp theo timezone, trừ trường/lớp thêm/giờ nghỉ/giờ ngủ/task cố định, tạo slot, xếp Topic bằng thuật toán greedy deterministic, kiểm tra lại trước ghi. Plan/task lưu trong D1 batch. `regenerate` dùng generation key để chống lặp, giữ task đã bắt đầu hoặc hoàn thành. Archive dừng pending, giữ kết quả; completed của plan cũ vẫn chiếm ngân sách. Đổi nhánh/lớp không xóa tiến độ/lịch sử. Chi tiết trong [planner-algorithm.md](planner-algorithm.md).

Snapshot gồm revision của học sinh đọc cùng batch; mutation đầu vào làm revision tăng. Khi lưu Python/Gemini, D1 kiểm tra revision còn đúng rồi mới thay plan/task. Trigger overlap là lớp bảo vệ cuối. Task complete dùng command token riêng, không cho request retry dùng history của request khác để cộng tiến độ lần nữa.

Password recovery dùng token ngẫu nhiên chỉ lưu hash/TTL, gửi liên kết fragment qua `.eml` local hoặc SMTP khi triển khai. Đổi/reset mật khẩu tăng version xác thực và thu hồi mọi phiên cũ trong cùng transaction. Web Locks điều phối cookie refresh giữa các tab; BroadcastChannel đồng bộ đăng xuất, kiểm tra revision trong browser tránh request cũ khôi phục phiên đã đăng xuất.

## Learning Engine và Gemini

Luồng học: React Study Player → FastAPI JWT/Pydantic → Worker ownership/state machine → D1 batch. Python giữ planner và Gemini orchestration; scorer, attempt, quota và evidence nằm ở Worker để ghi nguyên tử. ORM SQLite không lưu bài làm mới.

Content có version/hash, nguồn, câu hỏi, private answer key và template biến thể dữ liệu. Attempt pin version/instance; cập nhật bài không đổi đề đang làm. Draft local có nhãn chưa duyệt; staging/production không cho preview. Publish cần review người thật đúng hash; retire dừng lựa chọn mới, giữ snapshot lịch sử.

Study Player có autosave, hàng đợi nháp khi offline, resume, revision và khóa ghi hai tab; backend kiểm tra lại mọi mutation. Submit đủ required mới chấm/task complete. Mastery-v2 dùng đáp án xác định; thể chất/nghệ thuật/trải nghiệm ghi participation, không tạo điểm kiến thức. Legacy confidence-v1 không ghi đè evidence-v2.

Gemini Authoring tạo draft từ canonical knowledge, qua validator/review. Tutor dùng nội dung phiên, câu luyện tập và feedback sau nộp; exit khóa trợ giúp kể cả chuyển lại bước học. Hint tĩnh và fallback giữ luồng học khi thiếu key/quota/lỗi provider. AI rubric có tiêu chí, bằng chứng và confidence nhưng không ghi mastery. `ai_artifacts` lưu model/prompt/hash/latency/status, cache retry; quota theo attempt và phụ huynh/ngày.

SDK dùng JSON schema native cho output nghiêm ngặt, sau đó ứng dụng vẫn validate. Xem [Google Gen AI SDK](https://googleapis.github.io/python-genai/). Trạng thái đã cấu hình không đồng nghĩa đã gọi live thành công.

## Code tham khảo

`frontend/archive/legacy-ui/` giữ giao diện mock, chat và thông báo cũ ngoài bundle. `backend/archive/legacy-ai/` giữ solver OR-Tools cũ. Models/repositories SQLAlchemy, route SQLite và công thức SM-2 tham khảo không phải engine D1; kiểm thử ORM vẫn dùng database trong bộ nhớ. Nguồn schema thật là migration SQL và Worker command; ORM không tạo hoặc migrate D1.

## Phần chưa thể xác nhận trong repo

Remote D1 chưa được đối chiếu dữ liệu và sao lưu, chưa migrate. Staging/production deployment, độ trễ thực tế, E2E và việc thu hồi token cũ cần thao tác trên tài khoản hạ tầng. Trạng thái cụ thể trong [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).
