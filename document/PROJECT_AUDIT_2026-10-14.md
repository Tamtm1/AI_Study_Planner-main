# Rà soát hoàn thành dự án và thuật toán — 14/10/2026

## Kết luận

**Chưa đạt điều kiện đóng dự án local.** Các luồng nền và nhiều ràng buộc đã hoạt động, nhưng có lỗi nộp lượt luyện lại, thiếu bước xử lý kết quả tự luận, sai lệch thời gian báo cáo, phân bổ thời gian chưa đúng với thời lượng bài thực tế và một regression E2E sau thay đổi giao diện.

Rà soát trên working tree hiện tại của nhánh `feat/mvp`, HEAD `efa3560`, bao gồm các thay đổi giao diện chưa commit. Không dùng kết quả nghiệm thu ngày 10/10 làm bằng chứng cho code ngày 14/10. Không thay đổi source ứng dụng, nội dung học hoặc dữ liệu local đang dùng của chủ dự án trong lượt rà soát này.

Phạm vi đánh giá là sản phẩm **local** theo yêu cầu đã thống nhất. Triển khai server, D1 remote và production không được tính là lỗi còn thiếu của bản local này.

## Kiểm tra thực sự đã chạy

| Kiểm tra | Kết quả ngày 14/10 |
|---|---|
| Backend Python, toàn bộ `backend/tests` | **143 passed**, 9,35 giây |
| Worker/D1 adapter, toàn bộ `npm test` | **39 passed**, 30,89 giây; dùng SQL/schema/transaction thật trên SQLite in-memory theo test adapter hiện có |
| Ruff, frontend lint, TypeScript/Vite build | Qua |
| Playwright desktop Chromium: learning-player, parent-planner, reliability, workspace-ui | **7 passed / 1 failed**, khoảng 2,1 phút, chạy trên FastAPI → Worker → D1 local riêng |
| Ca browser riêng: học xong → Luyện lại → nộp lần hai | Lần đầu HTTP 200; lần hai **HTTP 409 `event_id_conflict`** |
| `scripts/smoke_learning.py` qua FastAPI → Wrangler → D1 local riêng | **376 checks qua**; hoàn thành 16 unit Toán 6 và 1 bài hoạt động; không gọi Gemini |
| Tái hiện Worker riêng | Xác nhận xung đột submit event, ghi đè số phút sau retry, giới hạn đếm thời gian 120 giây/checkpoint và rubric chặn ghi mastery |
| Tái hiện planner Python | Xác nhận xếp 40 phút khi có thể xếp hợp lệ 60; preview tạo 4 slot dù giới hạn là 1 phiên/ngày |
| Interval subtraction | **1.000 tình huống ngẫu nhiên qua**, đối chiếu với oracle tập phút độc lập |
| Cấu hình Gemini | `SDK/key/model configured: True`; **không gọi provider live** trong lượt này |
| Phân tích pack nội dung | 456 unit, 304 bài học có chấm đánh giá, 152 hoạt động; 84 bài học có câu tự luận exit bắt buộc; 456/456 prerequisite trống; 294/304 bài đánh giá chưa có biến thể exit |

Chỉ chạy browser matrix **desktop Chromium** trong lượt này. Chưa chạy lại toàn bộ Firefox/mobile/WebKit, Docker Compose hoặc audit screen reader. Không có kết quả Hosted CI mới từ lượt rà soát này.

State thử riêng: `/tmp/studyplanner-audit-20261014`, cổng frontend/API/Worker `5184/8020/8800`. Stack thử được dừng khi kết thúc; không dừng các tiến trình có trước của người dùng.

## Phát hiện cần xử lý

P1: chặn một luồng quan trọng hoặc chặn nghiệm thu. P2: sai kết quả/thiếu hành vi ảnh hưởng chất lượng sản phẩm. P3: vấn đề của mã tham khảo không được luồng runtime sử dụng.

### A1 — P1: Luyện lại rồi nộp trong cùng màn hình bị lỗi 409

- Nguồn: `frontend/src/features/learning/useLearningSession.ts:51`, `:160`, `:187`.
- `submitEvent` được tạo một lần khi hook mount. `start(true)` tạo attempt mới nhưng chỉ thay `startEvent`, không tạo submit event cho attempt mới.
- Worker kiểm tra fingerprint và attempt của event nên từ chối mã đã thuộc lượt trước. Đây là bảo vệ idempotency đúng ở Worker; vòng đời event phía frontend đang sai.
- Đã tái hiện qua trình duyệt thật, hoàn thành hai lượt học cùng một bài: lần đầu 200, lượt luyện lại 409 `event_id_conflict`.
- Hướng sửa: gắn submit event với attempt và payload nộp bài. Retry cùng một thao tác giữ event; attempt/payload mới có event mới. Thêm regression cho hoàn thành hai lượt liên tiếp và retry khi mất response.

### A2 — P1: 84 bài học có tự luận bắt buộc bị dừng ở needs_review, chưa có luồng duyệt để cập nhật tiến độ

- Nguồn: `cloudflare/d1-adapter/src/learning.js:261`, `:280`; các endpoint hiện có trong `backend/app/api/v1/learning.py`.
- Câu `short_answer` không được chấm tự động là quyết định hợp lý. Tuy nhiên chỉ cần có một câu tự luận exit bắt buộc, cả bài không ghi `student_unit_progress`/evidence dù phần xác định được đã đạt điểm cao.
- Tái hiện: submit thành công, score 100 cho phần tự chấm, trạng thái `needs_review`, số row `student_unit_progress` vẫn bằng 0.
- Pack hiện có **84/304 bài học có chấm đánh giá** thuộc trường hợp này, phân bố: GDCD 12, Lịch sử/Địa lí 14, Tin học 10, KHTN 15, Công nghệ 9, Tiếng Anh 12, Ngữ văn 6, Toán 6.
- Chưa có endpoint/UI để người có quyền hoàn tất review; phản hồi rubric từ Gemini chỉ tham khảo và không giải quyết trạng thái này. Khi chưa có progress, planner tiếp tục thấy bài chưa được đánh giá.
- Hướng sửa: có luồng review với quyền và nhật ký rõ, hoặc phân tách evidence theo objective và điều kiện hoàn thành phù hợp. Không sửa bằng cách cho AI tự tạo điểm chính thức hoặc coi mọi tự luận là đúng.

### A3 — P1: E2E phụ huynh → học sinh hiện không qua sau thay đổi UI

- Nguồn: `frontend/e2e/parent-planner.spec.ts:180`; `frontend/src/pages/student/DashboardPage.tsx`.
- `.welcome-banner-copy p` không còn sau đổi hero dashboard. Tên bài tiếp theo vẫn có ở vùng lời khuyên, nhưng contract locator của test đã mất.
- Đã chạy: 7/8 desktop Chromium qua, test parent-planner lỗi tại assertion tên bài trên dashboard.
- Đây là regression của giao diện/contract test; không phải bằng chứng tạo kế hoạch bị lỗi. Tuy nhiên gate CI hiện tại sẽ không xanh.
- Hướng sửa: giữ hook trên vùng nội dung tương đương hoặc chuyển assertion sang locator semantic ổn định, vẫn xác minh dashboard hiển thị đúng bài được xếp. Không bỏ assertion.

### A4 — P2: Planner bỏ phí thời gian vì chia slot trước khi biết duration thật của learning unit

- Nguồn: `backend/app/services/planner/slots.py:47`; `backend/app/services/planner/generation.py:218`, `:257`.
- Slot được tạo theo `session_minutes`, mặc định 30. Khi unit cần 20 phút, task kết thúc sớm nhưng slot kế tiếp vẫn giữ mốc của phiên 30 phút.
- Tái hiện: rảnh 18:00–19:30, nghỉ 10 phút, tối đa 3 phiên/ngày, 3 môn với mỗi bài 20 phút, mục tiêu 60 phút. Engine chỉ xếp 18:00–18:20 và 18:40–19:00, tổng 40 phút.
- Lịch hợp lệ có thể là 18:00–18:20, 18:30–18:50, 19:00–19:20, tổng 60 phút, vẫn đúng mọi giới hạn.
- Đây không chỉ là yêu cầu tối ưu tuyệt đối: engine có thể báo thiếu sức chứa khi còn một cách xếp đơn giản đáp ứng mục tiêu. **440/456 unit hiện dài 20 phút**, nên tình huống có ý nghĩa với dữ liệu thật.
- Hướng sửa: phân bổ theo free window và duration của unit, hoặc tái chia phần còn lại sau khi đặt task, rồi áp dụng validator cuối.

### A5 — P2: Preview sức chứa chưa áp dụng giới hạn số phiên và khả năng xếp bài của Learning Engine

- Nguồn: `backend/app/services/planner/preview_service.py:68`, `:79`, `:94`.
- Preview cộng tổng các slot thuần thời gian, không dùng `max_daily_sessions`, giới hạn bài mới/môn hoặc duration/điều kiện của nội dung.
- Tái hiện: giới hạn 1 phiên/ngày, giờ rảnh 18:00–21:00; preview vẫn trả **4 slot / 120 phút**. Generate áp dụng giới hạn 1 phiên.
- Hướng sửa: tách rõ sức chứa thời gian lý thuyết và sức chứa khả thi; preview khả thi phải dùng cùng các ràng buộc và cùng snapshot/catalog với generate. Không trình bày một con số như khả năng đạt mục tiêu nếu generator không thể dùng nó.

### A6 — P2: Thời gian thực học bị đếm thiếu và chưa đo hoạt động thực

- Nguồn: `cloudflare/d1-adapter/src/learning.js:185`, `:189`; `frontend/src/features/learning/useLearningSession.ts`.
- Mỗi checkpoint chỉ cộng tối đa 120 giây kể từ checkpoint trước. Frontend chỉ gửi checkpoint khi đổi bước/đánh dấu block, chưa có heartbeat theo thời gian hoạt động và visibility.
- Mô phỏng một khoảng 30 phút giữa checkpoint: Worker chỉ cộng **120 giây**. Ngược lại, khoảng mở tab không hoạt động cũng có thể được cộng tối đa 120 giây khi bấm tiếp.
- Không thể dùng giá trị hiện tại làm thời gian thực học chính xác trên dashboard/báo cáo. Nó không ảnh hưởng công thức điểm, nhưng ảnh hưởng số liệu báo cáo.
- Hướng sửa: heartbeat có kiểm soát, cộng delta được server giới hạn và có tín hiệu visibility/interaction; hoặc đổi cách diễn đạt metric nếu chỉ giữ ước lượng thời gian tương tác.

### A7 — P2: Nộp lượt luyện lại ghi đè thời gian phiên cũ, làm task và history không nhất quán

- Nguồn: `cloudflare/d1-adapter/src/learning.js:332`, `:336`.
- Mọi lần submit đều cập nhật `study_tasks.actual_minutes`, nhưng completion history chỉ ghi một lần.
- Tái hiện với submit event mới hợp lệ: phiên đầu 30 phút; lượt sau có dưới một phút. Task đổi thành **1 phút**, history vẫn **30 phút**. Dashboard tổng hợp từ task sẽ giảm thời gian đã ghi nhận.
- Hướng sửa: chốt quy tắc số phút theo task/attempt và giữ nhất quán; ví dụ giữ thời gian completion gốc và tổng hợp luyện thêm riêng. Không ghi đè âm thầm hoặc cộng lặp khi retry.

### A8 — P2: Có code lọc tiên quyết nhưng dữ liệu chưa tạo quan hệ tiên quyết

- Nguồn: `backend/app/services/planner/generation.py:384`, `:390`; `document/learning-content/packs/local-preview.json`.
- **456/456 unit có prerequisites rỗng**, gồm các bài Toán 6 về tập hợp, số nguyên tố, UCLN/BCNN. Điều kiện `any(code not in mastered_codes ...)` luôn false với pack hiện tại.
- Thứ tự catalog vẫn hỗ trợ ưu tiên bài trước, nhưng không ngăn xếp bài sau khi kiến thức nền chưa được nắm vững.
- Hướng sửa: xác định quan hệ tiên quyết cho các bài thực sự phụ thuộc nhau, kiểm tra code tồn tại/cycle/scope, nhập version nội dung mới theo cơ chế hash/review; không tự gán mọi bài một chuỗi cứng.

### A9 — P2: Chưa đủ biến thể để bảo đảm bài ôn trễ là một kiểm tra khác

- Nguồn: template selection trong `cloudflare/d1-adapter/src/learning.js`; pack nội dung và yêu cầu mục 9 trong `document/LEARNING_PRODUCT_PLAN.md`.
- Chỉ **10 unit** hiện có question template; **294/304 bài đánh giá** không có biến thể exit. Shuffling option đổi vị trí nhưng không đổi câu hỏi/đáp án đã được xem sau lần nộp trước.
- Với template đã có, chọn ngẫu nhiên cũng chưa loại biến thể đã dùng ở lượt trước. Vì vậy chưa thực hiện được bảo đảm "câu hỏi ôn trễ dùng biến thể khác".
- Hướng sửa: thêm ngân hàng biến thể được kiểm tra trước và lựa chọn tránh lặp phù hợp; diễn đạt mastery confirmed như tín hiệu ước lượng, không chứng nhận chống gian lận tuyệt đối.

### A10 — P2: Dashboard gắn nguồn Gemini và SM-2 cho nội dung đang là rule cố định

- Nguồn: `frontend/src/pages/parent/DashboardPage.tsx:52`, `:64`; `frontend/src/pages/student/DashboardPage.tsx:203`, `:219`, `:222`.
- Parent recommendation là biểu thức điều kiện từ pending/review/next task, nhưng tiêu đề ghi "từ AI Gemini".
- Student advice là chuỗi template frontend, nhưng tiêu đề hardcode "Gemini 1.5 Flash" và lời khuyên ghi ôn theo SM-2.
- Dashboard API hiện chỉ đọc D1; luồng runtime dùng `evidence-v2` hoặc `confidence-v1`, không gọi `calculate_sm2`. Gemini có code thật ở planner enrichment/tutor/authoring, nhưng điều đó không biến các chuỗi dashboard này thành phản hồi Gemini.
- Hướng sửa: ghi "Gợi ý hệ thống" cho rule cố định; chỉ gắn nguồn/model khi có metadata từ phản hồi provider thật. Giữ giao diện gốc nhưng thay thông tin demo không còn chính xác.

### A11 — P2: Test showcase có thể chụp trang 404 rồi báo thành công

- Nguồn: `frontend/e2e/screenshots-showcase.spec.ts:85`, `:109`, `:140`, `:144`, `:148`.
- Gọi API `/students/{id}/schedules` và POST `/students/{id}/tasks` không phải API đang hỗ trợ; không assert status của bước seed này.
- Điều hướng `/parent/curriculum`, `/parent/study-plan`, `/profile` không được router mount; chỉ assert có h1 nên trang 404 cũng đạt.
- Ảnh/showcase pass không chứng minh màn tương ứng tồn tại hoặc đã có dữ liệu. Báo cáo UI hiện ghi hoàn thành 100% không phù hợp với kết quả E2E thực tế của lượt này.
- Hướng sửa: dùng đúng route, assert tên heading/URL/không có 404, seed bằng API thực và kiểm tra status/tài nguyên tạo ra. Showcase không thay thế test hành vi.

### A12 — P3: Hàm SM-2 tham khảo có khác biệt rounding so với mô tả gốc

- Nguồn: `backend/app/ai/spaced_repetition.py:42`.
- Hàm dùng `round(interval * ease_factor)`; mô tả SM-2 gốc yêu cầu làm tròn lên.
- Tái hiện: interval 6, EF 2,4, quality 4, repetitions 2 → code trả 14 ngày; quy tắc ceiling trả 15 ngày.
- Hàm này chưa được route/service runtime gọi, nên không phải nguyên nhân lịch ôn đang chạy hiện tại. Chỉ cần sửa và thêm test chuẩn nếu giữ hoặc tái sử dụng module với tên SM-2.
- Nguồn đối chiếu: [SuperMemo — mô tả thuật toán SM-2 gốc](https://www-beta.supermemo.com/archives1990-2015/english/ol/sm2).

## Những phần thuật toán đã có bằng chứng hoạt động

| Thành phần | Đánh giá trong phạm vi đã thử |
|---|---|
| Hợp/trừ interval `[start,end)` | Đúng với các unit test và 1.000 oracle cases ngẫu nhiên |
| Trừ giờ trường/học thêm/ăn nghỉ/ngủ, clip giờ đã qua, tính UTC theo timezone | Test cơ bản qua; không phát hiện lỗi trong các case hiện có. Chưa chứng minh mọi DST/timezone trên toàn thế giới |
| Giới hạn phút/ngày, thời lượng/phiên, nghỉ, task cố định | Validator và test kiểm tra ràng buộc cơ bản qua; vẫn có vấn đề sức chứa A4/A5 |
| Ưu tiên môn | Công thức weights/clamp, mục tiêu riêng, khoảng thiếu mastery, môn yếu, deadline, tải học thêm và giảm điểm theo phút đã xếp được test; đây là heuristic được thiết kế, chưa có nghiệm thu hiệu quả sư phạm |
| Mục tiêu tuần | Không cộng trùng giờ chung/giờ môn, lấy mục tiêu lớn nhất cho cùng môn, phát hiện xung đột tổng; test qua |
| Chấm câu xác định | So đáp án phía server, chuẩn hóa text/set/order/mapping, tolerance số; test qua. Câu tự luận có chủ đích không tự tạo điểm |
| Evidence-v2 | Công thức signal/EMA/delayed review đúng với kế hoạch hiện tại; không tăng mastery từ luyện lặp cùng ngày và không ghi mastery cho hoạt động. Vẫn thiếu review pipeline A2 |
| Retry/transaction/phân quyền | Test Worker xác nhận ghi kết quả/evidence một lần và rollback khi lỗi; issue A1 nằm ở frontend tái sử dụng event sai vòng đời |
| Gemini | Có enrichment/tutor/authoring thật, quota/schema/fallback và giữ lịch; lượt này chỉ xác nhận cấu hình, không xác nhận lại provider live |

Lịch ôn runtime hiện là bảng evidence 1/2/4/7/14 ngày, có thể 30 ngày sau ôn trễ thành công. Đây là **heuristic evidence-v2**, đã được mô tả trong plan, không phải SM-2 gốc. Không cần đổi sang OR-Tools/SM-2 chỉ để đóng bản local nếu lựa chọn greedy/evidence-v2 vẫn là phạm vi sản phẩm được chấp nhận; cần sửa thông tin giao diện và các lỗi thực tế ở trên.

## Các cổng còn mở trong plan

- Screen-reader audit thủ công và analytics tổng hợp còn được đánh dấu chưa hoàn thành trong `LEARNING_PRODUCT_PLAN.md`.
- Compose/container thật chưa có bằng chứng mới trên máy này; không tìm thấy lệnh Docker trong PATH. Không đánh đồng với việc stack chạy trực tiếp bị lỗi: stack local và HTTP smoke đã chạy trong lượt này.
- Nội dung được owner phê duyệt theo receipt. Rà soát này kiểm tra cấu trúc/chấm/luồng tiến độ; chưa kiểm chứng kiến thức và đáp án của toàn bộ 456 bài với chuyên gia bộ môn.
- CI/cloud deployment để sau theo yêu cầu; kết quả unit/local không chứng minh production.

## Thứ tự xử lý đề xuất

1. Sửa A1 và thêm E2E hai lần nộp; xử lý A3 để khôi phục gate frontend.
2. Chốt cơ chế review A2 để 84 bài không bị dừng tiến độ.
3. Sửa A6/A7 để báo cáo thời gian nhất quán; thêm case đọc lâu, tab nền và luyện lại.
4. Hợp nhất preview/generate quanh duration thực và ràng buộc Learning Engine để xử lý A4/A5.
5. Bổ sung/kiểm chứng prerequisites và biến thể A8/A9; không ghi đè version nội dung đã được dùng.
6. Sửa nguồn AI trên dashboard A10 và chất lượng test/báo cáo A11.
7. Hoàn tất các cổng local còn trong phạm vi, rồi chạy đầy đủ regression browser matrix và HTTP smoke trên bản release mới.

## Artifact của lượt kiểm tra

- HTTP smoke: `/tmp/studyplanner-audit-20261014/smoke-learning.json`.
- E2E trace/error context: `/tmp/studyplanner-audit-20261014/playwright/`.
- Ảnh lỗi retry submit: `/tmp/studyplanner-audit-20261014/retry-submit-error.png`.
- Tái hiện Worker in-memory: `/tmp/studyplanner-algorithm-audit.mjs`.
- Tái hiện browser thật: `/tmp/studyplanner-browser-retry-audit.mjs`.

Các artifact trong `/tmp` là tạm thời. Báo cáo này lưu kết quả và tham chiếu source lâu dài; không có credentials/API key trong báo cáo.
