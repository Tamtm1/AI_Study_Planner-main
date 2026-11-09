# Dữ liệu Cloudflare D1

## Schema đang sử dụng

| Nhóm | Bảng chính | Ghi chú |
|---|---|---|
| Danh tính | `users`, `parents`, `students`, `parent_student_links`, `refresh_sessions` | Phụ huynh sở hữu hồ sơ con; học sinh có thể được cấp login. Refresh token chỉ lưu hash. |
| Curriculum | `subjects`, `student_subjects`, `curriculum_topics`, `curriculum_variants` | Topic chung hoặc theo nhánh; lựa chọn nhánh theo môn/lớp; nguồn và trang/mục đối chiếu. |
| Đầu vào | `goals`, `school_schedules`, `extra_classes`, `available_times`, `blocked_times`, `student_settings` | Lịch tuần theo weekday và giờ địa phương; student có timezone riêng. |
| Kế hoạch | `study_plans`, `study_tasks` | Task có thời điểm ISO 8601 kèm offset, subject/topic, reason code, phương pháp và trạng thái AI. |
| Tiến độ | `task_histories`, `student_topic_progress` | Event idempotency, phản hồi học sinh, mastery và ngày ôn tiếp theo. |
| Hạn mức | `auth_attempt_buckets`, `gemini_parent_daily_quota` | Đếm đăng ký/đăng nhập theo khóa HMAC, và lượt thử Gemini theo phụ huynh/ngày UTC. |
| Bài học | `learning_units`, `learning_unit_versions`, `content_reviews`, `question_items`, `question_answer_keys`, `question_templates` | Version/hash, private answers; published/attempted version bất biến. |
| Bài làm | `learning_attempts`, `attempt_item_instances`, `learning_responses`, `learning_activity_events` | Đề cố định, revision, idempotency, checkpoint/submit. |
| Bằng chứng | `mastery_events`, `student_unit_progress`, `student_objective_progress`, `student_misconceptions` | Evidence append-only, provisional/confirmed, lỗi kiến thức và lịch ôn. |
| Gemini học tập | `ai_artifacts`, `tutor_threads`, `tutor_messages`, `learning_ai_quota` | Quota/cache/audit, AI không ghi điểm/mastery. |

Schema ban đầu còn các bảng `chapters`, `lessons`, `topics`, `knowledge_points` và `timetable_slots` của nhánh legacy. Planner D1 hiện dùng `curriculum_topics`, không dùng các bảng legacy để quyết định lịch.

## Migrations

`backend/migrations/0001` là baseline; `0002`–`0004` bổ sung task/auth/planner inputs; `0005`–`0006` seed danh mục môn; `0007` và `0012`–`0021` seed Topic; `0008`–`0011` bổ sung quan hệ task/progress, idempotency và enrichment; `0022` lưu tóm tắt mục tiêu giờ/tuần khi tạo hoặc tái sinh plan; `0023` tạo bảng hạn mức theo học sinh ban đầu; `0024` chuyển hạn mức đang dùng sang tài khoản phụ huynh/ngày UTC, dùng chung cho các con. Bảng từ `0023` được giữ để tránh xóa dữ liệu local khi cập nhật. Thứ tự được Wrangler quản lý. Các seed có `source_url`, `curriculum_version`, `review_status`; `estimated_minutes` và `order_index` phục vụ planner, không phải số tiết hay thứ tự giảng dạy chính thức. `scripts/generate_subject_curriculum_migrations.py` là dữ liệu nguồn của migrations `0016`–`0021`. Xem [planner-algorithm.md](planner-algorithm.md) để biết mức bao phủ.

`0025` thêm nhánh chương trình, nguồn/trang/ngày đối chiếu và guard đổi nhánh/lớp; `0026` seed Tin học/Công nghệ; `0027` thêm hạn mức auth và guard ghi task đúng lựa chọn; `0028` sửa/đối chiếu nguồn và thêm Topic; `0029` seed môn thể thao theo trường. `scripts/build_curriculum_audit_migrations.py` tạo lại `0028`/`0029` và biên bản nguồn; không sửa lại migration đã được phát hành để thay dữ liệu, hãy thêm migration mới.

Chỉ chạy migration remote sau khi kiểm tra `database_name`, `database_id`, danh sách migration đã áp dụng và sao lưu remote. Hướng dẫn trong [CONFIG_AND_DEPLOYMENT_GUIDE.md](CONFIG_AND_DEPLOYMENT_GUIDE.md). Hiện có migration `0001`–`0035`; cài mới, nâng cấp và restore D1 local qua smoke lưu trữ gần nhất. Remote chưa được áp dụng theo repo này.

449 Topic/67 nhánh phủ 11/14 mã môn/hoạt động lớp 6–9. `review_status='verified'` là cờ cho planner; biên bản nguồn ghi đối chiếu của Codex, không thay nghiệm thu giáo viên. `FOREIGN_LANGUAGE_1` là Tiếng Anh; `LOCAL_EDUCATION` chờ tỉnh/thành; `ETHNIC_LANGUAGE`/`FOREIGN_LANGUAGE_2` giữ mã cũ nhưng bị chặn. Xem [kiểm kê nội dung](CURRICULUM_COVERAGE.md).

Lưu trữ plan chuyển `pending` thành `rescheduled`, giữ `completed` và tiến độ; `in_progress` chặn lưu trữ. Đổi nhánh/lớp không xóa lịch sử tiến độ. Task hoàn thành của plan lưu trữ vẫn tiêu thụ ngân sách ngày/tuần khi xếp kế hoạch mới. Snapshot/progress hiện tại chỉ dùng lớp và nhánh đang chọn.

`scripts/verify_d1_restore.py` đã export/restore trên D1 local riêng và so schema cùng hash nội dung 29 bảng. `scripts/prepare_d1_restore.py` tạo file import mới: tạo toàn bộ bảng, nạp dữ liệu lịch sử, rồi cài index/trigger; giữ bản export gốc. Cần restore vào database trống, kiểm tra FK và so dữ liệu; xem [runbook](OPERATIONS_RUNBOOK.md).

## Quy ước

`0031`–`0035` bổ sung kho bài học, attempts, evidence-v2, AI audit/quota và mật độ planner. Task cũ nhận `legacy_self_report`; task mới pin unit/version/hash. Trigger ngăn đổi pin/Topic sau attempt và sửa published/attempted content/keys. `assessment_started_at` giữ khóa Tutor sau checkpoint exit hoặc response exit; đổi bước không mở khóa.

`scripts/verify_learning_storage.py` kiểm tra 35 migration fresh, import lặp, restore hash 48 bảng và upgrade bản sao local cũ; không chỉnh database gốc. HTTP Wrangler/E2E được ghi riêng trong [nghiệm thu Learning](LEARNING_ACCEPTANCE.md).

Migration `0030` thêm `students.planner_revision`, token của lệnh task, `users.auth_version`/refresh version và bảng `password_reset_tokens`. Trigger tăng revision khi thay đổi hồ sơ/lịch/môn/mục tiêu/settings/progress/task; save/regenerate/reschedule so revision trong batch. Trigger cuối cùng chặn task còn hiệu lực chồng giờ, kể cả completed của plan archived. Overdue cập nhật `pending → missed`, ghi history một lần; task `in_progress` không bị tự kết thúc.

Thay hash mật khẩu đồng thời tăng `auth_version`, thu hồi refresh và mọi liên kết reset. API xác minh version mỗi request nên access token cũ cũng hết hiệu lực ngay. Reset token chỉ lưu SHA256, có TTL, chỉ một lần dùng; email local được lưu riêng trong thư mục gitignore với quyền 0600.

UUID là `TEXT`; ngày giờ dùng ISO 8601 `TEXT`; `weekday` là 0–6; tiền điều kiện và quyền truy cập nằm ở Worker command. Foreign key, unique index, CHECK và trigger bảo vệ dữ liệu ở tầng D1. Các phép ghi nhiều bảng dùng `batch()` và `idempotency_key` hoặc generation key khi lệnh có thể được gửi lại.
