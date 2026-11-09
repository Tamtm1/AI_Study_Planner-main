# Prompt cho Codex — hoàn thiện dự án local sau rà soát

Copy phần bên dưới vào một phiên Codex đang mở đúng repository `AI_Study_Planner`.

---

Bạn là Senior Full-stack Engineer phụ trách hoàn thiện AI Study Planner. Hãy **triển khai và sửa toàn bộ các vấn đề dưới đây**, kiểm thử bằng ứng dụng thực tế và hoàn thành bản local. Không dừng ở phân tích, đề xuất hoặc chỉ sửa lỗi dễ nhất.

## 1. Phạm vi và quyết định đã chốt

- Giữ kiến trúc **React/TypeScript/Vite/Ant Design + FastAPI + Cloudflare Worker adapter + D1**. Không đổi database hoặc viết lại toàn bộ dự án.
- Giữ giao diện theo thiết kế gốc khách hàng chọn tại commit `6f8914e`: xanh `#4361EE`, gradient xanh–tím, layout/header/sidebar và font Inter tương ứng. Tham chiếu `document/ANTIGRAVITY_RESTORE_ORIGINAL_UI_PROMPT.md`. Không áp dụng lại hướng tự chọn phong cách mới từ prompt UI cũ.
- Phạm vi hiện tại là **hoàn thiện local**. Không deploy, migrate D1 remote hoặc thay cấu hình production.
- Được sửa frontend, backend, Worker, thuật toán, test và thêm migration cần thiết để xử lý lỗi. Mọi thay đổi phải giữ dữ liệu, quyền truy cập và tương thích các luồng hiện có.
- Giữ hai vai trò phụ huynh/học sinh. Đăng ký công khai là phụ huynh; phụ huynh cấp tài khoản học sinh. Không phục hồi role switch/mock mode của giao diện cũ.
- Giữ engine greedy có ràng buộc và lịch ôn evidence hiện có; không cần đưa OR-Tools vào hoặc đổi sang SM-2 chỉ để đóng bản local.
- Ngoại ngữ 1 dùng Tiếng Anh. Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi; Giáo dục địa phương tiếp tục khóa nếu chưa có nguồn phù hợp.

## 2. Đọc và kiểm chứng trước khi sửa

1. Đọc `AGENTS.md` nếu có và `git status`. Bảo toàn các thay đổi chưa commit của người dùng, đặc biệt phần giao diện. Không reset/checkout toàn bộ file về bản cũ.
2. Đọc `document/PROJECT_AUDIT_2026-10-14.md`, `document/IMPLEMENTATION_PLAN.md`, `document/LEARNING_PRODUCT_PLAN.md`, `document/LEARNING_ACCEPTANCE.md` và `document/LOCAL_GUIDE.md`.
3. Đọc source hiện tại và tái hiện các lỗi còn tồn tại. Báo cáo ngày 14/10 là đầu vào; nếu code đã đổi, xác minh lại trước khi kết luận.
4. Tạo `document/COMPLETION_CHECKLIST.md` ánh xạ **A1–A12 → cách sửa → test → trạng thái**. Sau đó triển khai liên tục.
5. Không dựa vào các script tái hiện trong `/tmp` còn tồn tại. Nếu chúng đã mất, dựng fixture độc lập từ test/helper hiện có.

## 3. Công việc bắt buộc

### A1. Sửa nộp bài khi luyện lại

Nguồn trọng tâm: `frontend/src/features/learning/useLearningSession.ts` và cơ chế idempotency trong Worker.

- `submitEvent` hiện sống suốt lần mount trong khi `start(true)` tạo attempt mới. Lượt mới dùng event cũ sẽ bị `409 event_id_conflict`.
- Quản lý event theo **attempt + payload thao tác**. Retry cùng yêu cầu giữ event; attempt mới hoặc payload mới phải có event mới. Không tạo UUID mới mỗi lần retry mạng.
- Không bỏ fingerprint, revision hoặc kiểm tra conflict ở Worker để né lỗi.
- Kiểm thử qua trình duyệt: học và nộp lượt đầu → bấm **Luyện lại** → hoàn thành và nộp lượt hai trong cùng màn hình, không reload. Cả hai lượt lưu riêng thành công.
- Kiểm thử thêm mất response sau khi server đã ghi, double click và retry: mỗi lượt chỉ ghi kết quả/evidence đúng một lần.

### A2. Hoàn thiện đánh giá các bài có tự luận bắt buộc

Nguồn trọng tâm: `cloudflare/d1-adapter/src/learning.js`, scorer, learning API, báo cáo phụ huynh và Study Player.

- Hiện 84/304 bài đánh giá trong pack có câu tự luận exit bắt buộc. Bài có thể báo 100 điểm ở phần tự chấm nhưng bị `needs_review` và không ghi progress; chưa có luồng xử lý tiếp.
- Hoàn thiện **luồng phụ huynh xem bài và đánh giá theo rubric** trong báo cáo hiện có. Dùng vai trò/link phụ huynh–học sinh đang tồn tại, không tạo role admin/giáo viên chỉ để làm việc này.
- Có hàng đợi/bộ lọc bài chờ xem xét, chi tiết câu trả lời, tiêu chí rubric, nhập đánh giá/nhận xét và xác nhận. Cho phép yêu cầu học sinh làm lại hoặc bổ sung theo cơ chế rõ ràng, giữ lịch sử.
- Ghi rõ nguồn là **đánh giá của phụ huynh/người hướng dẫn**, không gọi là xác nhận của giáo viên/chuyên gia khi không có căn cứ.
- Tách kết quả tự chấm và phần chờ review. Chưa xử lý đủ rubric thì không trình bày điểm phần tự chấm như điểm toàn bài hoặc mastery đã được xác nhận.
- Chỉ ghi evidence/progress phù hợp các objective đã đủ điều kiện; review hoàn tất mới cập nhật phần liên quan. Quy tắc provisional/confirmed và prerequisite phải xét nguồn/độ đầy đủ của evidence.
- Gemini có thể hỗ trợ nhận xét theo rubric, nhưng không tự biến phản hồi AI thành điểm chính thức hoặc tự duyệt bài.
- API review phải kiểm tra ownership, state, version, idempotency và cạnh tranh cập nhật; lưu reviewer, timestamp, rubric/version, đánh giá và audit. Không làm mất bài làm/điểm cũ.
- Test: phụ huynh đúng quyền duyệt được; học sinh/người lạ không duyệt được; retry/duyệt đồng thời không nhân đôi evidence; từ chối/bổ sung không tự tăng mastery; hoàn tất review giải quyết được trạng thái chờ và tiến độ hiển thị đúng.
- Giữ `activity_evidence` là bằng chứng tham gia, không gán điểm học thuật cho thể chất/nghệ thuật hoặc chỉ vì phụ huynh xác nhận đã thực hiện.

### A3. Khôi phục E2E sau thay đổi giao diện

- `frontend/e2e/parent-planner.spec.ts` đang tìm `.welcome-banner-copy p` đã mất khỏi dashboard học sinh.
- Giữ hook trên vùng nội dung tương đương hoặc chuyển test sang locator semantic ổn định. Vẫn phải xác minh dashboard hiển thị **đúng bài được planner xếp**.
- Giữ giao diện gốc đã chọn. Không thêm phần tử ẩn chỉ để qua test; không bỏ assertion hoặc thay bằng một điều kiện luôn đúng.
- Chạy đầy đủ luồng phụ huynh thiết lập → cấp tài khoản → học sinh học/nộp → phụ huynh xem tiến độ.

### A4. Sửa phân bổ theo thời lượng bài thực tế

Nguồn trọng tâm: `backend/app/services/planner/slots.py`, `generation.py`, validator và Worker plan guard.

- Không chia cứng slot 30 phút rồi bỏ phí phần dư khi bài chỉ cần 20 phút. Phân bổ theo free window và duration thật, hoặc tái chia phần còn lại sau khi đặt phiên.
- Case bắt buộc: giờ rảnh 18:00–19:30; nghỉ 10 phút; tối đa 3 phiên/ngày; 3 môn khác nhau, mỗi bài 20 phút; mục tiêu 60 phút. Phải xếp được 3 bài hợp lệ, chẳng hạn 18:00–18:20, 18:30–18:50, 19:00–19:20.
- Giữ các ràng buộc: timezone/ngày/tuần, giờ ngủ/trường/học thêm/blocked, thời điểm hiện tại, task cố định, nghỉ, phút/ngày, học liên tục, phiên/ngày, bài mới/môn/ngày, tiên quyết, thời lượng tối thiểu và ngân sách tuần.
- Không chia nhỏ một bài tương tác thành phiên không đủ nội dung. Bài dài hơn khoảng khả dụng phải có lý do rõ.
- Giữ tính xác định với cùng input, ưu tiên môn yếu/mục tiêu/ôn đúng hạn, cân bằng môn và trải phiên trong tuần. Không sửa bằng cách nhồi mọi phiên vào Thứ Hai.
- Test duration 15/20/25/30 phút, cửa sổ rời rạc, ngân sách sát biên, regen giữ task đang học/đã hoàn thành và các case ngẫu nhiên kiểm tra bất biến.

### A5. Đồng bộ preview và generate

- Preview hiện có thể báo 4 slot/120 phút dù giới hạn 1 phiên/ngày.
- Dùng chung phần tính lịch khả thi giữa preview/generate, cùng snapshot, settings, catalog, tiên quyết, duration và task cố định. Preview không gọi Gemini hoặc ghi kế hoạch.
- Phân biệt rõ giờ rảnh lý thuyết, khả năng xếp bài thực tế, mục tiêu và phần thiếu. Nếu thêm field, cập nhật schema/frontend/Worker/test liên quan và giữ tương thích cần thiết.
- Test giới hạn 1 phiên/ngày, chỉ chọn một môn, thiếu nội dung, bài chưa mở khóa, mục tiêu vượt khả năng và case A4. Với cùng snapshot/revision/thời điểm đánh giá, preview và generate phải nhất quán.

### A6. Đo thời gian tương tác hợp lý

- Hiện mỗi checkpoint cộng tối đa 120 giây; frontend không heartbeat nên khoảng đọc lâu bị ghi thiếu. Thời gian để tab nền cũng chưa được phân biệt.
- Thêm heartbeat có kiểm soát khi attempt đang hoạt động, xét visibility/focus/idle theo quy tắc được ghi rõ. Không tạo vòng polling nặng hoặc gửi một mutation theo mọi phím gõ.
- Server giới hạn delta theo thời gian thực và bảo vệ idempotency. Không tin một con số client khai tùy ý, không cộng trùng khi retry/reconnect/multi-tab.
- Heartbeat không được gây revision conflict với autosave, hint, checkpoint hoặc submit. Mọi ghi cần được điều phối theo cơ chế session hiện có.
- Dừng/cleanup đúng khi tab nền, khóa bởi tab khác, rời route, graded/abandoned, offline và unmount; resume có hành vi rõ.
- Không khẳng định metric chứng minh học sinh tập trung hay chống gian lận tuyệt đối. Hiển thị **thời gian tương tác ước lượng** nếu đó là ý nghĩa thực tế.
- Test bằng clock giả: hoạt động kéo dài có heartbeat không bị cắt thành 2 phút; idle/background không tăng vô hạn; lost response/retry không cộng đôi; refresh và nhiều tab không cộng sai.

### A7. Giữ nhất quán số phút khi luyện lại

- Hiện submit lượt mới ghi đè `study_tasks.actual_minutes`, nhưng completion history giữ số phút lượt đầu. Đã tái hiện phiên đầu 30 phút bị đổi thành 1 phút.
- Chốt contract: giữ thời gian completion gốc của task; lưu thời gian của từng attempt và biểu diễn luyện thêm riêng. Nếu tổng hợp tổng thời gian, chỉ cộng mỗi lượt một lần và ghi rõ metric.
- Không làm giảm số phút cũ, không ghi đè lịch sử, không cộng lại thời gian chỉ vì retry request.
- Đồng bộ task, history, dashboard, biểu đồ, báo cáo và phần xem lại attempt; có hướng xử lý dữ liệu cũ không đủ căn cứ, không tự bịa thời lượng.
- Test completion gốc 30 phút + lượt luyện ngắn, nhiều lượt luyện, abandon retry và submit đồng thời. Số liệu phải nhất quán giữa các màn/API.

### A8. Bổ sung quan hệ tiên quyết có ý nghĩa

- 456/456 prerequisites trong pack hiện trống. Bộ lọc trong engine có code nhưng chưa ngăn học vượt kiến thức nền.
- Xác định quan hệ dựa trên mục tiêu/nội dung canonical của các bài thực sự phụ thuộc nhau. Không ép mọi môn thành một chuỗi cứng hoặc bịa quan hệ chỉ để tăng tỷ lệ coverage.
- Validate code tồn tại, đúng lớp/phạm vi, không cycle, không self dependency và đủ điều kiện mở khóa. Phân biệt môn không cần prerequisite với dữ liệu chưa được thiết kế.
- Không coi đánh giá đang chờ review hoặc hoạt động tự khai là đã nắm vững prerequisite. UI cần giải thích vì sao bài đang khóa nếu việc này ảnh hưởng lựa chọn học.
- Tạo version nội dung mới khi thay nội dung/hash; không ghi đè version published/đã có attempt. Giữ attempt và kế hoạch cũ đọc được đúng snapshot.
- Test dữ liệu dependency, khóa/mở khóa theo tiến độ, môn khác nhau, prerequisite chưa được đánh giá và không làm planner báo thiếu nội dung sai lý do.

### A9. Hoàn thiện biến thể bài ôn

- Hiện 294/304 bài đánh giá không có biến thể exit; chỉ shuffle option chưa đáp ứng yêu cầu kiểm tra khác ở lượt ôn trễ.
- Bổ sung các biến thể tương đương về mục tiêu/độ khó, có đáp án/giải thích/rubric riêng, được kiểm tra trước. Không thay số đơn giản nếu làm sai đáp án hoặc nghĩa câu hỏi.
- Ưu tiên tránh lặp biến thể/câu vừa dùng trong các lượt trước của cùng học sinh; dùng item/template ID ổn định và lưu instance riêng cho attempt.
- Resume giữ đúng câu/đáp án private đã pin; lịch sử cũ không đổi. Khi ngân hàng hết biến thể, có chiến lược quay vòng rõ, không treo phiên hoặc tuyên bố câu luôn mới.
- Không gọi Gemini để tự sinh đáp án không kiểm chứng ngay lúc kiểm tra. Câu hỏi/answer key private vẫn ở server.
- Test biến thể đúng/sai/biên, không lộ đáp án, tránh lặp ở delayed review khi còn lựa chọn, pin khi resume và độ phủ theo môn/bài. Những dạng không phù hợp template cần ngân hàng câu tương đương.

### A10. Sửa thông tin nguồn AI và thuật toán trên giao diện

- Parent/student dashboard đang gắn Gemini, hardcode `Gemini 1.5 Flash` và ghi SM-2 cho các chuỗi rule frontend.
- Ghi **Gợi ý hệ thống** với nội dung rule/template. Chỉ ghi Gemini/model khi có metadata thật của phản hồi đó; phân biệt configured, live success và fallback.
- Giữ tên thuật toán runtime đúng: lịch ôn evidence hiện tại, legacy confidence nếu có. Không thêm request Gemini chỉ để hợp thức hóa một nhãn UI.
- Rà sidebar, auth hero, dashboard, Study Player, tutor, report và tài liệu để không còn thông tin demo sai. Giữ tone màu/bố cục gốc khách hàng chọn.
- Test key trống, provider lỗi/quota, fallback và response Gemini hợp lệ bằng mock provider ở ranh giới kỹ thuật.

### A11. Sửa test showcase và bằng chứng nghiệm thu

- `screenshots-showcase.spec.ts` đang gọi API không hỗ trợ và vào `/parent/curriculum`, `/parent/study-plan`, `/profile`, rồi chỉ kiểm tra có h1 nên trang 404 cũng có thể qua.
- Dùng route/API thật từ router và OpenAPI/code hiện tại; quản lý các màn chương trình/kế hoạch của phụ huynh qua setup/tab thực tế, profile theo role.
- Assert status mọi bước seed và kiểm tra tài nguyên được tạo. Có dữ liệu thật phù hợp cho ảnh; kiểm tra heading/URL và loại trừ 404. Bao phủ cả dữ liệu rỗng/lỗi trong test riêng phù hợp.
- Đọc toàn bộ E2E hiện có; giữ assertion có ý nghĩa, không skip/tăng timeout hàng loạt để che regression.
- Cập nhật báo cáo UI/acceptance theo kết quả vừa chạy. Không dùng câu “100% hoàn thành” khi có test/phase chưa đạt.

### A12. Làm rõ hoặc sửa module SM-2 tham khảo

- Hàm `backend/app/ai/spaced_repetition.py` hiện không nằm trong luồng runtime. Nó dùng `round`, trong khi tài liệu SM-2 gốc yêu cầu ceiling; case interval 6, EF 2,4, quality 4, repetitions 2 cần 15 ngày.
- Nếu tiếp tục giữ module, sửa theo đặc tả đã chọn, validate input và cho phép truyền ngày tham chiếu để test/timezone không phụ thuộc clock hệ điều hành; bổ sung test boundary.
- Ghi rõ module tham khảo/legacy. Không tự nối nó vào runtime làm thay đổi lịch ôn cũ hoặc trộn hai thuật toán dưới cùng version.

## 4. Các bất biến và dữ liệu cần bảo vệ

- Quyền parent/student, owner/link, cookie/refresh/session, dữ liệu nhiều học sinh, URL week/task/tab và deep link.
- Không lấy tỷ lệ hoàn thành task thay mastery; không lấy score riêng phần tự chấm làm điểm toàn bài có rubric chưa xử lý.
- Answer key, template grading và rubric private không gửi cho học sinh trước thời điểm được phép. Không chuyển key hoặc dữ liệu học sinh sang frontend/env public.
- Transaction, idempotency, concurrent submit/review, append-only evidence, version/hash và khả năng đọc attempt cũ.
- Nếu thay công thức mastery/scoring hoặc nghĩa field, version hóa và ghi rõ; không viết lại lịch sử dưới cùng version.
- Migration additive có kiểm thử cài mới và nâng cấp database chứa dữ liệu cũ; không sửa migration đã dùng để giả lập upgrade. Không xóa DB/attempt để làm test qua.
- Nội dung mới phải có nguồn và receipt phù hợp hash/version. Phê duyệt cũ chỉ áp dụng cho nội dung tương ứng; không copy receipt sang hash mới, bịa reviewer hoặc mô tả owner approval thành review chuyên môn. Dùng phạm vi phê duyệt thật đã có trong phiên/repository; ghi rõ phần chưa đủ điều kiện phát hành.
- Không sửa `.env`/`.dev.vars`, in secret, deploy hoặc chạy remote migration trong nhiệm vụ local. Dùng dữ liệu test riêng và chỉ dừng tiến trình do bạn khởi động.

## 5. Đóng các phần local còn mở

- Bổ sung analytics tổng hợp không PII theo plan: start/submit/review, completion/dropoff, hint usage, Gemini source/fallback/latency và lỗi nội dung. Có dữ liệu/audit thật, truy vấn tổng hợp và cách xem phù hợp; không làm dashboard số liệu giả.
- Rà keyboard/focus/contrast/responsive/light-dark cho mọi màn hiện có và UI review mới. Đặc biệt Safari/WebKit input giờ, Kanban, dropdown và modal/drawer.
- Chạy audit screen reader bằng công cụ thực tế nếu môi trường hỗ trợ; không ghi đã test VoiceOver/NVDA chỉ vì axe hoặc keyboard test qua.
- Chạy Docker Compose thật nếu có runtime; xác nhận migration, readiness, persistence và HTTP smoke trong môi trường cô lập. Nếu không có Docker hoặc công cụ accessibility, ghi đúng hạng mục chưa xác minh, không ngừng các phần triển khai độc lập còn làm được.
- Cập nhật hướng dẫn local, test full luồng, thuật toán thực tế, contract review/thời gian và acceptance record.

## 6. Trình tự triển khai và kiểm thử

1. Tái hiện A1/A3 và khôi phục luồng/browser gate.
2. Hoàn thiện review A2; kiểm thử API/transaction/quyền và UI hai vai trò.
3. Sửa A6/A7; kiểm thử thời gian, autosave và retry cùng nhau.
4. Sửa A4/A5 dùng chung bộ tính lịch; giữ và mở rộng kiểm tra bất biến.
5. Hoàn thiện A8/A9 với nội dung version mới, validator và khả năng nâng cấp local.
6. Sửa A10/A11/A12; đóng analytics/accessibility/container theo khả năng kiểm chứng.
7. Chạy regression toàn bộ trên bản code cuối; hoàn thiện tài liệu và bàn giao.

Các kiểm tra nền từ root, dùng cấu hình test cô lập phù hợp để không gọi AI thật hay đụng DB người dùng:

```bash
PYTHONPATH=backend DATA_BACKEND=sqlite ENVIRONMENT=test GEMINI_API_KEY= \
backend/.venv/bin/python -m pytest backend/tests -q

backend/.venv/bin/python -m ruff check backend/app backend/tests scripts
npm --prefix cloudflare/d1-adapter test
npm --prefix frontend run lint
npm --prefix frontend run build
git diff --check
```

Stack local riêng, từ root, giữ terminal mở; nếu cổng bận thì chọn cổng khác và đồng bộ các biến test:

```bash
LEARNING_ENGINE_ENABLED=true LEARNING_CONTENT_PREVIEW=true \
backend/.venv/bin/python scripts/dev_local.py \
  --api-port 8020 --worker-port 8800 --frontend-port 5184 \
  --test-state-dir /tmp/studyplanner-completion
```

Ở terminal khác, từ root:

```bash
backend/.venv/bin/python scripts/smoke_learning.py \
  --load --api-origin http://127.0.0.1:8020 \
  --frontend-origin http://127.0.0.1:5184

E2E_BASE_URL=http://127.0.0.1:5184 \
E2E_API_BASE_URL=http://127.0.0.1:8020 \
E2E_OUTBOX_DIR=/tmp/studyplanner-completion/mail-outbox \
E2E_CROSS_BROWSER=true \
npm --prefix frontend run e2e

E2E_BASE_URL=http://127.0.0.1:5184 \
E2E_API_BASE_URL=http://127.0.0.1:8020 \
E2E_OUTBOX_DIR=/tmp/studyplanner-completion/mail-outbox \
E2E_CROSS_BROWSER=true E2E_LIVE_LEARNING=true \
npm --prefix frontend run e2e -- e2e/learning-live.spec.ts
```

Đọc hướng dẫn và test mới nhất trước khi chạy: schema/phiên bản pack có thể thay đổi vì các sửa lỗi hợp lệ. Cập nhật smoke để kiểm tra đúng policy mới, giữ hoặc tăng kiểm tra thay vì bỏ các case khó.

- Chạy đúng matrix đã cấu hình: Chromium desktop/mobile, Firefox desktop, WebKit desktop/mobile.
- Test bất biến planner với dữ liệu ngẫu nhiên/oracle độc lập; test scoring đúng/sai/biên cho các loại câu hỏi và mẫu biến thể.
- Kiểm tra upgrade D1, FK, content import lặp, giữ attempt cũ và backup/restore trên database tạm.
- Kiểm thử Gemini thường dùng provider giả lập. Nếu cần xác nhận provider thật, dùng live smoke riêng, dữ liệu tổng hợp, số lượt giới hạn và ghi rõ kết quả; không gọi hàng loạt có phí để chạy regression.
- Bổ sung test cho các case A1–A12 cần thiết, đặc biệt những case đã tái hiện. Không coi test cũ xanh là đủ.

## 7. Điều kiện bàn giao

- Có kết quả cho đủ A1–A12; mỗi mục ghi nguyên nhân, cách sửa, test và tình trạng thực tế. Không đánh dấu xong chỉ vì đã viết code.
- Hai lượt luyện/nộp trong cùng màn hình hoạt động; tự luận có đường đi đến kết quả; thời gian không ghi đè/cộng lặp; preview/generate nhất quán; dữ liệu tiên quyết và biến thể thật được dùng.
- Các luồng auth → parent setup → plan → student study/retry/review → parent report, cùng offline/conflict/multi-tab, chạy trên code cuối.
- Không mất dữ liệu, không phục hồi mock logic, không xóa tính năng để qua test và không đổi phong cách UI khách hàng đã chọn.
- Tài liệu `COMPLETION_CHECKLIST.md`, acceptance và báo cáo UI khớp kết quả kiểm tra hiện tại, có ngày/lệnh/artifact, tách phần đã chạy với phần chưa xác minh.
- Ghi báo cáo cuối ở `document/PROJECT_COMPLETION_REPORT.md`: thay đổi, migration, contract/công thức mới, kết quả test, screenshot/trace, hướng dẫn local và phần còn cần đầu vào/công cụ nếu có.

Nếu có giới hạn thực sự về môi trường hoặc quyết định bên ngoài, hoàn thành tất cả phần độc lập, trình bày đúng giới hạn và không tự tuyên bố toàn bộ dự án hoàn tất. Giải quyết các lựa chọn kỹ thuật thông thường bằng phán đoán của bạn; không dừng liên tục để xin duyệt những việc đã nằm trong phạm vi trên.

**Bắt đầu kiểm tra repository và triển khai ngay. Mục tiêu là một bản local hoàn chỉnh, có bằng chứng kiểm chứng và bảo toàn dữ liệu đang có.**
