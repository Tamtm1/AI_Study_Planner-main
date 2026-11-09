# API ứng dụng (`/api/v1`)

Hợp đồng chi tiết và schema request/response được FastAPI công bố tại `/docs` và `/openapi.json`. Đa số endpoint trả `{ data, message }`. Request có `Authorization: Bearer <access_token>` ngoại trừ register/login/refresh/forgot-password/reset-password. Refresh/logout dùng cookie HttpOnly và Origin được phép.

| Tài nguyên | Endpoint | Quyền |
|---|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`; `GET /auth/me` | Public cho login/register; refresh/logout dùng cookie; `/me` cần JWT. |
| Mật khẩu | `POST /auth/forgot-password`, `/auth/reset-password`, `/auth/change-password` | Forgot/reset public có token một lần; change cần JWT/mật khẩu hiện tại. |
| Hồ sơ | `GET/PUT /users/me` | Chủ tài khoản. Student đổi tên sẽ đồng bộ tên hồ sơ học sinh. |
| Học sinh | `GET/POST /students`, `GET/PATCH/DELETE /students/{id}`, `POST /students/{id}/account`, `GET /students/{id}/account`, `POST /students/{id}/account/reset-password`, `GET /students/me` | Parent quản lý con; student đọc hồ sơ của mình. |
| Curriculum | `GET /subjects?grade=`, `/curriculum/grades`, `/curriculum/grades/{grade}/subjects`, `/curriculum/grades/{grade}/subjects/{subject_id}/topics`, `/variants` | JWT. Topic nhận thêm `curriculum_variant_id` tùy chọn. |
| Đầu vào | `GET/POST/PUT/DELETE /students/{id}/subjects`, `/goals`, `/school-schedule`, `/extra-classes`, `/availability`, `/blocked-times`; `GET/PUT /students/{id}/settings` | Parent ghi; parent/student có link đọc. |
| Trạng thái mục tiêu | `PATCH /students/{id}/goals/{goal_id}/status` | Parent liên kết; nhận `active`, `completed` hoặc `cancelled`. |
| Kế hoạch | `GET /students/{id}/plans/preview?week_start=`, `/plans/current?week_start=`, `/plans?limit=&offset=`, `GET /study-plans/{plan_id}`, `POST /students/{id}/plans/generate`, `/plans/regenerate` | Parent tạo/tái tạo; parent/student có link đọc. `week_start` là Thứ Hai. |
| Lưu trữ kế hoạch | `POST /study-plans/{plan_id}/archive` | Parent sở hữu; student bị chặn. Retry an toàn. |
| Task | `GET /students/{id}/tasks/today`, `/tasks?from=&to=`, `POST /study-tasks/{id}/start`, `/complete`, `/skip` | Student ghi feedback; parent/student có link đọc. |
| Dời phiên | `POST /study-tasks/{id}/reschedule` | Chỉ parent liên kết, phiên pending/missed trong tuần gốc. |
| Tiến độ | `GET /students/{id}/progress`, `/progress/topics`, `/progress/subjects`, `/dashboard`; `GET /parents/dashboard` | Theo quyền sở hữu/liên kết. |

`POST /plans/regenerate` nhận UUID `generation_key`; gửi lại cùng key trả plan hiện tại và không tạo task lặp. Task action nhận UUID `event_id`. Preview/generate trả `SUBJECT_OUT_OF_SCOPE` nếu lựa chọn cũ chứa Ngoại ngữ 2/Tiếng dân tộc (kể cả khi mã đó có Topic), `CURRICULUM_INCOMPLETE` khi môn được chọn chưa có Topic, `PLANNER_INPUT_INCOMPLETE` khi thiếu availability/subject, `GOAL_HOURS_CONFLICT` khi mục tiêu môn vượt mục tiêu chung; generate còn có thể trả `NO_VALID_SLOTS` hoặc `WEEKLY_TARGET_REACHED`. Preview có `weekly_target_minutes`, `weekly_capacity_minutes`, `weekly_shortfall_minutes` và `subject_goals`; plan mới có `goal_summary` được lưu vào D1. Các lệnh Worker ở `/internal/*` là API riêng, yêu cầu gateway secret và không dành cho browser.

`POST /students/{id}/subjects` trả `422 subject_has_no_topics` nếu môn/lớp chưa có Topic dùng được, hoặc `422 subject_out_of_scope` với Ngoại ngữ 2/Tiếng dân tộc thiểu số. Catalog vẫn trả đủ mã để giữ tương thích dữ liệu cũ; giao diện không cho chọn mới hai môn ngoài phạm vi và khóa Giáo dục địa phương khi chưa có Topic. Với lựa chọn cũ thiếu Topic, generate vẫn trả `CURRICULUM_INCOMPLETE`. Ngoại ngữ 1 chỉ dùng Tiếng Anh trong bản này. Trường `review_status='verified'` hiện là cờ kỹ thuật để planner chọn Topic, chưa phải biên bản rà soát nội dung; xem [kiểm kê](CURRICULUM_COVERAGE.md).

Dashboard phụ huynh/học sinh trả `today_tasks` và tối đa 5 `upcoming_tasks` đang chờ hoặc đang học trong 14 ngày tới. `GET /students/{id}/dashboard` và `/progress` nhận `week_start=YYYY-MM-DD` tùy chọn; phải là Thứ Hai trong năm 2000–2100, ngày không hợp lệ trả `422`. Không truyền thì dùng tuần hiện tại theo múi giờ học sinh. Dashboard có `daily` đủ 7 ngày, kể cả ngày không có phiên, và `skipped_tasks` trong tổng tuần. Phản hồi gần đây lọc theo **tuần lên lịch** được chọn, tối đa 5 phiên, kể cả khi học sớm phiên của tuần sau. Tiến độ môn/Topic đến hạn, lịch hôm nay và sắp tới vẫn là số liệu hiện tại, không phải ảnh chụp lịch sử.

Tổng phiên và phút kế hoạch trong **báo cáo** tính `pending`, `in_progress`, `completed`, `skipped`, `missed`; bỏ qua không làm tăng tỷ lệ hoàn thành. Kế hoạch đã lưu trữ vẫn giữ kết quả `completed`/`skipped`/`missed` trong báo cáo, loại phiên chờ đã dừng thành `rescheduled`. Đây là thống kê kết quả; sức chứa/ngân sách planner chỉ tính các phiên cần giữ theo quy tắc phân lịch. `plan.total_minutes` tiếp tục là tổng phiên còn hiệu lực, còn `goal_summary` là snapshot lúc tạo.

Worker dùng lệnh riêng `/internal/ai/quota/reserve` trước một lần thử Gemini khi tạo/tái tạo plan; lệnh kiểm tra phụ huynh sở hữu học sinh và áp dụng hạn mức 10 lần/tài khoản phụ huynh/ngày UTC, chia sẻ giữa các học sinh. Hết hạn mức không làm hỏng kế hoạch, task dùng gợi ý hệ thống.

FastAPI trả `X-Request-ID` cho mỗi HTTP response để đối chiếu lỗi. Route generate/regenerate, complete và refresh ghi request ID, tên route, HTTP status và thời gian xử lý. HTTP client D1 ghi mã lệnh, status và thời gian; lỗi mạng/5xx ở mức warning. Log này không chứa tên, email, token hoặc nội dung học tập.

Các route SQLite legacy không đại diện cho MVP D1. Trạng thái triển khai thực tế được theo dõi trong [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).

## Cấp và đặt lại mật khẩu học sinh

Phụ huynh liên kết cấp tài khoản bằng `POST /students/{id}/account`. `GET /students/{id}/account` chỉ trả email; `POST /students/{id}/account/reset-password` nhận `{ password }`, cập nhật hash và thu hồi toàn bộ refresh session của tài khoản con trong D1 batch. Phụ huynh khác nhận `404`; student bị từ chối `403`. Password 8 ký tự trở lên, tối đa 72 byte UTF-8. Reset không đổi email hoặc kết quả học; access token đã cấp bị vô hiệu hóa ngay nhờ `auth_version`.

## Khôi phục và đổi mật khẩu

`POST /auth/forgot-password` nhận `{ email }`, trả 202 cùng thông báo cho mọi email hợp lệ. Chỉ active parent tạo reset token; token ngẫu nhiên chỉ lưu SHA256/TTL trong D1, link mới vô hiệu link cũ. Local ghi MIME `.eml` riêng trong `backend/.local/mail-outbox/`; staging/production yêu cầu SMTP STARTTLS và frontend HTTPS.

`POST /auth/reset-password` nhận `{ token, new_password }`; link hết hạn/đã dùng trả 400, sai schema trả 422. `POST /auth/change-password` cần JWT hiện tại, nhận `{ current_password, new_password }`; mật khẩu hiện tại sai trả 400, mật khẩu mới trùng trả 422. Đổi/reset thành công xóa cookie refresh và thu hồi mọi phiên bằng `auth_version`, kể cả access JWT cũ. Giới hạn mỗi loại forgot/reset/change mặc định 10 lần/peer/15 phút (`RECOVERY_REQUEST_LIMIT`), không dùng email trong bucket recovery.

## Dời và học bù phiên

`POST /study-tasks/{id}/reschedule` chỉ parent liên kết, nhận `{ event_id: UUID, scheduled_start: ISO8601 có timezone }` tới phút. Giữ thời lượng và tuần gốc; kiểm tra giờ tương lai/rảnh, trường/học thêm/ngủ/nghỉ, các phiên khác, giới hạn ngày/liên tục và revision trước ghi. Sai giờ trả 422; trạng thái/snapshot thay đổi trả 409; parent khác 404, student 403. History `rescheduled` ghi một lần theo event.

Phiên `pending` quá giờ kết thúc tự thành `missed` tại các endpoint đọc/mutation đã xác thực, kèm history bỏ lỡ một lần. Student có thể start/complete/skip phiên missed; start hiển thị Học bù. `in_progress` không tự kết thúc. Bỏ lỡ/dời/skip không cập nhật mastery; chỉ completed mới cập nhật một lần. Mọi task action từ chối tái sử dụng event ID cho task hoặc hành động khác.

Create/regenerate/reschedule dùng revision snapshot; khi đầu vào đã đổi trả `409 planner_inputs_changed` (create có thể `planner_inputs_changed_or_active_plan_exists`). Client tải lại và tạo một yêu cầu mới; không dùng snapshot cũ để ghi chồng lịch.

## Vòng đời mục tiêu

`PATCH /students/{id}/goals/{goal_id}/status` nhận `{ "status": "completed" }`, `cancelled` để dừng hoặc `active` để mở lại. Chỉ mục tiêu `active` được snapshot vào lần tạo/tái tạo kế hoạch tiếp theo. Đổi trạng thái không xóa mục tiêu, phiên học hay tiến độ và không tự sửa kế hoạch đã tạo. Khi không còn mục tiêu active, planner dùng mặc định ít nhất 5 giờ/tuần. Mở lại mục tiêu theo môn yêu cầu môn đó còn được chọn. Student nhận `403`, phụ huynh khác `404`, trạng thái ngoài enum `422`.

## Nhánh chương trình và lịch sử

`GET /curriculum/grades/{grade}/subjects/{subject_id}/variants` trả lựa chọn của trường cùng số Topic và nguồn. Subject selection nhận `curriculum_variant_id` nullable. Topic GET để trống nhánh trả phần chung; có ID trả chung + đúng nhánh. Nhánh sai môn/lớp trả `422 curriculum_variant_mismatch`. Thay nhánh có phiên chưa xong trả `409 variant_has_active_tasks`; xóa môn còn phiên trả `409 subject_has_active_tasks`. Đổi lớp còn phiên trả `409 grade_has_active_tasks`; phải dọn các lựa chọn/mục tiêu cũ trước khi đổi.

Archive plan trả `409 plan_has_in_progress_tasks` nếu học sinh còn phiên đang học; khi thành công dừng phiên `pending` thành `rescheduled`, giữ kết quả/tiến độ `completed`. Các endpoint list/get vẫn đọc lịch sử; không có plan active thì current trả `null`. Phiên đã hoàn thành vẫn tính ngân sách khi tạo plan khác cùng tuần.

## Hạn mức auth và readiness

D1 kiểm đếm nguyên tử trong cửa sổ 15 phút: mặc định 30 login theo peer + email, 20 register theo peer. Khóa là HMAC, không lưu IP/email thô trong bucket; hết lượt trả `429 AUTH_RATE_LIMITED` và `Retry-After` giây. `LOGIN_REQUEST_LIMIT`/`REGISTER_REQUEST_LIMIT` nằm ở Worker. Cần xác minh peer do reverse proxy cung cấp khi dựng staging; không tin header forwarded tùy ý.

Validation error không trả lại `input`/`ctx` của Pydantic. Mật khẩu bcrypt vượt 72 byte UTF-8 bị từ chối, không cắt chuỗi âm thầm. Staging/production yêu cầu D1, HTTPS, CORS origin cụ thể và secrets tối thiểu 32 ký tự.

`GET /health` FastAPI là liveness; `GET /ready` yêu cầu Worker/D1 có migration `0035` và các cột hiện hành, trả `503 DATA_UNAVAILABLE` nếu chưa sẵn sàng. Health Worker cần gateway secret và trả `schema_version=0035` khi đạt.

## Learning Engine

Các route dưới đây dùng JWT. Actor lấy từ JWT; không nhận `actor_id` do browser gửi. `LEARNING_ENGINE_ENABLED=false` trả `503 LEARNING_ENGINE_DISABLED` trên route học; planner chuyển về luồng legacy.

| Method/route | Contract/quyền |
|---|---|
| `GET /learning/status` | Đăng nhập; enabled, preview, SDK/key_present/model, Tutor/Authoring state và bằng chứng live của process hiện tại. Không trả API key. `ready` chỉ là cấu hình; `live_verified` cần API thật thành công. |
| `GET /learning/catalog?student_id=UUID` | Học sinh hoặc phụ huynh liên kết; unit theo lớp/môn/nhánh, version, prerequisite và objective progress. Không trả đáp án. |
| `GET /study-tasks/{id}/learning-session` | Liên kết hợp lệ; nội dung tĩnh, câu hỏi công khai và attempt. Draft chỉ mở với preview development/test. |
| `POST /study-tasks/{id}/attempts` | Chỉ học sinh; `{event_id: UUID, retry?: boolean}`. Resume attempt còn mở; retry giữ lịch sử/version. |
| `GET /learning-attempts/{id}` | Học sinh; resume session và biến thể câu hỏi đã cố định. |
| `PUT /learning-attempts/{id}/checkpoint` | `{event_id, revision?, step, completed_blocks, drafts}`; overview/warmup/lesson/practice/exit/reflection/result. |
| `POST /learning-attempts/{id}/responses` | `{event_id, revision?, question_id, response}`; lưu bài làm, không trả đáp án/rubric trước submit. |
| `POST /learning-attempts/{id}/questions/{question_id}/hint` | `{event_id}`; hint tĩnh theo cấp cho luyện tập. Exit ticket và attempt đã vào kiểm tra bị khóa. |
| `POST /learning-attempts/{id}/submit` | `{event_id, confidence_rating?:1..5, difficulty_rating?:1..5}`; kiểm tra required, chấm và ghi evidence/task/progress nguyên tử. |
| `POST /learning-attempts/{id}/abandon` | `{event_id}`; chỉ học sinh, kết thúc attempt chưa nộp mà không tăng mastery. Hủy lần học lại giữ kết quả task đã chấm. |
| `GET /learning-attempts/{id}/result` | Học sinh hoặc phụ huynh liên kết; điểm/feedback/objective/mastery/ngày ôn. Không trả Tutor chat cho phụ huynh. |
| `POST /learning-attempts/{id}/tutor` | Chỉ học sinh; `{event_id, action: explain|example|hint|feedback, message?, question_id?}`. `source=gemini|fallback`, lý do và lượt còn lại. AI rubric chỉ advisory. |
| `GET /students/{id}/learning-report?from=YYYY-MM-DD&to=YYYY-MM-DD` | Liên kết hợp lệ, tối đa 63 ngày; participation/submission/assessment, provisional/confirmed, hints và mục tiêu yếu. Ngày theo timezone học sinh. |

`409 attempt_revision_conflict` yêu cầu tải lại session. Event dùng lại với nội dung khác trả `409 event_id_conflict`. Required chưa đủ trả `422 required_responses_missing|required_blocks_missing`; `/complete` của task mới bị chặn `409`. Submit lặp không cộng evidence hai lần. Câu trả lời ngắn chỉ có AI rubric không tạo điểm kiến thức xác định. Tối đa 5 attempt/task/ngày địa phương, gồm abandoned/graded; resume attempt còn mở không tiêu thêm lượt. Bỏ qua phiên đang học abandon attempt trong cùng transaction, không tăng mastery.

Planner pin `learning_unit_id`, `learning_unit_version_id`, `content_snapshot_hash`, `completion_policy=assessment_required|activity_evidence`. Thiếu bài hợp lệ trả `422 LEARNING_CONTENT_UNAVAILABLE`; thiếu sức chứa có `goal_summary.shortfall_reason=INSUFFICIENT_STUDY_CAPACITY|LEARNING_CONTENT_UNAVAILABLE`. Settings thêm `max_daily_sessions` (1–8, mặc định 3), `max_new_units_per_subject_per_day` (1–3, mặc định 1); nghỉ ít nhất 10 phút cho phiên tương tác.

CLI nội dung gọi Worker commands `content-publish`/`content-retire` bằng gateway secret riêng. Browser không được publish, retire hay gửi SQL. Quy trình review theo hash trong [hướng dẫn nội dung](learning-content/README.md).
