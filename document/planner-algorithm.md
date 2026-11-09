# Planner Engine: slot preview, tạo và tái sinh kế hoạch tuần

Interval/slot engine và bộ tạo plan nằm trong `backend/app/services/planner/`. Phép tính chạy bằng Python; Worker đọc snapshot D1 sau kiểm tra quyền, xác minh curriculum và ghi plan/task. `greedy-topics-v6` giữ định dạng lịch sử; plan Learning có thêm `learning-units=evidence-v2` trong generation notes.

## Learning Unit và giới hạn mật độ

Khi `LEARNING_ENGINE_ENABLED=true`, candidate là Learning Unit trong catalog hợp lệ theo lớp/môn/nhánh; phải published, hoặc draft preview được bật ở development/test. Topic chưa có unit không sinh task giả. Unit giữ nguyên thời lượng, không bị chia thành phiên chưa đủ bài. Task lưu unit/version/hash/policy và tên unit.

Prerequisite chỉ mở khi các unit tiền đề có mastery và objective tối thiểu 70. Priority dùng objective yếu nhất, ngày ôn và mục tiêu môn; tín hiệu confidence legacy không thay evidence-v2. Một unit đã được giữ trong fixed tasks không được xếp lặp khi regenerate. Lượt ôn đến hạn được ưu tiên; nếu đã xếp nhiều review hơn bài mới và vẫn có bài mới hợp lệ, phân bổ tiếp nhường chỗ cho bài mới để tránh bị review chiếm hết lịch.

Mặc định tối đa 3 phiên/ngày, 1 unit mới cùng môn/ngày, không hai phiên cùng môn liên tiếp và nghỉ ít nhất 10 phút. Phiên ôn có nhãn review, chỉ áp dụng khi `next_review_at` đã đến hạn; không dùng nhãn này để vượt giới hạn bài mới. Candidate kiểm tra cả phiên trước và sau, kể cả task giữ lại. Worker kiểm tra tổng ngày/môn, adjacency, policy/version/hash và revision trước ghi.

Không đủ lịch trả kế hoạch một phần với shortfall `INSUFFICIENT_STUDY_CAPACITY`; thiếu unit của một môn trả `LEARNING_CONTENT_UNAVAILABLE`. Không có unit nào trả 422 kèm danh sách môn bị thiếu. Phiên đã có attempt giữ nguyên version và không được dời/tái tạo. Tắt Learning Engine giữ nhánh topic/complete cũ cho dữ liệu legacy.

## Quy tắc thời gian

- `weekday`: 0 là Thứ Hai, 6 là Chủ nhật. Mỗi khung giờ nhập dạng `HH:mm`, `start_time < end_time` và lặp lại hằng tuần.
- Dùng interval nửa mở `[start,end)`: hai khung chạm nhau ở đầu/cuối không chồng lấn.
- Chuyển giờ địa phương của học sinh sang UTC để merge/trừ khoảng. Giờ ngủ như 22:00–06:30 được tách qua nửa đêm; kết quả API trả ISO 8601 có offset địa phương.
- `free = available - (school ∪ extra ∪ blocked ∪ sleep ∪ fixed_tasks)`. Task thuộc plan `active`/`completed` ở trạng thái `pending`/`in_progress`/`completed`, cùng task `completed` của plan đã lưu trữ, được xem là đã chiếm giờ.
- Phần đã qua của ngày hiện tại bị cắt ở phút kế tiếp. Ngày đã qua trả danh sách rỗng.

## Phiên học

Từ mỗi khung rảnh, sinh phiên có độ dài tối đa `session_minutes`, giới hạn bởi số phút còn lại trong khung, ngân sách `max_daily_minutes` và `max_continuous_minutes`. Bỏ phần dư ngắn hơn `minimum_session_minutes`. Giữa hai phiên có `break_minutes`; nếu người dùng đặt nghỉ bằng 0, bộ sinh dừng khi chạm giới hạn học liên tục cho đến khi có khoảng trống tự nhiên. Task cũ được giữ lại khi tái sinh cũng tiêu thụ ngân sách phút của ngày đó; slot mới phải cách task cũ ít nhất thời gian nghỉ đã đặt (một phút khi nghỉ đặt bằng 0). Validator tính giới hạn ngày và học liên tục trên cả task mới lẫn task giữ lại. Một khung rảnh không bắt buộc được lấp đầy.

Ví dụ: Thứ Ba rảnh 18:00–21:00, học thêm 18:00–19:30, ăn tối 19:30–20:00 thì chỉ còn 20:00–21:00. Với phiên 30 phút, nghỉ 10 phút và phiên tối thiểu 15 phút, preview tạo 20:00–20:30 và 20:40–21:00.

`GET /api/v1/students/{student_id}/plans/preview?week_start=YYYY-MM-DD` yêu cầu `week_start` là Thứ Hai. Khi chưa có availability, API trả `422` với `PLANNER_INPUT_INCOMPLETE`; khi đã có dữ liệu nhưng không còn phiên hợp lệ, trả `200` với `NO_VALID_SLOTS`. Preview chỉ tính chỗ trống, chưa chọn môn/Topic và chưa ghi plan. Response có mục tiêu tuần, sức chứa tối đa từ giờ rảnh và phần chắc chắn thiếu nếu sức chứa không đủ; đây chưa phải số phút plan thực tế.

## Mục tiêu giờ/tuần và phân bổ giữa các ngày

- Goal gắn môn đặt mục tiêu phút/tuần cho môn đó. Nhiều goal cùng môn lấy số giờ lớn nhất, không cộng lặp. Goal chung đặt tổng phút/tuần; nhiều goal chung cũng lấy số lớn nhất. Nếu tổng mục tiêu theo môn vượt mục tiêu chung, preview/generate trả `422 GOAL_HOURS_CONFLICT` để phụ huynh sửa.
- Nếu không có goal chung, tổng mục tiêu ít nhất là 5 giờ/tuần; khi tổng mục tiêu theo môn lớn hơn 5 giờ thì lấy tổng đó. Không có goal nào cũng dùng mặc định 5 giờ. Mục tiêu là trần phân bổ mềm cho tuần; giờ rảnh, `max_daily_minutes`, nghỉ và các task giữ lại là ràng buộc cứng. Lịch không đủ thì để thiếu và báo rõ, không xếp thêm ngoài giới hạn.
- Task đã bắt đầu/hoàn thành được giữ khi tái sinh, tính vào tổng phút mục tiêu và mục tiêu môn của tuần. Planner lấy một slot mỗi ngày trong mỗi lượt, rồi quay lại slot thứ hai, để có giờ rảnh ở nhiều ngày thì kế hoạch trải đều. Môn chưa đạt mục tiêu riêng được chọn trước nếu còn Topic đủ thời lượng; sau đó dùng điểm ưu tiên của planner. Topic khác nhau trong cùng ngày được ưu tiên trước khi lặp.
- `goal_summary` được lưu cùng plan theo migration `0022_weekly_goal_summary_d1.sql`: mục tiêu, phút đã xếp/giữ, phút còn thiếu, lý do thiếu (`INSUFFICIENT_TIME`, `NO_ELIGIBLE_TOPICS` hoặc `MINIMUM_SESSION`) và phần theo môn. Plan cũ không có trường này cho đến khi tái sinh. Khi task giữ lại đã đạt mục tiêu, tái sinh có thể xóa toàn bộ task `pending` mà không tạo task mới. Quy tắc mục tiêu có từ v4; `greedy-topics-v6` thêm cân bằng thời lượng giữa các môn. Kế hoạch đã lưu chỉ đổi khi phụ huynh chủ động tái tạo.

## Curriculum seed hiện có

D1 local hiện có 449 Topic/67 nhánh cho 11/14 mã môn lớp 6–9 và Learning Engine schema ở migration `0001`–`0035`. Kho nội dung có 456 bài/2.752 câu trên đủ 449 Topic; 392 bài được Gemini tạo và toàn bộ unit hiện có owner receipt đúng hash. 403 receipt là blanket approval theo chỉ đạo chủ dự án ngày 10/10, không phải review độc lập của chuyên gia. Nguồn/trang/mục và ngày đối chiếu của Codex nằm trong `CURRICULUM_SOURCE_AUDIT.json`; xem [kiểm kê](CURRICULUM_COVERAGE.md) và [coverage bài học](learning-content/coverage.json). `estimated_minutes`/`order_index` là ước tính planner, không phải số tiết/thứ tự chính thức. `semester` để trống vì lịch dạy phụ thuộc trường.

Snapshot chỉ lấy Topic verified đúng lớp và môn đã chọn, phần chung cộng nhánh `student_subjects.curriculum_variant_id`. Để trống nhánh thì chỉ dùng phần chung. Tin học 8–9, Công nghệ 9 và thể thao có lựa chọn theo trường; API và trigger D1 kiểm tra lại lớp/môn/nhánh lúc ghi. Thay nhánh có task chưa xong bị chặn, phải lưu trữ plan trước; chuyển lớp không xóa tiến độ cũ.

Ngoại ngữ 1 là Tiếng Anh. Giáo dục địa phương chưa có tỉnh/thành; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi, bị chặn ở snapshot và khi ghi task, kể cả lựa chọn cũ. Gemini không tự tạo Topic.

## Tạo plan xác định

`POST /api/v1/students/{student_id}/plans/generate` nhận `{"week_start":"YYYY-MM-DD"}` và chỉ cho parent tạo. Worker snapshot đọc cùng batch học sinh/timezone, `input_revision`, settings, slot đầu vào, task đã giữ, môn đã chọn, mục tiêu và Topic verified. Nếu thiếu availability/môn hoặc Topic cho một môn đã chọn, FastAPI trả `422` với mã/lý do; nếu không có slot đủ dài trả `NO_VALID_SLOTS`. `GET /api/v1/students/{student_id}/plans/current?week_start=...` tải lại plan đã tạo cho tuần đó để giao diện giữ được kết quả sau khi mở lại trang.

Điểm môn trong `greedy-topics-v6` được tính như sau, rồi giới hạn trong `[0,100]`. Các hệ số ưu tiên nằm chung trong `PriorityWeights` của `generation.py`:

- Nếu có `priority_override`, dùng đó làm điểm nền. Nếu không, cộng `0.25 × max(0, target_level × 20 − subject_mastery)`, 25 cho môn yếu, 20 cho môn mục tiêu và 15 nếu deadline gần (trong 7 ngày từ đầu tuần). Nếu chưa có mastery thì dùng strength do phụ huynh nhập làm ước lượng; nếu không có cả hai thì không cộng/trừ thành phần mastery. Trừ tối đa 20 theo số phút học thêm gắn với môn.
- Mỗi Topic chỉ được cộng 20 điểm ôn từ ngày ôn trở đi; Topic mastery dưới 50 được cộng tối đa 5 theo mức mastery thấp. Topic chưa có lịch sử vẫn là trạng thái riêng, không xem là mastery 0.
- Lý do task gồm `REVIEW_DUE`, `LOW_MASTERY`, `WEAK_SUBJECT`, `GOAL_SUBJECT`, `LOW_STRENGTH`, `CURRICULUM_ORDER` theo mức ưu tiên tương ứng. Goal chung cộng cùng hệ số mục tiêu cho mọi môn đã chọn.

Planner xếp Topic theo `order_index`, rồi ID; `estimated_minutes` là lượng còn lại ban đầu trong lần generate đó. Nó đi theo slot thời gian, chọn điểm cao nhất trong các Topic chưa được xếp vào cùng ngày; khi mọi Topic đủ thời lượng đã có phiên trong ngày thì mới lặp lại một Topic. Khi chọn phiên, điểm phân bổ là `điểm ưu tiên − 0,2 × phút đã xếp cho môn trong tuần`, tính cả phiên giữ lại/đã hoàn thành. Điểm giảm này không thay điểm ưu tiên gốc hiển thị trên task. Môn đã có nhiều thời gian dần nhường cho môn khác; các môn chưa đạt mục tiêu riêng vẫn được lọc trước bước này. Nếu cùng môn với phiên phân bổ trước thì đổi sang môn khác khi chênh lệch điểm phân bổ không quá 8. Các hệ số đều ở `PriorityWeights`, không dùng Gemini để tự đổi phân bổ. Topic có thể tách thành nhiều task qua các ngày; planner bỏ phần dư nhỏ hơn `minimum_session_minutes`. Mỗi task lưu môn, `curriculum_topic_id`, mã lý do, thời gian có timezone và phút dự kiến. Migration `0008_plan_topic_tasks_d1.sql` thêm các trường liên kết vào `study_tasks`.

Khi tái sinh, các Topic của task đang học hoặc đã hoàn thành cũng được tính là đã xếp trong ngày đó, nên phiên mới ưu tiên Topic khác nếu còn lựa chọn.

Trước khi ghi, validator yêu cầu mỗi task nằm trọn trong một slot preview, đúng giới hạn phiên, không chồng task và không vượt ngân sách ngày hoặc giới hạn học liên tục khi tính cả task đã giữ. Worker kiểm tra lại parent ownership, subject đã được học sinh chọn và Topic verified đúng grade/subject/nhánh hiện tại. D1 so `input_revision` với revision hiện tại ngay trong batch; thay đổi lịch/settings/môn/goal/task/progress giữa lúc xử lý trả 409, không ghi plan/task. Trigger overlap chặn các phiên còn hiệu lực chồng nhau. Sau đó D1 batch ghi plan `active` cùng tasks; plan active khác phủ cùng tuần gây `409`. Slot/môn/Topic do thuật toán xác định; Gemini chỉ bổ sung gợi ý cho task nếu được cấu hình.

## Task feedback và topic progress

Task API gồm `GET /api/v1/students/{student_id}/tasks/today`, danh sách theo khoảng ngày, cùng `POST /api/v1/study-tasks/{task_id}/start|complete|skip`. Chỉ tài khoản học sinh sở hữu task được đổi trạng thái. Mỗi thao tác có `event_id`; Worker lưu event trong `task_histories`, chặn chuyển trạng thái lặp và hoàn tất cập nhật bằng D1 batch. Retry cùng event ID trả lại kết quả cũ.

Khi hoàn thành, học sinh gửi actual minutes, difficulty 1–5, confidence 1–5 và ghi chú tùy chọn. Chỉ event `completed` cập nhật `student_topic_progress`; skip không thay mastery hoặc ngày ôn. Confidence 1–5 đặt khoảng ôn lần lượt 1, 2, 4, 7, 14 ngày theo ngày địa phương của học sinh. `confidence-v1` dùng tín hiệu `clamp(0,100, confidence × 20 − (difficulty − 3) × 5)`; lần đầu lấy tín hiệu trực tiếp, các lần sau cập nhật `clamp(0,100, 0.7 × old + 0.3 × signal)`. Progress môn là trung bình mastery của Topic đã học, đồng thời API trả riêng số Topic đã học/tổng Topic và số Topic đến hạn.

Planner `greedy-topics-v6` đọc mastery và review date. Ngưỡng mục tiêu là `target_level × 20` (mức 1–5 tương ứng 20–100%; để trống dùng mức 4). Topic đã đạt ngưỡng chỉ được xếp từ ngày ôn trở đi; Topic chưa đạt ngưỡng vẫn có thể được luyện trước ngày ôn nhưng không ghi lý do `REVIEW_DUE` sớm. Điều này khiến các kế hoạch tuần sau phản hồi kết quả học.

`POST /api/v1/students/{student_id}/plans/regenerate` nhận `week_start` và UUID `generation_key`. Worker chỉ xóa task `pending` trong plan tuần đó; task `in_progress`, `completed` và các trạng thái kết thúc được giữ lại. Task đang học/đã xong được đưa vào snapshot giờ đã chiếm để các phiên mới không chồng lịch. `generation_key` làm retry an toàn; cập nhật dùng `last_generation_key` kỳ vọng và token lệnh để tránh hai lần tái sinh đồng thời xóa/ghi task của nhau. Migration `0010_plan_regeneration_keys_d1.sql` thêm các trường khóa này.

Sau khi planner gán xong slot, subject và Topic, Gemini có thể gợi ý phương pháp học, hướng dẫn và lý do ngắn. Gemini nhận `learner_context` gồm lớp, mức hiện tại/mục tiêu, mastery ước lượng và confidence/difficulty gần nhất; giá trị null là chưa biết, không gửi tên/email/ghi chú tự do. Schema chỉ cho phép trả đúng `task_id` cùng các trường mô tả; validator yêu cầu đủ ID duy nhất. Gemini không nhận quyền sửa lịch, môn hoặc Topic. Thiếu API key, timeout, lỗi SDK, hết hạn mức hoặc output sai đều dùng gợi ý hệ thống với `ai_status=fallback`; output hợp lệ có `ai_status=generated`. Migration `0011_task_ai_enrichment_d1.sql` lưu gợi ý cùng task. Migration `0024_gemini_parent_daily_quota_d1.sql` đếm tối đa 10 lần thử Gemini mỗi tài khoản phụ huynh mỗi ngày UTC, dùng chung cho các con; có thể đổi giới hạn 1–100 qua biến `GEMINI_DAILY_REQUEST_LIMIT` ở Worker. Lượt thử vẫn được tính khi Gemini lỗi; tạo plan trùng tuần bị chặn trước bước này. Khi D1 không thể xác nhận hạn mức, planner không gọi Gemini và thử lưu plan bằng gợi ý hệ thống. Model mặc định `gemini-3.5-flash-lite` có thể đổi qua `GEMINI_MODEL`.

Giới hạn hiện tại: 11/14 mã môn/hoạt động lớp 6–9 có Topic verified trong D1 local; Giáo dục địa phương chưa có tỉnh/thành, hai mã ngôn ngữ tự chọn ngoài phạm vi bản này. Nếu học sinh chọn môn chưa có Topic, API liệt kê mã thiếu và không ghi plan. Nhánh đã chọn chỉ là các đơn vị ôn tập rộng; bài thực hành cụ thể cần kế hoạch trường.

Archive plan dừng pending, giữ completed và lịch sử. Completed của plan đã lưu trữ vẫn chiếm giờ và tính vào mục tiêu khi tạo plan khác cùng tuần. Progress hiện tại lọc lớp/nhánh đang chọn, còn bản ghi cũ được giữ để xem lịch sử.

## Phiên bỏ lỡ và dời giờ

Pending đã quá giờ kết thúc chuyển thành missed khi đọc/mutation sau kiểm tra quyền, ghi history một lần. In-progress không tự kết thúc. Student chọn Học bù để start/complete/skip; chỉ completed cập nhật mastery. Parent dời pending/missed trong tuần gốc qua `/study-tasks/{id}/reschedule`, giữ thời lượng và tuân thủ cùng ràng buộc giờ rảnh/ngủ/nghỉ/ngân sách. Snapshot không còn hợp lệ trả 409. History bỏ lỡ/dời được giữ.
