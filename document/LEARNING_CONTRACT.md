# Hợp đồng học, đánh giá và thời gian — 17/10/2026

Áp dụng cho migration `0036`, planner `greedy-topics-v7`, scorer mới `deterministic-v2-review` và evidence `evidence-v2`. React → FastAPI → Worker → D1 tiếp tục là luồng ghi dữ liệu. SM-2 trong `backend/app/ai/spaced_repetition.py` là module tham khảo, không chạy trong luồng này.

## 1. Lượt học và retry

- Một task có nhiều attempt; mỗi attempt ghim version/hash nội dung, câu hỏi, biến thể và đáp án private riêng.
- Event ghi được gắn với **attempt + loại thao tác + payload**. Retry sau lỗi mạng giữ event; payload hoặc attempt mới có event mới. Worker vẫn kiểm tra fingerprint, revision, ownership và state.
- Frontend xếp hàng autosave, checkpoint, hint, start và submit để tránh dùng revision cũ. Khi mất response nộp bài, retry nộp cùng event trực tiếp; không checkpoint lại attempt đã graded.
- Bản nháp và event chưa xác nhận nằm trong sessionStorage theo user/task/attempt. Tab sở hữu Web Lock mới được autosave/heartbeat; thiết bị khác vẫn được bảo vệ bằng revision và lease server.

## 2. Tự luận bắt buộc và phụ huynh đánh giá

1. Học sinh làm đủ nội dung/câu bắt buộc rồi nộp. Task hoàn thành biểu thị **đã nộp đủ**, không đồng nghĩa đã nắm vững.
2. Có câu tự luận exit bắt buộc: `review_status=pending`, `mastery_status=needs_review`, điểm toàn bài `score=null`. Điểm phần xác định được lưu ở `automatic_score`; chưa ghi evidence cả unit cho đến khi đủ đánh giá.
3. Phụ huynh liên kết mở **Giám sát & Báo cáo → Bằng chứng học tập → Chờ đánh giá · mọi tuần → Đánh giá tự luận**. Hàng đợi chứa tối đa 100 bài cũ nhất trên mọi tuần; danh sách tuần vẫn theo tuần đang chọn.
4. Đọc câu trả lời, rubric và nhập đủ điểm từng tiêu chí. `completed` chấm lại tổng bài theo trọng số exit, ghi evidence một lần và gắn nguồn `parent-rubric-v1`. Không mặc định mọi tiêu chí đạt tối đa.
5. Hoặc chọn **Đề nghị luyện lại**, bắt buộc có nhận xét. Attempt đã nộp được giữ nguyên, không tạo mastery. Học sinh đọc nhận xét rồi tạo attempt mới bằng **Luyện lại**; attempt mới có thể nộp và được đánh giá riêng.
6. Nhật ký đánh giá chỉ thêm: reviewer, timestamp, version/hash, revision, rubric version, điểm, nhận xét, decision và request hash. Không chỉnh/xóa lịch sử đã ghi. Retry cùng event trả kết quả cũ; cạnh tranh cập nhật chỉ một lệnh thắng.

Phụ huynh là người hướng dẫn trong sản phẩm, chưa phải giáo viên/chuyên gia đã được xác minh. Gemini có thể góp ý theo rubric sau nộp nhưng không ghi điểm hay tự duyệt. `activity_evidence` chỉ ghi nhận tham gia/phản tư, không tạo điểm hoặc mastery học thuật.

### API mới

Các đường dẫn dưới đây nằm sau `/api/v1`, dùng phiên đăng nhập hiện có:

| Endpoint | Quyền | Payload/contract |
|---|---|---|
| `POST /learning-attempts/{id}/heartbeat` | Học sinh sở hữu | `event_id`, `client_id`, `elapsed_seconds` nguyên 0–35, `active` |
| `GET /learning-attempts/{id}/review` | Phụ huynh liên kết | Chỉ sau graded; trả rubric/câu trả lời, version/hash, review revision và lịch sử |
| `POST /learning-attempts/{id}/review` | Phụ huynh liên kết | `event_id`, `version_id`, `revision`, `decision`, `criteria`, `note` |

`criteria` gồm `{question_id, key, score}`. Điểm phải hữu hạn và trong `0..max_score` của tiêu chí; decision là `completed` hoặc `revision_requested`. Không nhận actor/reviewer từ frontend. Học sinh/người không liên kết bị từ chối; version/revision/state lỗi trả conflict và không ghi dở dang.

## 3. Mastery, prerequisite và lịch ôn

- Scoring xác định giữ đáp án/tolerance/normalization phía Worker. Chỉ exit ticket tính kết quả; dùng hint giảm trọng số evidence, không đổi điểm hiển thị.
- Tín hiệu ban đầu: `0.85 × evidence_score + 0.10 × completion + 0.05 × calibrated_confidence`; `completion=100` khi đủ phần bắt buộc. Confidence được hiệu chỉnh theo khoảng cách giữa tự tin và điểm đo được.
- Bài đầu tạo provisional. Bài khác ngày kết hợp lịch sử theo evidence-v2; ôn đến hạn sau ít nhất 24 giờ có điểm bài và từng objective ≥70 mới có thể tạo confirmed từ nguồn xác định. Luyện cùng ngày không nâng mastery/dời ngày ôn chỉ để tích điểm.
- Đánh giá `parent-rubric-v1` tạo evidence **provisional**; không tự tạo confirmed. Review muộn dùng ngày nộp để chống cộng mastery lặp cùng ngày và không làm ngày học cuối đi lùi.
- Khoảng ôn theo tín hiệu: `<50 → 1`, `<70 → 2`, `<85 → 4`, `<95 → 7`, còn lại `14` ngày; ôn trễ đủ điều kiện confirmed có thể `30` ngày. Đây là ước lượng lập kế hoạch.
- Mở prerequisite cần unit và đầy đủ objective đạt ≥70, trạng thái provisional/confirmed, nguồn xác định hoặc parent rubric hợp lệ. Pending, thiếu objective, tham gia hoạt động hoặc tự khai không mở khóa.
- Pack v2 có 32 quan hệ trong các bài thực sự phụ thuộc nhau. Validator/SQL guard kiểm tra code tồn tại, lớp/môn/nhánh, self dependency và cycle. Các môn khác không bị ép thành chuỗi.

## 4. Thời gian tương tác ước lượng

- Heartbeat mỗi 30 giây khi attempt đang học, tab sở hữu khóa, online, trang visible và có focus. Cho phép 90 giây đọc sau tương tác gần nhất; pointer, phím hoặc cuộn làm mới khoảng đọc.
- Sau idle, tab nền/mất focus, offline, conflict, graded/abandoned hoặc rời trang, dừng ghi thời gian. Resume bắt đầu khoảng mới; không bù thời gian offline/tab nền. Phần cuối khi đóng tab có thể chưa gửi được.
- Server chỉ cộng khi cùng client đang giữ lease: `min(thời gian server đã trôi, elapsed_seconds, 35)`. Khoảng cách quá 45 giây không được bù; lease chặn thiết bị khác cộng cùng khoảng. CAS timing và idempotency độc lập với revision đáp án.
- `client_id` ổn định trong sessionStorage của tab qua refresh. Một attempt tối đa 86.400 giây; retry event không cộng lại.
- Đây không phải chứng minh tập trung hay chống gian lận tuyệt đối. Metric có thể ghi thiếu khi mạng chậm hoặc đóng trang; không suy ra khả năng học từ thời lượng.

### Task và lượt luyện thêm

| Dữ liệu | Ý nghĩa |
|---|---|
| `study_tasks.actual_minutes` và completion history | Phút completion gốc: `floor(active_seconds / 60)` tại lần nộp đầu; có thể bằng 0 |
| `learning_attempts.active_seconds` | Giây ước lượng của riêng lượt học/luyện đó |
| Dashboard, biểu đồ tuần, báo cáo task | Thời gian phiên hoàn thành gốc; luyện lại không ghi đè hoặc làm giảm |
| Bằng chứng học tập/analytics | Thời gian theo từng attempt, gồm luyện thêm, có nhãn riêng |

Không tự suy đoán/sửa thời lượng của bản ghi cũ đã thiếu căn cứ. Migration giữ nguyên thời gian gốc và câu trả lời; chỉ tách điểm tự chấm khỏi điểm toàn bài của attempt đang needs_review. JSON objective cũ được giữ trong D1; lớp đọc trả score null/automatic_score riêng khi rubric pending hoặc đề nghị luyện lại. Autosave không vô hiệu hóa ô trả lời làm mất focus; navigation vẫn khóa trong lúc mutation chưa xong.

## 5. Preview và phân bổ lịch

`prepare_week` là phần dùng chung giữa preview/generate; preview chỉ đọc, không gọi Gemini hoặc lưu plan. Learning unit được xếp **nguyên thời lượng thật** vào free window, nghỉ tính từ thời điểm kết thúc bài đó. Ví dụ 18:00–19:30, nghỉ 10p, ba môn/bài 20p: xếp 18:00–18:20, 18:30–18:50, 19:00–19:20.

Giữ giới hạn ngủ/trường/học thêm/blocked, thời điểm hiện tại, task cố định, phút/phiên/ngày, nghỉ/liên tục, bài mới/môn/ngày, ngân sách và prerequisite. Greedy vẫn là heuristic có ràng buộc, không cam kết tối ưu toàn cục.

| Field preview | Ý nghĩa |
|---|---|
| `theoretical_minutes` | Tổng free window thuần thời gian sau loại lịch bận/ngủ |
| `feasible_minutes`, `total_minutes`, `total_slots` | Phần bài có thể phân bổ thực tế theo catalog/giới hạn/mục tiêu hiện tại |
| `weekly_capacity_minutes` | Phút đã cố định + phần có thể phân bổ thêm |
| `weekly_shortfall_minutes` | Mục tiêu còn thiếu sau phân bổ |
| `input_revision` | Revision snapshot để giải thích thay đổi dữ liệu giữa preview và generate |

Cùng snapshot/catalog/thời điểm đánh giá cho cùng kết quả phân bổ. Input hoặc thời gian hiện tại thay đổi có thể đổi lịch; ghi plan vẫn kiểm tra optimistic revision và chồng giờ.

## 6. Nội dung, nguồn AI và analytics

- `packs/local-v2.json`: 456 unit, 304 academic version 2, 152 activity giữ version/hash cũ, 2.752 câu gốc. Cả 304 academic unit có biến thể exit; 741 template exit, 2.955 biến thể toàn pack.
- Biến thể hữu hạn được biên soạn trước từ nội dung/đáp án gốc. Chọn ưu tiên biến thể chưa dùng; hết ngân hàng thì quay vòng từ biến thể dùng lâu nhất. Resume giữ instance đã pin; không gọi Gemini tạo đáp án lúc kiểm tra.
- `reviews-v2.json` gắn hash/version mới, ghi đúng standing owner approval; không chép receipt cũ vào hash mới hay mô tả thành review chuyên môn. Local release được owner cho phép, nội dung vẫn chưa được chuyên gia độc lập thẩm định.
- Dashboard dùng **Gợi ý hệ thống**. Planner/Tutor chỉ ghi Gemini với metadata/source thật; fallback không có nhãn model giả. Configured khác với live success.
- Báo cáo có start/submit, chủ động abandon, còn mở, review, hint, tương tác và lỗi nội dung theo phạm vi học sinh/quyền thật. Thống kê Tutor ghi riêng toàn lịch sử: success/fallback/request/độ trễ được lưu. Lượt còn mở không tự gọi là bỏ học; không có tỷ lệ hoặc SLA giả.

Xem kết quả kiểm chứng tại [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md), thao tác thử tại [FULL_FLOW_TEST_GUIDE.md](FULL_FLOW_TEST_GUIDE.md).
