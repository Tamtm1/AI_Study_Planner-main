# Kế hoạch xây dựng AI Study Planner — dùng D1, nghiệp vụ theo master prompt

Cập nhật 17/10/2026. **Quyết định sản phẩm:** lấy yêu cầu nghiệp vụ và Study Planner Engine trong master prompt làm chuẩn; dùng **Cloudflare D1** thay PostgreSQL theo lựa chọn của dự án. **Quyết định tái sử dụng:** giữ monorepo `frontend/`, `backend/`, bố cục UI và các thành phần còn phù hợp; có thể thiết kế lại model, repository, service và API backend để tạo một hệ thống hoạt động thật. Các mục 1–14 ghi lại thiết kế và tiến độ đã thực hiện; [mục 15](#15-kế-hoạch-hoàn-thành-sau-mvp-local) ghi kế hoạch sau MVP; [mục 17](#17-kế-hoạch-learning-engine-sau-mvp--05102026) ghi Learning Engine. Trạng thái sau audit A1–A12 và kết quả mới nhất ở [COMPLETION_CHECKLIST.md](COMPLETION_CHECKLIST.md) và [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md).

## Phạm vi hiện tại — hoàn thiện local

Theo yêu cầu ngày 04/10/2026, **hoàn thiện phạm vi local và giao diện; server triển khai sau**. M1–M4 là nền MVP đã nghiệm thu; M5–M6 giữ riêng cho triển khai sau. Sau audit 14/10, đã bổ sung review tự luận, heartbeat, planner v7, preview dùng chung bộ phân bổ, prerequisite và ngân hàng biến thể v2. Các bảng kết quả 04–10/10 bên dưới là lịch sử; kết quả hiện hành ở [LOCAL_ACCEPTANCE.md](LOCAL_ACCEPTANCE.md) và [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md). Pack v2 có 456 unit/449 Topic, receipt đúng hash/version theo standing owner approval; đây không phải thẩm định chuyên môn độc lập. Docker Compose thật và restore D1 đã có bằng chứng chạy; screen-reader thủ công và hosted CI chưa được xác minh. Hướng dẫn một terminal: [LOCAL_GUIDE.md](LOCAL_GUIDE.md).

## 1. Hiện trạng lúc bắt đầu và phạm vi giữ lại

Bảng dưới ghi nhận điểm xuất phát trước triển khai; trạng thái hiện tại xem mục 15.


| Thành phần | Giữ / sử dụng lại | Cần thay hoặc bổ sung |
|---|---|---|
| Frontend | React/Vite/TypeScript, Ant Design, Router, TanStack Query, Zustand, calendar/charts và phần lớn layout/component | Login/Register và nhiều màn hình hiện dùng `mockStore`; chuyển sang API thật. Thêm quản lý học sinh, môn học, availability/settings, curriculum/progress. |
| Backend | FastAPI, Pydantic, JWT/hash mật khẩu, cấu trúc `api/core/models/repositories/services`, một số schema, test framework | Thiết kế lại data access cho D1 và planner pipeline. Route generate/task update hiện là placeholder. Không để route chứa thuật toán. |
| Curriculum | Cấu trúc Subject → Chapter → Lesson → Topic → KnowledgePoint có thể giúp hiển thị nội dung | Bổ sung mục tiêu học tập, thời lượng, thứ tự, grade/version cho topic; planner dùng **Topic** làm đơn vị phân bổ. Không bắt buộc giữ từng bảng nếu migration chứng minh có cách đơn giản hơn. |
| AI / scheduler | Gemini client, SM-2 và OR-Tools hiện có là mã tham khảo | Chọn greedy deterministic làm MVP theo prompt. Gemini chỉ tăng cường task đã khóa giờ/topic; OR-Tools là tối ưu hóa sau MVP. Spaced repetition lưu theo student–topic. |
| Hạ tầng | Cloudflare Pages frontend, D1 schema/Wrangler, Render FastAPI và CI đang có | Baseline dùng SQLite file cục bộ và Wrangler chưa đồng nhất. Hiện code đã có adapter D1 local, hai Wrangler configs cùng tên/ID, Render config đặt D1 nhưng remote vẫn cần đối chiếu và backup trước deployment. |

Token Cloudflare từng nằm trong file tracked đã được thay placeholder ở working tree; việc **thu hồi token cũ** và xử lý lịch sử Git nếu đã chia sẻ là đầu việc bảo mật riêng. Không đưa token mới vào `.env.example`, tài liệu hay frontend.

## 2. Kiến trúc cuối cùng cho MVP

```mermaid
flowchart LR
  UI[React trên Cloudflare Pages] --> API[FastAPI trên Render]
  API --> Planner[Planner Python thuần]
  Planner --> Gemini[Gemini qua backend]
  API --> Repo[Repository theo domain]
  Repo --> Gateway[D1 Worker adapter]
  Gateway --> D1[(Cloudflare D1)]
```

Giữ FastAPI trên Render để tái sử dụng code Python và có đủ thời gian xử lý planner. Thêm một **Worker adapter nội bộ** dùng D1 binding cho các query/command đã định nghĩa; FastAPI gọi adapter bằng secret chỉ ở server. Browser không truy cập D1 hoặc adapter. Không dùng API quản trị D1 làm đường dữ liệu ứng dụng; Cloudflare khuyến nghị Worker proxy khi cần truy cập D1 từ ứng dụng ngoài Workers. [D1 Worker API](https://developers.cloudflare.com/d1/worker-api/), [proxy D1 từ ngoài Worker](https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/).

`D1` là **nguồn dữ liệu duy nhất** khi chạy integration/staging/production. SQLite file chỉ có thể là test adapter cục bộ cho thuật toán hoặc giai đoạn chuyển tiếp có giới hạn; không giữ hai luồng nghiệp vụ độc lập. `backend/models` hiện tại là điểm xuất phát để xác định migration, không phải ràng buộc buộc phải giữ nguyên. D1 SQL migrations là schema production chính. Thiết kế adapter theo domain command/query, không mở endpoint nhận raw SQL. Các thao tác nhiều bảng như register, complete task, save plan dùng D1 `batch()`/transaction và điều kiện chống ghi lặp. [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/).

**Cổng kiểm chứng ở Sprint 0:** FastAPI → Worker → D1 local phải chạy được `register/login`, ghi/đọc goal và một transaction cập nhật task; đo độ trễ và lỗi. Nếu không đạt, dừng trước khi viết toàn bộ module D1 và đánh giá lại cách chạy backend. Không coi `sqlite+aiosqlite` hiện tại là bằng chứng D1 đã hoạt động. Không chuyển FastAPI sang Python Workers trong MVP vì stack SQLAlchemy async hiện tại không chạy trực tiếp ở đó và giới hạn CPU/package cần kiểm chứng riêng. [Giới hạn Python Workers](https://developers.cloudflare.com/hyperdrive/examples/python-workers/), [giới hạn CPU Workers](https://developers.cloudflare.com/workers/platform/limits/).

## 3. Cấu trúc backend đề xuất

```text
backend/app/
  api/v1/                  # route + Depends; không chứa logic planner/DB
  core/                    # config, JWT, quyền truy cập, lỗi, D1 client
  schemas/                 # Pydantic request/response + contract Gemini
  models/                  # domain entities/DTO; ORM cũ chuyển dần hoặc bỏ
  repositories/            # interface theo domain + D1 implementation
  services/
    auth_service.py
    student_service.py
    schedule_service.py
    progress_service.py
    task_service.py
    dashboard_service.py
    planner/
      config.py intervals.py constraints.py slots.py priority.py
      topics.py allocation.py validator.py planner_service.py
  ai/                      # Gemini adapter, prompt/schema, fallback
backend/migrations/d1/    # migration SQL có thứ tự
cloudflare/d1-adapter/     # Worker nội bộ + test, cùng monorepo
```

`PlannerService` tải snapshot từ repository → gọi thuật toán thuần → Gemini optional → validator → lưu plan. Thuật toán không phụ thuộc FastAPI, D1 hay Gemini. Repository interface giúp test bằng dữ liệu trong bộ nhớ. Worker adapter không ra quyết định lịch, ưu tiên hoặc quyền UI; quyền parent/student kiểm tra ở FastAPI và query D1 giới hạn theo student.

## 4. Thiết kế dữ liệu D1 và ERD

D1 dùng ngữ nghĩa SQLite: UUID dạng `TEXT`, boolean `INTEGER 0/1`, date/time dạng ISO `TEXT`, số điểm `INTEGER/REAL`; khai báo FK, CHECK, UNIQUE và index rõ ràng. Không dùng kiểu `postgresql.UUID` hay Alembic làm migration D1 production. Các tên bảng dưới đây là **schema đích**, được tạo bằng migration từ baseline 15 bảng hiện có sau khi kiểm kê dữ liệu remote.

```mermaid
erDiagram
  users ||--o| students : student_account
  users ||--o{ parent_students : parent
  students ||--o{ parent_students : child
  students ||--|| student_settings : settings
  students ||--o{ student_subjects : chooses
  subjects ||--o{ student_subjects : chosen
  subjects ||--o{ curriculum_topics : contains
  students ||--o{ school_schedules : has
  students ||--o{ extra_classes : has
  students ||--o{ available_times : allows
  students ||--o{ blocked_times : blocks
  students ||--o{ goals : has
  students ||--o{ study_plans : has
  study_plans ||--o{ study_tasks : contains
  curriculum_topics ||--o{ study_tasks : assigned
  students ||--o{ student_topic_progress : learns
  curriculum_topics ||--o{ student_topic_progress : tracked
  study_tasks ||--o{ task_events : history
```

| Bảng | Cột/ràng buộc cần có |
|---|---|
| `users` | `id`, email unique không phân biệt hoa thường bằng normalized email/index, password_hash, full_name, role parent/student, active, timestamps. |
| `students`, `parent_students` | Student `id`, name, grade CHECK 6–9, timezone, optional `user_id`; link `(parent_id, student_id)` unique và relationship. Parent có thể tạo hồ sơ con trước khi cấp tài khoản đăng nhập. |
| `subjects`, `student_subjects` | Subject code/name; student chọn môn, strength/weak/goal flags, target level, priority override; `(student_id,subject_id)` unique. |
| `curriculum_topics` | `id`, grade/subject, optional parent/chapter/lesson mapping, title, learning_objective, estimated_minutes > 0, semester/order, curriculum_version/source. Có thể migrate dữ liệu Subject→Chapter→Lesson→Topic hiện có sang view/shape này; không sao chép nội dung sách giáo khoa. |
| `goals` | student, subject/topic optional, target_date, priority, status, weekly target. Giữ dữ liệu Goal hiện có khi migrate. |
| `school_schedules`, `extra_classes`, `available_times`, `blocked_times` | student, weekday 0–6 hoặc enum thống nhất, start/end `HH:mm` CHECK start < end; subject ở school/extra; active/date range nếu lịch theo kỳ. `blocked_times` cho ăn/nghỉ cố định. |
| `student_settings` | student unique, sleep_start/end, max_daily_minutes, session_minutes, break_minutes, max_continuous_minutes, minimum_session_minutes. |
| `study_plans`, `study_tasks` | Plan student/type/start/end/status/generated_by/algorithm_version; Task plan/student/subject/topic, scheduled UTC start/end, planned/actual minutes, status, method, reason, difficulty/confidence, completed_at. Index `(student_id,scheduled_start)` và plan range. |
| `student_topic_progress` | `(student_id,topic_id)` unique, mastery 0–100, sessions, last_studied_at, next_review_at, last feedback; là nguồn cho spaced repetition/priority. |
| `task_events`, `refresh_sessions` | Event start/complete/skip có timestamp và idempotency key; refresh session lưu hash token/expiry/revoked_at. |

`task completion rate`, `actual/planned minutes`, `topic mastery`, `subject progress` và `review due` là các metric riêng. Subject progress tổng hợp từ topic mastery, không lấy tỷ lệ task hoàn thành thay thế. Với D1 cần index theo student/date/status và kiểm thử query khi dữ liệu lớn; một D1 database xử lý query lần lượt, có thể báo overloaded khi hàng đợi đầy. [D1 limits](https://developers.cloudflare.com/d1/platform/limits/).

## 5. API đích (`/api/v1`)

| Nhóm | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`; `GET /auth/me`. Có thể giữ alias `/users/me` để frontend cũ chuyển dần. |
| Student | `GET/POST /students`; `GET/PATCH/DELETE /students/{id}`; endpoint cấp/link tài khoản student. |
| Subjects/curriculum | `GET /subjects`; `GET/POST/PATCH /students/{id}/subjects`; `GET /curriculum/grades`, `/curriculum/grades/{grade}/subjects`, `/curriculum/grades/{grade}/subjects/{subject_id}/topics`. |
| Goals | CRUD `/students/{id}/goals`. |
| Schedule | CRUD `/students/{id}/school-schedule`, `/extra-classes`, `/availability`, `/blocked-times`; `GET/PUT /students/{id}/settings`. |
| Plan | `GET /students/{id}/plans/preview?week_start=YYYY-MM-DD` xem giờ rảnh/slot; `POST /students/{id}/plans/generate` và `/plans/regenerate`, `GET /students/{id}/plans/current`, `GET /students/{id}/plans`, `GET /study-plans/{plan_id}`. Route `/study-plans/generate` cũ có thể alias ngắn hạn. |
| Task | `GET /students/{id}/tasks/today`, `GET /students/{id}/tasks?from=&to=`, `PATCH /study-tasks/{id}/start`, `/complete`, `/skip`. |
| Metrics | `GET /students/{id}/progress`, `/progress/subjects`, `/progress/topics`, `/dashboard`; `GET /parents/dashboard`. |

Mọi route nhận schema Pydantic, trả response model rõ ràng; danh sách có pagination khi cần. Contract snake_case backend được map ở API client frontend. `POST generate` trả plan hoàn chỉnh nếu đáp ứng thời gian xử lý; chỉ chuyển sang job `202` khi có số đo cho thấy cần async queue. Không giữ route trả placeholder 202 như hiện tại.

## 6. Auth, quyền và xử lý lỗi

Parent là chủ tài khoản MVP, tạo/link hồ sơ student; student có tài khoản riêng khi được cấp. JWT access sống ngắn, refresh token xoay vòng và thu hồi; kiểm tra `type` trong token, active user và role. Frontend không giữ refresh token trong localStorage ở bản hoàn thiện; dùng cookie HttpOnly/Secure/SameSite phù hợp domain và CSRF protection cho refresh/logout. Mọi request theo `student_id` gọi `assert_student_access`: parent phải có link, student chỉ truy cập chính mình; quyền ghi lịch/goal/generate thuộc parent, quyền start/complete/skip task thuộc student. Adapter D1 xác thực caller server và không nhận raw SQL từ browser. Dùng hash mật khẩu, env secret, CORS allowlist; không log PII hoặc Gemini key.

Backend có mã lỗi ổn định: `AUTH_INVALID`, `FORBIDDEN`, `STUDENT_NOT_FOUND`, `SCHEDULE_CONFLICT`, `PLANNER_INPUT_INCOMPLETE`, `NO_VALID_SLOTS`, `PLAN_CONFLICT`, `AI_FALLBACK`, `DATA_UNAVAILABLE`; HTTP 400/401/403/404/409/422/503 phù hợp. Frontend hiển thị lỗi field-level và lý do planner không tạo được lịch; không retry mutation tự động khi chưa có idempotency. Ghi request ID và thời gian generate; health liveness tách readiness D1.

## 7. Planner Engine: thiết kế thuật toán cụ thể

Đầu vào là snapshot có student/grade/timezone, subjects, curriculum topics, goal, lịch lặp, availability, rest/sleep, settings, topic progress và task đã cố định. Tất cả tính toán giờ theo timezone học sinh; task lưu UTC ISO 8601; interval dùng `[start,end)`.

1. **Constraint engine:** validate từng interval; mở rộng lịch lặp 7 ngày; merge school + extra + blocked + sleep + task cố định. Tính `valid_free = merge(available) - merge(blocked)`, tách sleep qua nửa đêm. Loại phần đã qua của ngày hôm nay. Không dùng Gemini cho phép trừ khoảng.
2. **Slot engine:** đi từ đầu mỗi free interval; sinh session `min(default_session, remaining, daily_budget, continuous_budget)`, chỉ giữ nếu >= minimum_session; thêm `break_minutes` giữa hai session và reset continuous budget sau break. Dừng ở max daily; bỏ đoạn dư ngắn. Không lấp đầy mọi phút chỉ để đạt quota.
3. **Priority:** cấu hình v1, không hard-code rải rác: `score = clamp(0,100, 0.25*(100-subject_progress) + 25*weak + 20*goal + 20*review_due + 15*urgent - min(20,0.05*extra_class_minutes_week))`. `urgent` chỉ khi goal deadline gần, review_due khi `next_review_at <= local_date`. Tách điểm subject và topic; lưu thành phần/reason_codes để giải thích. Topic chưa học là trạng thái riêng, không giả là mastery 0 đã thất bại.
4. **Topic selector:** lọc đúng grade và subject student đã chọn; chọn review quá hạn, topic chưa học theo curriculum order/prerequisite, mastery thấp, confidence thấp, goal gần hạn. Mỗi candidate có remaining_minutes/estimated_minutes. Không cho Gemini tự thêm topic ngoài tập này.
5. **Greedy allocator:** sort slot theo thời gian; sort candidate theo score, deadline, order và ID để deterministic. Gán topic hợp lệ cao nhất vừa slot, trừ remaining_minutes; cho chia topic nhiều phiên, giới hạn lặp một môn liên tiếp khi có lựa chọn điểm gần nhau; để slot trống nếu không có candidate. Kiểm tra max daily sau mỗi gán. OR-Tools cũ chỉ xem như tối ưu hóa tùy chọn sau khi greedy + validator đã hoạt động.
6. **Spaced repetition:** MVP theo prompt: confidence 1→1 ngày, 2→2 ngày, 3→4 ngày, 4→7 ngày, 5→14 ngày. Lưu next_review_at ở student_topic_progress. Task skip không tăng mastery/không dời lịch ôn. Không chạy song song công thức SM-2 frontend và bảng ngày backend; mã SM-2 cũ có thể giữ cho phiên bản sau.
7. **Adaptive progress:** khi complete, transaction kiểm tra state và ownership, ghi actual/difficulty/confidence/event, cập nhật mastery/topic/subject metrics và next_review_at một lần. Công thức mastery v1 cần có version; đề xuất `new = clamp(0,100, 0.7*old + 0.3*(confidence*20 - (difficulty-3)*5))`, topic chưa có dữ liệu lấy tín hiệu đầu tiên. Regenerate giữ task completed/in-progress, thay task pending và không tạo plan active trùng kỳ.
8. **Plan validator:** kiểm tra mọi task nằm trọn valid slot, không overlap school/extra/blocked/sleep/task khác, đúng student/grade/subject/topic, duration >0, daily/continuous limit, plan range và quyền truy cập. Chạy cho cả deterministic lẫn AI result trước ghi D1. Lưu plan + tasks trong một batch/transaction; có idempotency key hoặc điều kiện unique student/week.

Nếu đầu vào thiếu thì trả danh sách trường cần nhập. Nếu không có slot hợp lệ thì trả kết quả có lý do rõ ràng; không tự đặt lịch vào giờ học ở trường hoặc giờ ngủ.

## 8. Gemini chỉ tăng cường kế hoạch

Backend gửi grade, goal, weak subjects, priority reason, history gần đây và **task đã được quyết định** (`slot_id`, subject_id, topic_id, start/end, planned_minutes). Không gửi email/tên học sinh nếu không cần. AI chỉ trả method, mô tả bài tập, lý do ngắn và recommendation; không có quyền đổi giờ/subject/topic.

```json
{"tasks":[{"slot_id":"uuid","subject_id":"uuid","topic_id":"uuid","start":"2026-09-28T19:00:00+07:00","end":"2026-09-28T19:30:00+07:00","reason_codes":["LOW_MASTERY"]}]}
```

```json
{"tasks":[{"slot_id":"uuid","method":"active_recall","description":"Luyện 5 câu thì quá khứ đơn","reason":"Chủ đề cần ôn lại"}]}
```

Pydantic validate schema, enum method và giới hạn độ dài; `slot_id` phải thuộc input, không trùng/thiếu. Timeout/retry có giới hạn. Nếu Gemini lỗi, quota hết hoặc output sai, dùng method/reason deterministic và đánh dấu `generated_by=SYSTEM` hoặc AI status tương ứng; không hiển thị rằng AI tạo lịch khi đã fallback. Khóa API chỉ ở backend.

## 9. Frontend theo khung hiện tại

Giữ Ant Design/layout/components hiện có; thêm feature và page theo luồng sử dụng:

| Vai trò | Trang chính |
|---|---|
| Parent | Dashboard chọn con, tạo/sửa student, subject/weak/strong/goal, nhập school/extra/availability/rest/settings, curriculum, generate/preview weekly plan, progress và recommendation. |
| Student | Today task ưu tiên đầu tiên, weekly plan/calendar, start/complete/skip và form actual minutes + difficulty/confidence, progress/review topics. |

`features/auth` hiện có API/hook nhưng form vẫn giả: nối thật, khởi tạo auth rỗng, demo mock chỉ trong dev. Chuyển từng component đang đọc `mockStore` sang API; production không bật mock. TanStack Query keys có student ID và khoảng ngày: `['students']`, `['student',id]`, `['schedule',id]`, `['plan',id,week]`, `['tasks',id,from,to]`, `['progress',id]`, `['dashboard',id]`. Mutation invalidate đúng nhóm; logout xóa cache. Zustand chỉ giữ selected child, theme/modal, không giữ task/plan từ server. Form dùng React Hook Form/Zod nếu giúp validation nhất quán; không cần đổi toàn bộ form Ant Design chỉ vì prompt nêu thư viện này. Có loading/empty/error, mobile student UI và thông báo cụ thể khi planner thiếu input.

## 10. Kiểm thử, local và deploy

- **Unit Python:** interval merge/subtract/overlap, sleep qua ngày, slot/break/daily limit, priority, topic selection, greedy stable order, spaced repetition, adaptive update, validator. Fake clock và timezone.
- **Integration:** D1 local qua Wrangler, FastAPI ↔ adapter, migration từ DB trống và baseline, auth/ownership, schedule CRUD, generate deterministic, Gemini malformed/timeout/fallback, task complete idempotent, progress/dashboard. Không gọi Gemini thật trong CI.
- **Frontend:** typecheck/build/lint, test auth/forms và E2E parent cấu hình → generate → student complete → parent thấy progress. Mock UI không tính là E2E thành công.
- **Local:** Vite + FastAPI + D1 local Worker adapter; `.env.example` chỉ placeholder. README có lệnh migrate/seed/run/test. Không dùng file SQLite làm bản sao giả của D1 production.
- **Deploy:** xác minh D1 database ID/tên, backup remote, chạy migration D1 và seed, deploy adapter trước, FastAPI Render sau, Pages cuối; secret ở Cloudflare/Render/GitHub. `render.yaml` đã mô tả D1 nhưng không triển khai cấu hình đó trước khi adapter và env hoạt động. Render Free có filesystem tạm, vì vậy SQLite file không được dùng làm production data. [Render docs](https://render.com/docs/free).

## 11. Giai đoạn, sprint và TODO phụ thuộc

**Đối soát 27/09/2026:** Toàn bộ 21 migration chạy thành công trên D1 local trống: 56 bản ghi môn theo lớp và 326 Topic. Backend có 32 test qua; Worker có 2 test qua; frontend lint/build qua; smoke FastAPI → Worker → D1 local qua luồng đăng nhập, quyền phụ huynh, lịch, generate, complete/skip, regeneration, dashboard và archive. E2E trình duyệt qua trên desktop Chromium và mobile giả lập: parent đăng ký, tạo child, chọn môn, nhập giờ rảnh, generate, cấp tài khoản; student đăng nhập, mở plan tuần sau, bắt đầu/hoàn thành task và parent thấy Topic đã học. Kiểm thử staging/production chưa chạy. Hai Wrangler configs của repo ghi D1 `study_planner_db` với UUID `e7dce4e1-c20e-4233-8095-be89d99aa0b1`; account Cloudflare sở hữu database này chưa được xác minh cho AI Study Planner. Vì vậy chưa có căn cứ để backup/migrate remote hay triển khai. CI deploy chỉ kích hoạt thủ công sau cổng test.

**Tiến độ Sprint 0 (26/09/2026):** Đã có Worker adapter dùng D1 binding và các lệnh cố định cho register/login, goal CRUD, task complete theo batch; FastAPI chọn `DATA_BACKEND=d1` cho auth/goal và không mở session SQLite. Migration `0001` + `0002` áp dụng thành công trên D1 local. Smoke test FastAPI → Worker → D1 local xác nhận auth, quyền goal sau khi link parent–student, batch hoàn thành task và chặn gửi lặp. Hai Wrangler configs và backend env mẫu đã thống nhất tên database `study_planner_db`. Script `setup_cloudflare_d1.ps1` nay chỉ xác minh remote name/UUID, không tạo database hoặc chạy migration; chưa chạy vì remote chưa được chủ tài khoản đối chiếu/backup. Chưa triển khai production.

**Tiến độ Sprint 1 (D1 local):** Migration `0003` thêm hồ sơ con và refresh session mà không rebuild bảng `students` cũ. Parent tạo/sửa/lưu trữ con, cấp tài khoản học sinh; học sinh chỉ đọc hồ sơ của mình. Refresh token được băm trong D1, xoay và thu hồi; frontend auth dùng API thật và cookie HttpOnly. API D1 chỉ trả access token trong JSON, còn refresh/logout chỉ nhận cookie cùng Origin được phép. Smoke kiểm tra hai parent không đọc/sửa con của nhau, grade 6–9, login học sinh, replay refresh và archive vô hiệu hóa tài khoản. Theo prompt gốc, parent là chủ tài khoản chính ở MVP, nên học sinh nhận tài khoản do parent cấp; tự đăng ký rồi liên kết không thuộc MVP.

**Tiến độ Sprint 2 (D1 local):** Migration `0004` thêm student–subject, curriculum topic, school/extra/available/blocked windows và settings; migrations `0005`–`0006` seed danh mục 14 môn/hoạt động cho mỗi lớp 6–9. Migration `0007` và `0012`–`0021` seed tổng 326 Topic cho 11 mã môn/hoạt động: Toán (35), Ngữ văn (37), Tin học (29), Khoa học tự nhiên (46), Giáo dục công dân (40), Lịch sử và Địa lí (40), Công nghệ (19), Giáo dục thể chất (16), Nghệ thuật (20), Hoạt động trải nghiệm (20), Tiếng Anh dưới mã Ngoại ngữ 1 (24). Đây là đơn vị học rộng diễn giải từ chương trình, thời lượng và thứ tự chỉ là ước tính planner. `0021` đã áp dụng vào D1 local và đối soát theo từng lớp; Lịch sử và Địa lí lớp 9 tham chiếu sửa đổi TT 17/2025. Tin học lớp 8–9, Công nghệ lớp 9 và thể thao tự chọn chưa có nhánh theo trường. Nội dung giáo dục địa phương, Tiếng dân tộc thiểu số, Ngoại ngữ 2 chưa thể seed đúng nếu chưa xác định tỉnh/thành hoặc ngôn ngữ; giữ 0 Topic verified và cảnh báo trên giao diện. FastAPI + Worker có subject/curriculum query, subject selection, goal liên kết môn, CRUD bốn loại lịch và settings; phụ huynh có thể tra Topic đã xác minh ở trang thiết lập. Catalog API trả thêm số Topic đã xác minh để giao diện cảnh báo môn chưa có dữ liệu. Worker chặn truy cập chéo, chọn môn sai lớp, đổi lớp khi đã có dữ liệu môn, xóa môn còn goal; D1 trigger chặn các khung giờ cùng loại chồng nhau. Planner chỉ chạy khi mọi môn đã chọn có Topic verified. D1 remote chưa được đối chiếu hay migrate.

**Tiến độ Sprint 3 (D1 local):** Worker đọc snapshot lịch/settings/task cố định của một học sinh sau khi kiểm tra quyền. Python engine mở rộng lịch lặp theo ngày và múi giờ, trừ trường/lớp thêm/giờ nghỉ/giờ ngủ/task đã xếp bằng interval `[start,end)`, cắt phần đã qua của hôm nay, rồi tạo phiên theo `session_minutes`, `break_minutes`, `max_daily_minutes` và `max_continuous_minutes`. API `GET /students/{id}/plans/preview` và tab xem trước trên frontend trả giờ rảnh cùng các phiên dự kiến; chưa gán môn/Topic hoặc ghi kế hoạch. Unit test và smoke test D1 local bao gồm ví dụ Thứ Ba 18:00–21:00 và task cố định.

**Tiến độ Sprint 4:** Đã có deterministic planner phiên bản `greedy-topics-v2` cho D1 local. Python xếp hạng môn theo yếu tố yếu/mục tiêu/năng lực, mastery và deadline; lấy Topic theo `order_index`, ưu tiên review đến hạn; phân phiên vào slot hợp lệ; kiểm tra giờ, thời lượng và chồng lấn trước khi ghi. Worker xác minh quyền phụ huynh, Topic đúng lớp/môn và môn đã chọn, rồi ghi plan/task theo batch. `POST /students/{id}/plans/generate`, `GET /students/{id}/plans/current` và tab preview hỗ trợ tạo rồi tải lại kế hoạch. Hiện 11/14 mã môn/hoạt động có Topic verified; mọi môn đang chọn đều phải có Topic đã xác minh mới tạo được plan. Unit test kiểm tra priority, allocation lặp lại và validator; smoke kiểm tra generate rồi tải lại từ D1.

**Tiến độ Sprint 5 (task/progress và tái sinh plan, D1 local):** Migration `0009` thêm start/skip timestamps, confidence và idempotency key cho task history, cùng bảng `student_topic_progress`. FastAPI/Worker có task list/today, start/complete/skip và progress theo Topic/môn. Complete lưu actual/difficulty/confidence bằng batch; event ID lặp trả kết quả trước đó; skip không tăng mastery. Công thức `confidence-v1` cập nhật mastery, đặt khoảng ôn 1/2/4/7/14 ngày theo timezone học sinh. Giao diện Tasks chuyển sang API thật và cho học sinh gửi feedback; `greedy-topics-v2` dùng mastery, review date và thời lượng lớp thêm để xếp ưu tiên tuần tiếp theo. Migration `0010` thêm khóa idempotency và token optimistic cho tái sinh; `POST /plans/regenerate` cùng giao diện phụ huynh thay task pending, giữ task đang học/đã xong và khóa task giữ lại trong lần xếp mới. Smoke xác nhận complete cập nhật mastery đúng một lần, skip không đổi mastery, tái sinh giữ task completed và retry cùng key trả cùng plan.

**Tiến độ Sprint 6 (Gemini enrichment, dashboard và các màn hình chính):** Planner gửi task đã khóa slot/môn/Topic tới Gemini để nhận phương pháp học, hướng dẫn và lý do; validator yêu cầu đúng tập ID và schema, Worker lưu gợi ý riêng với dữ liệu lịch. Thiếu API key hoặc request/output lỗi thì dùng gợi ý mặc định và gắn `ai_status=fallback`; output hợp lệ gắn `generated`. Backend dùng SDK `google-genai`, model mặc định `gemini-3.5-flash-lite` và timeout cấu hình. Migration `0011` lưu enrichment task. API dashboard phụ huynh/học sinh trả summary tuần, task hôm nay, tiến độ môn, Topic đến hạn và hoạt động gần đây; dashboard chính dùng dữ liệu D1. Các trang mục tiêu, lịch phụ huynh, báo cáo, lịch tuần và kế hoạch tuần đã chuyển sang API D1, có chọn học sinh/tuần và được nối vào router/sidebar. Trang task học sinh có điều hướng tuần để xem và hoàn thành task trong kế hoạch sắp tới. Task mutation làm mới cache dashboard và kế hoạch. Màn hình đang dùng không còn phụ thuộc mock store; một số component mock cũ chưa được xóa khỏi repo nhưng không được router import. Unit test xác nhận Gemini sai schema/ID fallback, output hợp lệ giữ nguyên lịch; smoke xác nhận dashboard trả dữ liệu D1. E2E desktop/mobile xác nhận luồng parent tạo plan, student hoàn thành task và parent thấy tiến độ Topic.

**Tiến độ Sprint 7:** Đã tách `/health` (liveness) và `/ready` (kiểm tra D1/SQLite, lỗi `DATA_UNAVAILABLE` khi không sẵn sàng), cập nhật hướng dẫn auth cookie và script smoke local theo hợp đồng API. Đã thêm API danh sách kế hoạch có phân trang, lấy kế hoạch theo ID với kiểm tra quyền và giao diện học sinh xem lại lịch sử. `/users/me` hỗ trợ cập nhật hồ sơ qua D1; giao diện phụ huynh/học sinh có trang hồ sơ. Các đường dẫn lịch được đăng ký cụ thể để không bắt nhầm `/plans` hay `/tasks`. Đã bổ sung `architecture.md`, `database.md`, `api.md` theo trạng thái code. `render.yaml` đã chuẩn bị backend D1 với biến adapter cấu hình riêng và health check `/ready`; Pages Function `/api/v1/*` hỗ trợ refresh cookie cùng origin khi runtime `API_ORIGIN` được cấu hình. CI có test, lint, build, smoke local và Playwright E2E desktop/mobile; deploy chỉ kích hoạt thủ công. Staging, backup/restore remote và release còn chờ đúng tài khoản D1 và cấu hình môi trường.

**Đối soát planner bổ sung:** Tái sinh plan nay tính cả task được giữ lại vào ngân sách phút học ngày, giữ khoảng nghỉ quanh task cũ và validator kiểm tra giới hạn học liên tục trên tập task cũ/mới. Task `skipped` vẫn hiện trong lịch sử nhưng không chiếm ngân sách xếp lịch mới. Hệ số ưu tiên được gom vào `PriorityWeights`; goal chung áp dụng cho mọi môn đã chọn. FastAPI trả `X-Request-ID` và ghi thời gian xử lý route generate/regenerate. Unit test khóa các trường hợp task giữ lại làm vượt giới hạn ngày hoặc học liên tục; smoke FastAPI → Worker → D1 local xác nhận tái sinh giữ task đã học và không vượt ngân sách ngày. Phần D1 remote và ba môn phụ thuộc địa phương/ngôn ngữ vẫn chờ đầu vào dự án.

**Điều chỉnh planner v3:** Khi một ngày có nhiều phiên và nhiều Topic đủ thời lượng, planner ưu tiên Topic chưa được xếp trong ngày trước khi lặp lại Topic cũ. Giới hạn số phiên vẫn do giờ rảnh, thời lượng phiên và `max_daily_minutes` quyết định; kế hoạch đã tạo cần tái sinh các phiên chưa bắt đầu để áp dụng quy tắc mới.

| Sprint | Công việc | Increment có thể kiểm tra |
|---|---|
| 0 | Chốt D1 remote ID/backup, spike adapter + FastAPI + D1 local, contract và data migration | Register/login, một CRUD, batch transaction đi qua D1; không ghi nhầm SQLite. |
| 1 | Schema D1 chính, auth/refresh/ownership, student/profile/link | Parent đăng nhập thật, tạo child và bị chặn truy cập chéo. |
| 2 | Subject/curriculum seed, goals, school/extra/availability/rest/settings API + UI | Parent nhập đủ dữ liệu thật cho planner. |
| 3 | Constraint/slot engine và test | Preview free slots đúng lịch và giới hạn. |
| 4 | Priority/topic/greedy/validator, deterministic plan và UI | Sinh plan tuần hợp lệ **không cần Gemini**. |
| 5 | Task tracking, topic progress, spaced repetition, adaptive regeneration | Feedback học sinh thay đổi kế hoạch tiếp theo. |
| 6 | Gemini enrichment/fallback, student/parent dashboard, loại mock production | Luồng chính chạy end-to-end với AI optional. |
| 7 | Test E2E, CI, docs, staging, backup/restore, production release | MVP đạt toàn bộ acceptance criteria. |

Checklist theo thứ tự thực hiện:

- [ ] Xác minh account chứa D1 name/UUID trong hai Wrangler configs, backup remote và thu hồi token cũ nếu từng dùng thật.
- [x] Spike FastAPI → adapter Worker → D1 local: auth, CRUD, batch; đo latency local; chốt schema migration.
- [x] Tạo 21 D1 migrations, index/FK/CHECK/unique và seed 11 môn/hoạt động có nguồn/version; 3 môn biến thể chờ tỉnh/ngôn ngữ.
- [x] Hoàn thiện auth/profile, refresh/logout, parent–student ownership và test truy cập chéo.
- [x] Student/subject/goal/curriculum API + frontend forms.
- [x] School/extra/availability/blocked/settings API + UI và validation conflict.
- [x] Interval + slot engine và unit tests; preview valid free time trên D1 local.
- [x] Priority + topic selector + greedy + validator; endpoint D1 và UI tạo deterministic plan.
- [x] Unit/integration test cho priority, allocation, validator và generate D1 local.
- [x] Task start/complete/skip, history, topic mastery/review; planner tuần tiếp theo tiêu thụ progress.
- [x] Regenerate cùng tuần: giữ task in-progress/completed, thay task pending, khóa trùng request; smoke test completed/idempotency.
- [x] Gemini schema/enrichment/fallback, giữ fixed slots và validate lại.
- [x] Nối dashboard chính của phụ huynh và học sinh với API thật.
- [x] Chuyển calendar, study plan, monitor, goals và timetable sang API D1; các màn hình router/sidebar không phụ thuộc mock store.
- [x] Integration smoke D1 local, E2E desktop/mobile local, CI test/lint/build/E2E và tài liệu local/deploy.
- [ ] Smoke trên staging; backup/restore D1 remote, migrate và release production sau khi xác minh account/UUID.
- [ ] Chọn tỉnh/thành và nguồn cho Giáo dục địa phương nếu đưa hoạt động này vào phạm vi bản phát hành. Ngoại ngữ 2 và Tiếng dân tộc thiểu số đã được loại khỏi phạm vi bản này; Ngoại ngữ 1 dùng Tiếng Anh.

## 12. Tiêu chí nghiệm thu MVP

1. Parent tạo child grade 6–9, chọn subject/goal, nhập school/extra/availability/rest/sleep; dữ liệu tồn tại sau deploy/restart và parent khác không xem/sửa được.
2. Với available Thứ Ba 18:00–21:00, extra 18:00–19:30, rest 19:30–20:00, planner chỉ đặt task trong 20:00–21:00 và vẫn tôn trọng break/max daily.
3. Cùng một snapshot/config cho plan deterministic giống nhau; không có Gemini key vẫn tạo được plan hợp lệ, reason rõ ràng.
4. Gemini không thể đổi fixed time/topic; output sai hoặc timeout fallback đúng và không lưu plan vi phạm validator.
5. Complete task lưu actual/difficulty/confidence đúng một lần, cập nhật topic mastery/next review, tăng ưu tiên ôn ở kỳ tiếp theo; skip không tăng mastery.
6. Student thấy việc hôm nay/tuần; parent thấy completion rate, planned/actual time, subject/topic progress và review due từ API thật trên giao diện mobile/desktop.
7. D1 migrations, backend unit/integration, frontend build và E2E luồng chính chạy xanh; production không còn mock auth hoặc SQLite file làm data chính.

## 13. Rủi ro và hướng xử lý

| Rủi ro | Hướng xử lý |
|---|---|
| D1 chưa được backend kết nối, schema cũ có thể đã chứa dữ liệu | Spike/backup trước migration, import có đối soát row/FK, không xóa bảng remote tùy tiện. |
| Adapter D1 thêm network hop, database xử lý query lần lượt | Batch theo domain, index, đo latency/overloaded, giới hạn query; không gọi một HTTP request cho từng row. |
| SQLAlchemy model cũ và D1 SQL khác nhau | Chọn D1 migration + API schema làm nguồn chân lý; chuyển module theo feature, test parity trước bỏ ORM cũ. |
| Curriculum thiếu nội dung grade 6–9 đáng tin | Seed có nguồn/version và review nội dung; AI không tự ghi curriculum chính thức. |
| Heuristic priority/mastery chưa được kiểm chứng sư phạm | Version config, reason codes, đo thực tế và cho phép điều chỉnh; không trình bày score là kết luận học lực chính thức. |
| Timezone, lịch qua nửa đêm, generate/complete đồng thời | UTC task, local-date scheduling, unit tests biên; transaction/idempotency và validator sau cùng. |
| Gemini lỗi/chậm/tốn chi phí | Structured output, timeout, batch request hợp lý, fallback deterministic và không gửi PII. |

## 14. Tài liệu phải cập nhật cùng code

`README.md`, `document/architecture.md`, `document/database.md`, `document/planner-algorithm.md`, `document/api.md` và các setup/deployment guide hiện có phải phản ánh cách chạy D1 thật. OpenAPI của FastAPI là contract endpoint chi tiết. Mỗi sprint cập nhật tài liệu khi schema, thuật toán hoặc API thay đổi; không để mô tả “SQLite local = D1”.

## 15. Kế hoạch hoàn thành sau MVP local

**Mốc xuất phát (27/09/2026):** Người dùng đã test và chấp nhận luồng MVP **ở local**: phụ huynh tạo học sinh, cấu hình môn/lịch/mục tiêu, tạo kế hoạch; học sinh đăng nhập, làm nhiệm vụ; phụ huynh xem tiến độ. Điều này không đồng nghĩa Gemini đã trả kết quả thật hoặc hệ thống đã sẵn sàng trên cloud. Mục tiêu hiện tại là hoàn thiện sản phẩm theo phạm vi lõi của master prompt ở local, bao gồm toàn bộ màn hình đang dùng. Server triển khai sau theo yêu cầu mới nhất. Giữ D1 làm database chính; không chuyển sang PostgreSQL hoặc SQLite ứng dụng.

### 15.1. Trạng thái và quy tắc chốt việc

| Hạng mục | Hiện tại | Chỉ đánh dấu hoàn thành khi |
|---|---|---|
| Luồng phụ huynh → học sinh → tiến độ trên D1 local | Đã được người dùng chấp nhận | Giữ chạy được sau mọi thay đổi; E2E local còn xanh. |
| Gemini gợi ý cách học | M1 đã xác nhận Gemini thật trả `generated` và kế hoạch lưu/đọc qua D1 local; fallback cũng được kiểm chứng | Duy trì smoke live tùy chọn và fallback ở các môi trường triển khai; staging/production vẫn phải kiểm tra riêng. |
| Phân bổ thời lượng học | M2 đã đưa `weekly_hours_target` vào snapshot/planner v4; v5 cân bằng thời lượng giữa các môn, tính cả kết quả đã giữ; phân phiên qua các ngày và lưu phần thiếu/lý do | Unit và E2E qua với nhiều môn, mục tiêu riêng, kết quả giữ lại và giới hạn. |
| Nội dung lớp 6–9 | 449 Topic/67 nhánh; có biên bản nguồn của Codex; Tiếng Anh; địa phương khóa chờ tài liệu; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi | Topic trong phạm vi hỗ trợ được đối soát, mục chưa có dữ liệu được báo rõ và không tạo nội dung giả. |
| Giao diện và code cũ | Đã làm lại tất cả màn hình hai vai trò bằng theme thống nhất, font local, sáng/tối; xem ảnh thật trong bộ E2E; mock cũ tách khỏi src | Màn hình chính dễ đọc trên desktop/mobile; code mock dư được kiểm kê, xóa hoặc tách khỏi bản phát hành. |
| Triển khai | Để sau theo yêu cầu người dùng; đã có Compose/CI/runbook, restore local 28 bảng qua | Đi qua cổng triển khai ở mục 15.7, UAT trên môi trường thật và có đường khôi phục. |

**Cách làm cho từng mốc:** mỗi mục dưới đây cần cập nhật code, migration nếu cần, test cho hành vi mới, tài liệu vận hành và bằng chứng nghiệm thu. Một nhãn `[x]` trong các sprint cũ chỉ xác nhận phần đã làm ở thời điểm đó; không thay thế các cổng còn mở trong mục này. Chốt bản local theo phạm vi mới; việc công bố production vẫn cần các cổng riêng M5–M6.

**Thứ tự thực hiện:** M1 (Gemini thật) → M2 (chất lượng phân lịch) → M3 (nội dung và biến thể) → M4 (giao diện, bảo mật, local) đã hoàn thiện phạm vi local. M5 (staging) → M6 (production) để sau. M1–M4 có thể xử lý từng nhánh độc lập, nhưng M5 chỉ bắt đầu sau khi các tiêu chí nghiệm thu lõi của cả bốn mốc đã đạt. Tại mỗi mốc, cập nhật bảng trạng thái ở trên và ghi bằng chứng kiểm thử tương ứng, tránh báo “đã xong” chỉ dựa trên việc có code.

### 15.2. M1 — Chạy Gemini thật và làm rõ trạng thái AI

**Ưu tiên cao nhất vì đây là khả năng đã hứa trong phạm vi lõi.** Phần code liên quan: `backend/app/ai/gemini_client.py`, `backend/app/services/planner/enrichment.py`, cấu hình backend, API kế hoạch và các trang hiển thị gợi ý.

- [x] Khóa bộ thư viện tương thích trong `backend/requirements.txt`; cài SDK, xác nhận key/model và gọi Gemini bằng task Toán giả lập. Không in key hoặc nội dung nhạy cảm ra log.
- [x] Output được kiểm tra schema/đúng task ID; Gemini chỉ bổ sung phương pháp/mô tả/lý do cho slot, môn và Topic đã khóa. Validator chạy lại sau enrichment.
- [x] Test timeout, lỗi API 400/404/429, output sai schema; SDK chỉ retry tối đa hai lần cho lỗi 5xx trong tổng timeout, rồi quay về fallback.
- [x] Nhãn `generated`/`fallback` có trên trang kế hoạch/task; log có request ID, thời gian, số task, trạng thái và mã lỗi để tính tỷ lệ fallback mà không ghi dữ liệu cá nhân.
- [x] Có `scripts/smoke_gemini.py --live` gửi một task giả lập; `scripts/smoke_d1_local.py --live-gemini` xác nhận luồng lưu/đọc D1 local. CI mặc định dùng key giả và fallback.

**Nghiệm thu M1 ở local (27/09/2026):** smoke Gemini thật trả `generated` và giữ nguyên các trường lịch học; smoke FastAPI → Worker → D1 local tạo/đọc plan có `generated`; cùng smoke ở chế độ mặc định trả `fallback` và không phá luồng học. Lỗi thực tế đã sửa: SDK chưa được cài trong virtualenv; timeout 8 giây khiến API trả HTTP 400 vì deadline tối thiểu 10 giây, nay mặc định 20 giây. Môi trường staging/production vẫn cần cổng kiểm chứng riêng ở M5–M6.

### 15.3. M2 — Phân lịch theo mục tiêu tuần và sửa các phiên lặp

**Vấn đề trước M2:** `weekly_hours_target` khi đó ở form/database nhưng snapshot từ `cloudflare/d1-adapter/src/schedules.js` chưa đưa trường này vào planner. Engine có thể lấp đầy nhiều phiên trong một ngày và lặp Topic khi nguồn Topic đủ ít. Ví dụ bốn phiên Thứ Hai là hợp lệ theo giới hạn ngày hiện tại nhưng chưa phản ánh nhịp học cả tuần.

**Quy tắc mặc định để triển khai và kiểm thử:** goal gắn môn đặt mục tiêu giờ cho môn đó; goal chung đặt mục tiêu tổng của tuần, không cộng giờ chung vào từng môn. Nhiều goal cùng môn lấy mục tiêu cao nhất để tránh đếm trùng; nếu tổng mục tiêu từng môn vượt mục tiêu chung, UI báo cấu hình mâu thuẫn để phụ huynh sửa. Đây là mục tiêu mềm: lịch rảnh và các giới hạn an toàn luôn có quyền ưu tiên. Mọi phần thiếu giờ phải được hiển thị, không âm thầm lấp lịch bằng phiên lặp.

- [x] Quy tắc goal chung/môn và cách gộp goal trùng được ghi trong `document/planner-algorithm.md` và giải thích ở UI; giới hạn lịch/giờ nghỉ/ngày vẫn có ưu tiên cao hơn mục tiêu tuần.
- [x] `weekly_hours_target` đi qua snapshot Worker; preview trả mục tiêu/sức chứa/phần chắc chắn thiếu; plan v4 lưu `goal_summary` gồm tổng/môn, phút đã xếp, phần thiếu và lý do qua migration `0022` trên D1 local.
- [x] Engine lấy một slot mỗi ngày mỗi lượt để trải phiên qua tuần, ưu tiên môn chưa đạt mục tiêu riêng rồi dùng điểm/Topic hiện có; giữ quy tắc ưu tiên Topic khác trong cùng ngày và tính xác định của đầu vào.
- [x] Phụ huynh và học sinh thấy mục tiêu, phút đã xếp và phần thiếu; tái sinh giữ task đang học/đã hoàn thành. Khi task giữ lại đã đủ mục tiêu, tái sinh có thể xóa pending mà không tạo task mới.
- [x] Unit test một/nhiều ngày, qua tháng, mục tiêu môn trùng/mâu thuẫn, số Topic ít, task cố định qua ranh giới tuần; smoke D1 local kiểm tra lưu/đọc, phân bổ nhiều ngày, goal mâu thuẫn và tái sinh zero-task. E2E desktop/mobile qua với UI mục tiêu mới.

**Nghiệm thu M2 ở local (27/09/2026):** unit + smoke D1 local + E2E desktop/mobile qua. Nếu rảnh nhiều ngày, plan phân bổ theo quy tắc v4; nếu chỉ rảnh Thứ Hai, có thể có nhiều phiên Thứ Hai nhưng không vượt giới hạn ngày và UI giải thích phần giờ còn thiếu. Topic chỉ lặp trong ngày khi không còn ứng viên khác đủ điều kiện. Cần migrate `0022` trên từng môi trường trước khi triển khai backend/Worker mới.

**Bổ sung nghiệm thu M2 ngày 04/10/2026:** `greedy-topics-v5` giảm điểm phân bổ theo phút đã xếp/đã học trong tuần (`0,2` điểm/phút, cấu hình ở `PriorityWeights`) để môn ưu tiên không chiếm toàn bộ tuần. Mục tiêu môn chưa đạt vẫn được chọn trước; điểm ưu tiên gốc/validator giờ giữ nguyên. Unit test xác nhận môn yếu có nhiều thời gian hơn, các môn khác có phiên khi đủ sức chứa, mục tiêu riêng có thể dùng toàn bộ ngân sách và kết quả đã giữ được tính khi cân bằng. E2E với bốn môn/goal chung 7 giờ qua trên D1 thật.

### 15.4. M3 — Nội dung và nhánh chương trình

**Code và kiểm chứng local hoàn thành 04/10/2026 trong phạm vi bản lõi.** Có 449 Topic (330 chung + 119 theo nhánh), 67 lựa chọn và 44/56 cặp lớp–môn có nội dung. [Biên bản](CURRICULUM_SOURCE_AUDIT.json) ghi trang/mục/ngày đối chiếu của Codex và SHA256 PDF; không thay nghiệm thu giáo viên/sách giáo khoa đầy đủ. Chủ dự án đã chấp thuận phạm vi/catalog 449 Topic ngày 08/10/2026; đây không phải xác nhận chuyên môn độc lập.

- [x] Đối chiếu đơn vị ôn tập với chương trình môn/TT 17/2025; sửa 12 đơn vị giữ ID/tiến độ, thêm 4 đơn vị qua migration 0028. UI ghi thời lượng/thứ tự là ước tính.
- [x] Schema/API/UI lưu nhánh đúng môn/lớp: Tin học 8–9, 15 mô đun Công nghệ 9, 12 lựa chọn thể thao mỗi lớp. Planner dùng chung + một nhánh; D1 kiểm tra lại khi ghi task.
- [x] Ngoại ngữ 1 là Tiếng Anh; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi, bị chặn ở UI/Worker/planner; đọc/xóa lựa chọn cũ vẫn được.
- [x] Giáo dục địa phương khóa chọn, giải thích chờ tỉnh/thành; chỉ mở bằng migration khi có nguồn. Hoạt động này chưa nằm trong nội dung được hỗ trợ của bản lõi.
- [x] D1 smoke kiểm tra quyền, nhánh sai, Topic/progress, archive, chuyển lớp và giữ kết quả. Cài mới 29 migration + seed 0026/0028/0029 chạy lại vẫn có 449/67, FK/thứ tự sạch.

**Đầu vào khi dùng chính thức tại trường:** nghiệm thu sư phạm/đề tài thực hành và nhánh thực tế; [hàng đợi](CURRICULUM_REVIEW_QUEUE.csv) ghi rõ quyết định của chủ dự án, không ghi nhầm thành giáo viên duyệt. [Kiểm kê](CURRICULUM_COVERAGE.md) nêu giới hạn.

### 15.5. M4 — Giao diện, quyền và chạy local

**Hoàn thành phạm vi local ngày 04/10/2026.** Làm lại giao diện đăng nhập/đăng ký, sidebar/header, toàn bộ trang phụ huynh/học sinh và hồ sơ/404: màu xanh dịu, chữ rõ, thẻ thống kê/môn, khoảng cách nhất quán, lịch responsive, danh sách phiên trên mobile. Font Inter/Tiếng Việt lưu local cùng giấy phép. Không cần Docker để chạy ứng dụng bằng một lệnh.

- [x] E2E desktop/mobile qua đăng ký/đăng nhập, dashboard, setup/mục tiêu/lịch/giới hạn/preview, kế hoạch/task/chương trình/lịch/báo cáo; kiểm tra hai theme, tương phản chữ phụ ≥4,5:1, không tràn ngang.
- [x] Dashboard/tiến độ dùng API thật; modal complete đóng sau lưu; tổng phút/phiên và goal summary rõ. Preview phân biệt giờ trống với sức chứa tính cả phiên đã có.
- [x] Phụ huynh tạo/cấp/reset tài khoản học sinh; mỗi vai trò đăng nhập riêng, UI chỉ đường xem đúng tuần.
- [x] 32 file mock/component cũ tách sang frontend/archive/legacy-ui; không còn mockStore dưới src.
- [x] Truy cập chéo/student mutation bị chặn; cookie HttpOnly/Origin/rotation/logout và quota Gemini qua smoke. Bucket HMAC giới hạn login/register nguyên tử ở D1, trả Retry-After.
- [x] Cấu hình staging/production từ chối SQLite/debug/HTTP/CORS sai/secrets mẫu hoặc <32 ký tự; lỗi cấu hình không hiển thị input môi trường. Password >72 byte UTF-8 không bị cắt; validation không echo input/ctx. Log request/command/status/latency và lỗi D1 không chứa dữ liệu cá nhân.
- [x] Đồng bộ README/setup/API/schema/kiến trúc/planner; có [test full luồng](FULL_FLOW_TEST_GUIDE.md), [runbook](OPERATIONS_RUNBOOK.md). Compose ba dịch vụ với volume/health; Render yêu cầu CORS thật và tắt auto deploy.
- [ ] **Để sau cùng triển khai:** chạy Compose và CI thật trên phiên bản phát hành. Máy không có Docker/Colima/Podman; YAML/gate đã kiểm tra, job compose-smoke chưa có bằng chứng đã chạy.

- [x] Script `scripts/dev_local.py` áp dụng migration local, kiểm tra cổng/secrets, mở Worker → API readiness → Vite; Ctrl+C dừng các tiến trình của script và giữ dữ liệu.
- [x] Gắn `subject_id` khi nhập lịch trường/lớp thêm; planner giảm ưu tiên theo tải học đúng môn.
- [x] URL tuần đồng nhất giữa kế hoạch/lịch/phiên, reload không mất tuần và mở/tô nổi đúng phiên.
- [x] Pomodoro 25/5/15 phút có pause/reset/restart, kiểm tra hết giờ một lần; không tự ghi task hoàn thành.
- [x] Parent đọc email/cấp/đặt lại mật khẩu học sinh; D1 cập nhật hash và thu hồi refresh session nguyên tử, student/phụ huynh khác bị chặn.
- [x] Hoàn thành/dừng/mở lại mục tiêu qua API/D1; chỉ goal active ảnh hưởng preview và kế hoạch mới. Giữ mục tiêu/lịch sử và chặn student/parent khác đổi trạng thái.
- [x] Báo cáo chọn học sinh/tuần bằng URL và lịch; biểu đồ đủ 7 ngày, số phút/phiên/phản hồi đúng tuần. Tiến độ môn/ôn tập được ghi rõ là tích lũy hiện tại.
- [x] Bỏ qua/lỡ không làm tăng tỷ lệ hoàn thành; archive giữ kết quả hoàn thành/bỏ qua trong báo cáo, loại phiên chờ đã hủy. Link báo cáo ↔ preview/lịch sử giữ đúng tuần sau reload.

**Nghiệm thu local:** 6 E2E qua, ảnh tất cả màn hình có dữ liệu ở hai theme, desktop/mobile; không có lỗi JavaScript/cảnh báo AntD ở luồng kiểm tra. Container/máy mới và hạ tầng thật thuộc giai đoạn sau.

**Đối soát bổ sung ngày 04/10/2026:** đóng phần trạng thái mục tiêu và báo cáo tuần còn thiếu trong luồng thực tế; không cần migration mới. HTTP D1 xác nhận mục tiêu 7 giờ ngừng áp dụng khi hoàn thành/hủy và áp dụng lại khi mở, phiên bỏ qua không làm tăng tỷ lệ hoàn thành, đủ 7 ngày và phản hồi đúng tuần, giữ kết quả sau archive. Playwright xác nhận 4 kịch bản luồng/nhánh và 2 kịch bản toàn bộ giao diện có thao tác mới. Lần chạy đầu desktop thao tác mới hết timeout trong lúc sửa nhãn icon; chạy lại desktop qua 50,2 giây, mobile qua 52,9 giây. Lint/build/Ruff và 75 Python/3 Worker qua. Ảnh báo cáo sáng/tối lưu tại `document/screenshots/local-ui/parent-report-*.png`.

### 15.6. M5 — Cổng staging (để sau)

**Bằng chứng local 04/10/2026:**

| Cổng | Kết quả |
|---|---|
| Python unit/integration legacy + planner/security/restore parser | 75 passed; thêm kiểm tra ngày báo cáo bị từ chối trước D1, recovery guard, cân bằng môn/goal riêng/phiên giữ lại |
| Worker gateway/schema readiness | 3 passed |
| Frontend lint/typecheck/build | Qua |
| Playwright full luồng, chọn nhánh, toàn bộ UI, lịch/tuần, mục tiêu/báo cáo, Pomodoro, password reset | 6 kịch bản đã xác nhận, desktop/mobile và hai theme; desktop UI bổ sung chạy lại qua sau sửa nhãn icon |
| Cài mới D1 | 29 migration, 56 môn/lớp, 449 Topic/67 nhánh, FK sạch |
| Seed chạy lại | 0026/0028/0029 giữ đúng catalog, không trùng |
| FastAPI → Worker → D1 core smoke | Auth/lịch/goal/plan/feedback/regenerate/quota qua |
| Nhánh/đổi lớp | Tin học, 15 mô đun, 12 thể thao, quyền/archive/giữ tiến độ/auth 429 qua |
| HTTP API đang chạy | Vòng đời mục tiêu; complete/skip → báo cáo tuần/7 ngày → giữ kết quả sau archive; cookie refresh/logout/password reset; parent khác 404, student 403, mật khẩu cũ/refresh bị chặn |
| Export/restore D1 local riêng | Schema/hash 28 bảng khớp; catalog/FK sạch |
| Restart Worker và FastAPI local | Schema/hash 28 bảng không đổi; `/ready` 200 sau khởi động lại |
| Lệnh chạy local | Khởi động/migration/readiness/restart giữ dữ liệu và Ctrl+C đóng cổng đã kiểm chứng |
| CI/Compose/staging thật | Chưa chạy, để sau theo phạm vi mới |

- [x] Contract/migration và gate local có script lặp lại. CI thêm catalog/nhánh/restore/Compose HTTP; deploy phụ thuộc test + compose-smoke.
- [x] Restore **local** có so dữ liệu, chuẩn bị file import tránh lỗi thứ tự bảng/FK/trigger dữ liệu lịch sử.
- [ ] CI của phiên bản phát hành và Docker Compose qua.
- [ ] Chốt tài nguyên Cloudflare/Render/Pages: kiểm tra chỉ đọc 04/10 trên hai account đăng nhập không thấy D1 name/UUID cấu hình. Cần account, D1 đã tạo/chưa tạo và Render service/URL; không dùng tài nguyên app khác.
- [ ] Backup/restore **remote trên bản sao riêng**, so migration/FK/row count/nội dung; xử lý token cũ nếu từng dùng thật.
- [ ] Staging đúng secrets/origins/bindings; UAT hai vai trò, Gemini thật/fallback, cookie, dữ liệu sau restart; đo latency/lỗi/quota.

**Nghiệm thu M5:** CI/container, staging đúng D1, restore remote và UAT có bằng chứng. Local không thay staging.

### 15.7. M6 — Production và bàn giao server (để sau)

- [x] Runbook cấu hình, deploy, backup/restore/rollback, log và UAT; smoke HTTP cần flag ghi dữ liệu thử.
- [ ] Sau M5: backup production, migrate có kiểm soát, Worker → FastAPI → Pages; readiness/cookie/Origin/quyền/phiên đăng nhập qua.
- [ ] Smoke production với tài khoản thử: cấu hình, generate/Gemini/fallback, complete/skip/progress/regenerate/archive; kiểm tra restart/quota.
- [ ] Bật monitor/kênh cảnh báo/backup định kỳ thực tế; diễn tập restore, bàn giao IDs/version/artifact/URL/nơi giữ secrets/backup và nghiệm thu theo trường.

**Điều kiện công bố production hoàn thành (giai đoạn sau):** M5 qua, production smoke qua, D1 đúng account, khôi phục có bằng chứng và hạ tầng vận hành đã cấu hình. Code local đã kiểm tra không có nghĩa cloud đã triển khai. Tỉnh/thành chỉ cần khi mở Giáo dục địa phương; Ngoại ngữ 2/Tiếng dân tộc không nằm trong bản này.

### 15.8. Phạm vi mở rộng sau bản phát hành lõi

Master prompt xếp **AI Tutor/chat Q&A**, chấm bài tự động, video học, tích hợp giáo viên, marketplace, lớp THPT/đại học, nhập toàn bộ sách giáo khoa, thanh toán và social vào ngoài MVP. Mẫu `AiChatDrawer.tsx` và `NotificationDrawer.tsx` đã chuyển sang `frontend/archive/legacy-ui/`; không nằm trong ứng dụng chạy thật. Sau M6, nếu dự án muốn làm các phần đó, tạo đặc tả riêng, thứ tự ưu tiên và tiêu chí nghiệm thu trước khi code; không tính việc cài Gemini SDK hay có UI drawer là hoàn thành AI Tutor. Thứ tự đề xuất khi mở rộng: Tutor có giới hạn theo Topic đang học → gợi ý bài tập/phản hồi → tích hợp giáo viên; các tính năng còn lại cần quyết định sản phẩm riêng.

### 15.9. Đầu vào cần có khi đến từng mốc

| Đầu vào | Cần ở mốc | Nếu chưa có |
|---|---|---|
| Gemini API key/model dùng được và hạn mức thử nghiệm | M1 | Vẫn hoàn thiện code, test mock và fallback; chỉ xác nhận Gemini thật khi smoke live đạt trên môi trường tương ứng. |
| Tỉnh/thành và nguồn Giáo dục địa phương | M3 nếu mở hỗ trợ hoạt động này | Khóa chọn Giáo dục địa phương, ghi rõ trong UI/release notes; không seed Topic đoán. Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi bản này. |
| Account Cloudflare sở hữu D1 của dự án, quyền Worker/Pages, quyền Render và miền triển khai | M5–M6 | Chỉ kiểm thử local; không backup/migrate/deploy sang remote khi chưa xác minh đúng tài nguyên. |

Những đầu vào này chỉ khóa phần phụ thuộc tương ứng. Các công việc code, kiểm thử local và hoàn thiện tài liệu khác vẫn tiếp tục theo thứ tự trên.

## 16. Sửa các vấn đề trong đợt rà soát senior — 04/10/2026

Phạm vi là code và toàn bộ luồng local. Migration mới `0030_app_reliability_d1.sql`; planner hiện dùng `greedy-topics-v6`. Kế hoạch đã lưu chỉ đổi quy tắc phân bổ khi phụ huynh tái tạo phiên chờ.

| Vấn đề | Thực hiện | Nghiệm thu |
|---|---|---|
| Hai request hoàn thành cùng event làm tăng tiến độ hai lần | Token riêng cho từng lệnh; progress chỉ cập nhật với history do chính lệnh đó tạo trong batch | Hai retry đồng thời: một history, một lần tăng sessions/mastery; hai event khác nhau chỉ một thắng |
| Đọc snapshot rồi ghi đè khi học sinh bắt đầu hoặc sửa giới hạn | `planner_revision` tăng bằng trigger; đọc revision cùng snapshot; so revision khi ghi; trigger chặn task chồng giờ | Snapshot cũ trả 409, giữ phiên đang học; lỗi overlap rollback toàn batch |
| `target_level` chưa ảnh hưởng planner | Ngưỡng mức 1–5 là 20–100%, mặc định 4; dùng trong độ ưu tiên và chọn Topic | Đổi mức làm thay đổi ứng viên/điểm; mastery thiếu vẫn là chưa biết |
| Ôn Chủ nhật bị xếp vào Thứ Hai | Chỉ cộng điểm ôn từ ngày ôn; Topic đã đạt mục tiêu có ngày bắt đầu tối thiểu | Test hoãn tới đúng ngày; luyện Topic chưa đạt không gắn lý do ôn sớm |
| Gemini thiếu ngữ cảnh học sinh | Gửi lớp, mức hiện tại/mục tiêu, mastery và phản hồi gần nhất; vẫn khóa lịch/Topic | Test dữ liệu số và loại thông tin nhận dạng; schema sai/timeout vẫn fallback |
| Phiên quá hạn không có cách xử lý | Đồng bộ `missed` khi đọc/thao tác; lưu event bỏ lỡ một lần; học sinh Học bù/bỏ qua; parent Dời phiên trong tuần | Dời tuân thủ giờ rảnh/trường/ngủ/nghỉ/ngân sách; lưu lịch sử, không tăng mastery do bỏ lỡ |
| Parent chưa tự khôi phục/đổi mật khẩu | Trang quên/đặt lại và hồ sơ đổi mật khẩu; token băm, hết hạn, dùng một lần; local email file + SMTP cấu hình | Không dò email; mật khẩu đổi vô hiệu hóa refresh/access cũ ngay; kiểm tra nhiều tab |
| Gửi lại sau mất kết nối có event mới | Giữ event ID theo task/thao tác cho tới khi nhận thành công | Browser chủ động bỏ response sau khi server đã lưu; thử lại chỉ ghi một lần |
| Mẫu mock và bộ lập lịch cũ gây hiểu nhầm | Chat/thông báo đưa vào frontend archive; OR-Tools ra backend archive, bỏ dependency không dùng; mô tả ORM/SM-2 legacy | Bundle/router dùng API thật; tài liệu nêu engine và nguồn dữ liệu đang chạy |
| Thiếu quy trình nghiệm thu nội dung | Export giữ quyết định khi nội dung/nguồn/thời lượng không đổi; validator phát hiện trùng/thiếu/cũ/thiếu người/ngày/mục nguồn | Pack có 456 unit/2.752 câu trên 449 Topic; 456 receipt hiện khớp hash. 403 receipt mới theo blanket owner approval, không đồng nghĩa xác nhận chuyên môn độc lập |

**Kiểm chứng gần nhất (10/10/2026):** Python **143 passed**, Worker **39/39**, Ruff, frontend lint/TypeScript/build và `git diff --check` qua. Playwright đủ **45/45 lượt qua** trên 5 cấu hình Chromium/Firefox/WebKit desktop/mobile; sau chỉnh UI tên bài, 10 luồng Study Player/parent planner được chạy lại và qua trên cả năm cấu hình. E2E dùng D1 cô lập, không gọi Gemini. Learning HTTP smoke **254 checks**, legacy HTTP smoke và storage smoke là bằng chứng lượt trước; load smoke 451 checks không lỗi. D1 tạm có migration `0001–0035`; catalog verifier xác nhận 449 mappings/67 nhánh, scope/order/FK sạch. Batch Gemini live tạo 392 bài/2.352 câu, schema/answer-key validator qua; sau đó chủ dự án duyệt toàn bộ 456 unit theo receipt hash. Blanket approval không phải review chuyên môn độc lập. Hosted CI, Compose thật và screen-reader review còn chờ. Xem [LOCAL_ACCEPTANCE.md](LOCAL_ACCEPTANCE.md), [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md) và [LOCAL_GUIDE.md](LOCAL_GUIDE.md).

**Việc nằm ngoài local:** triển khai server/CI/container thật và xác nhận độc lập của chuyên gia bộ môn. Giáo dục địa phương chờ nguồn; Ngoại ngữ 2/Tiếng dân tộc và Tutor/chat ngoài phạm vi đã chốt.

## 17. Kế hoạch Learning Engine sau MVP — 05/10/2026

Sau khi đánh giá luồng học hiện tại, dự án mở rộng phạm vi local từ “planner có gợi ý AI” thành sản phẩm học tập có nội dung tương tác, attempt, assessment, evidence, Mastery v2 và Gemini Tutor giới hạn theo bài. Kế hoạch thực thi, migration `0031+`, API, UI, content workflow và các cổng nghiệm thu nằm tại [LEARNING_PRODUCT_PLAN.md](LEARNING_PRODUCT_PLAN.md).

Tài liệu mới thay thế giả định cũ rằng Tutor/chấm bài luôn nằm ngoài giai đoạn hoàn thiện local. Các phần social, thanh toán, video/proctoring, tích hợp trường và triển khai remote vẫn ngoài phạm vi hiện tại. Không đánh dấu dự án hoàn thành chỉ vì Gemini đã tạo một đoạn hướng dẫn; phải đạt gate L7 và gate nội dung/người duyệt trong kế hoạch mới.


## 18. Hoàn thiện sau audit A1–A12 — 17/10/2026

Giữ kiến trúc D1 và giao diện gốc xanh/tím/Inter. Không deploy và không thay `.env`/`.dev.vars` hoặc dữ liệu đang dùng của chủ dự án.

- Đã triển khai event theo attempt/payload, hàng đợi mutation, retry mất response và luyện hai lượt trong cùng màn hình.
- Tự luận exit bắt buộc có hàng đợi mọi tuần, rubric phụ huynh/người hướng dẫn, yêu cầu luyện lại, audit append-only và evidence provisional có nguồn.
- Heartbeat 30 giây, đọc/idle 90 giây, visibility/focus/online, lease 45 giây và giới hạn server; completion task gốc không bị lượt luyện ghi đè.
- Planner `greedy-topics-v7` xếp nguyên bài theo duration thật và cùng `prepare_week` với preview; giữ constraints/revision/transaction.
- Migration `0036`, pack `local-v2.json`, `reviews-v2.json`: 32 dependency và bank exit cho 304/304 academic unit; giữ 152 activity và version/attempt cũ.
- Đã có analytics thật, sửa nhãn AI/runtime, showcase route/API thật, SM-2 tham khảo ceiling/validation/reference date.
- Docker Compose local thật, recreate/persistence, HTTP/load và restore D1 được kiểm chứng riêng; không thay các gate remote/staging/production ở M5–M6.

Bảng từng lỗi/test/trạng thái: [COMPLETION_CHECKLIST.md](COMPLETION_CHECKLIST.md). Báo cáo cuối và lệnh nghiệm thu: [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md). Screen-reader thủ công chưa được xác minh vì quyền Accessibility; không tự đánh dấu gate đó hoàn thành.
