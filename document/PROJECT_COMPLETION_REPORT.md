# Hoàn thiện local sau audit A1–A12

**Cập nhật 18/10/2026:** source đã thay đổi sau phiên nghiệm thu A1–A12 bên dưới để sửa đăng ký, modal/điều hướng mobile, lifecycle Tutor và cấu trúc E2E. Toàn bộ modal dùng guard mở chung; đã thêm runner Linux local và chia CI thành năm job browser. Xem [bản sửa Linux/CI mới nhất](CI_LINUX_CHECKS_2026-10-18.md); các bản sửa trước được ghi riêng ở [đăng ký](CI_REGISTRATION_FIX_2026-10-18.md), [modal/popup](CI_DIALOG_FIX_2026-10-18.md) và [điều hướng mobile](CI_NAVIGATION_FIX_2026-10-18.md).

**Gate mới nhất trên source cuối:** **90/90 E2E Linux qua** trên năm cấu hình, mỗi cấu hình một lượt 18 ca với D1 riêng, tối đa hai container đồng thời; không retry/skip. Ruff/oxlint, **164 Python**, **46 Worker**, **9 frontend unit**, TypeScript/production build và actionlint qua. [Manifest Linux](verification/ci-linux-20261018.json) lưu hash **391 tệp**, 10 artifact và kết quả từng lượt; source được đối chiếu không đổi sau kiểm thử. Hosted CI chưa xác nhận.

Lịch sử trước đợt Linux: [manifest điều hướng](verification/ci-navigation-20261018.json) ghi hai lượt riêng **5/5 + 15/15**; [phiên sửa modal](verification/ci-dialogs-20261018.json) ghi full suite **75/75**, 17,1 phút, trên source tương ứng. Không ghép các lượt này vào kết quả mới. Các số liệu D1 load/restore và Docker Compose bên dưới vẫn thuộc lượt 17/10; không chạy lại các gate đó trong đợt sửa CI này.

Ngày kiểm chứng: **17/10/2026**. Repository `AI_Study_Planner`, nhánh `feat/mvp`, HEAD nền `efa3560` cùng working tree tại thời điểm nghiệm thu, đã lưu fingerprint. Giữ D1, dữ liệu hiện có và phong cách gốc `6f8914e` (xanh `#4361EE`, gradient xanh/tím, Inter). Không deploy, migrate remote, sửa `.env`/`.dev.vars` hay reset thay đổi giao diện có sẵn.

## Nghiệm thu A1–A12 ngày 17/10 và phạm vi

Các sửa A1–A12 đã triển khai và có regression. **Vòng browser cuối: 65/65 qua, 15.6m, không skip**, trên Chromium desktop/mobile, Firefox desktop và WebKit desktop/mobile. Các gate tự động local đã có bằng chứng; screen reader thủ công và hosted CI vẫn chưa xác minh.

Bản local có hai vai trò: phụ huynh tạo/cấp tài khoản con, cấu hình mục tiêu/môn/lịch/giới hạn, tạo/tái tạo/lưu trữ kế hoạch; học sinh học/nộp/luyện lại; phụ huynh đánh giá tự luận và xem báo cáo. Ngoại ngữ 1 dùng Tiếng Anh. Giáo dục địa phương chờ nguồn tỉnh/thành; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi đã chốt.

## Sửa từng vấn đề

| Mục | Nguyên nhân và sửa | Kiểm chứng |
|---|---|---|
| A1 | Submit event sống suốt mount → event theo attempt/payload, giữ event khi retry; hàng đợi autosave/checkpoint/hint/submit; mất response submit không checkpoint lại attempt đã graded | Browser hai lượt cùng màn hình, lost response, offline/reload/conflict/multi-tab; Worker idempotency/concurrency |
| A2 | Tự luận chờ review không có đường ra → queue mọi tuần, modal rubric phụ huynh, yêu cầu luyện lại, audit append-only, ownership/state/version/revision/CAS | Worker quyền, điểm thiếu/sai, review/retry/concurrency/rollback; browser parent yêu cầu sửa → student attempt mới → parent đánh giá |
| A3 | Locator `.welcome-banner-copy p` mất → hook semantic trên lời nhắc bài tiếp theo thật, vẫn đối chiếu đúng tiêu đề planner | Parent planner trên đủ năm cấu hình |
| A4 | Chia slot cứng trước duration → xếp nguyên learning unit từ allocation window, nghỉ từ kết thúc thật, phân lượt theo ngày | Case ba bài 20p trong 90p; duration 15/20/25/30; fixed/regen/limits; 250 tình huống đối chiếu oracle tập phút độc lập |
| A5 | Preview chỉ cộng slot → dùng chung `prepare_week` với generate; thêm theoretical/feasible/input revision | Cùng snapshot/thời điểm/catalog; 1 phiên/ngày, thiếu nội dung, prerequisite, mục tiêu và validator |
| A6 | Checkpoint mới cộng thời gian → heartbeat 30s, grace đọc 90s, visibility/focus/idle/online, lease 45s, delta server ≤35s, không đổi revision đáp án | Clock thuần 15 phút, in-flight blur/idle/cap/fraction; browser 5 phút và background/blur/resume; Worker 30 phút, idempotency/concurrency/refresh client |
| A7 | Retry ghi đè task minutes → giữ completion gốc, mỗi attempt có active seconds riêng, dashboard/chart/report có nhãn rõ | Completion 30p + retry ngắn/abandon, task/history không giảm; report attempts và double-submit |
| A8 | Toàn bộ prerequisites trống → 32 quan hệ thật trong pack v2, validate scope/self/cycle; mở khóa theo đủ unit/objective/source evidence | Graph validator/SQL guard, pending/activity không mở; import v1→v2 lặp không đổi version/key cũ; catalog có lý do khóa |
| A9 | Hầu hết bài không có exit bank → bank hữu hạn được biên soạn trước cho 304/304 academic unit; ưu tiên chưa dùng, quay vòng lâu nhất, pin instance | Chấm đúng/sai/biên 2.955 biến thể; kiểm tra private keys; tránh lặp/resume trên Worker; coverage/hash receipts Python |
| A10 | Rule gắn Gemini/SM-2 → nhãn Gợi ý hệ thống, metadata model từ request thật, fallback riêng; mô tả đúng engine evidence/greedy | Mock provider/key trống/timeout/quota/invalid output; một live request enrichment tổng hợp thành công |
| A11 | Showcase route/API sai và assertion h1 yếu → seed/status/tài nguyên thật, URL/heading cụ thể, loại 404, ảnh theo output test; sửa báo cáo UI | Showcase/theme/responsive cùng workspace/recovery/keyboard/review trong browser matrix |
| A12 | SM-2 tham khảo dùng round và không validate → ceiling, quality/interval/EF/reference date hợp lệ, ghi rõ không chạy runtime | Case 6 × 2,4 → 15 ngày; input/boundary/reference date |

Phát hiện thêm khi nghiệm thu: input/menu locator có phần tử ẩn trùng; fake clock phải đồng bộ I/O và focus đúng ô trả lời (Space sau autosave trên Firefox có thể cuộn trang); tự cuộn đến task đổi sang tức thì để tránh dịch chuyển khi mở dropdown. Danh sách môn/nhánh và môn của lớp học thêm dùng render thường để tránh race khi cuộn danh sách ảo trên Firefox; fixture API được đồng bộ trước thao tác browser. Trace Safari mobile còn phát hiện nút đóng bị bấm khi modal đang ở scale 0,2 của hiệu ứng mở; test chờ viewport/opacity đầy đủ và xác nhận dialog đóng trước khi thao tác tiếp. Bước lưu trữ cuộn trigger vào giữa viewport trước khi mở popup, chờ hộp xác nhận hiện đầy đủ và kiểm tra request archive HTTP 200 cùng trạng thái đóng; tránh popup tự đổi vị trí giữa lần bấm trên Firefox. Giữ assertion thật, không bỏ case/skip hoặc tăng timeout hàng loạt.

Refresh session chỉ thử lại một lần khi Axios báo lỗi transport, nhả Web Lock trước lần thử lại để tab khác hoàn tất cookie rotation; HTTP 401/403/429 và cancellation không retry. Ba unit test và E2E hai tab cố ý làm rớt request refresh kiểm chứng hành vi này. Cookie vẫn HttpOnly, access token trong memory, login/register và quy tắc server không bị đổi.

Với attempt pre-0036 đang chờ rubric, JSON objective cũ được giữ nguyên trong D1. Lớp đọc tách `automatic_score` và trả `score=null` cho objective pending/revision_requested; regression xác nhận không sửa dữ liệu gốc và không hiển thị 100% như kết quả toàn objective.

## Migration và nội dung

- Thêm **`0036_learning_review_and_timing_d1.sql`**, không sửa migration cũ: cột review/timing/source, review audit append-only, dependency guards và operational audit không chứa prompt/câu trả lời/PII.
- Nâng cấp needs_review cũ: giữ partial score ở automatic_score, điểm toàn bài null; giữ response/instance/private key/evidence/lịch sử/thời gian cũ.
- Pack mặc định **`local-v2.json` + `reviews-v2.json`**: 456 unit/2.752 câu/449 Topic; 304 academic version 2, 152 activity giữ hash/version. 32 dependency, 741 template exit, 2.955 biến thể toàn pack.
- Version 1 và receipt v1 giữ nguyên. Upgrade test import v1→v2 hai lần: 456 unit/760 version, FK sạch, version/private key v1 không đổi.
- Phê duyệt v2 là standing owner sign-off thật đúng hash/version. Biến thể được kiểm tra cơ học; **chưa có kiểm tra riêng từng bài bởi con người hoặc thẩm định độc lập chuyên môn**. Không mô tả owner approval thành xác nhận của giáo viên.

Startup tự áp dụng migration còn thiếu và import nội dung hợp lệ. Không xóa DB/volume để nâng cấp. Task đang học/đã học tiếp tục đọc version đã pin; tạo/tái tạo phiên chờ mới dùng nội dung mới.

## Contract thực tế

Chi tiết API/công thức ở [LEARNING_CONTRACT.md](LEARNING_CONTRACT.md):

- Planner **`greedy-topics-v7`** dùng duration thật; preview/generate chung allocation. Đây là greedy có ràng buộc, không cam kết tối ưu toàn cục.
- Scorer **`deterministic-v2-review`** giữ đáp án ở Worker. Rubric phụ huynh có nguồn **`parent-rubric-v1`**, evidence provisional; Gemini không ghi điểm hay tự duyệt.
- Evidence **`evidence-v2`** giữ công thức/tính chất ôn trễ; cùng ngày không tăng mastery chỉ vì luyện nhiều lần. Pending/thiếu objective/participation không mở prerequisite. SM-2 vẫn là mã tham khảo.
- Heartbeat đo **thời gian tương tác ước lượng**, có thể thiếu khi mất mạng/đóng trang. Task/history giữ phút lần hoàn thành đầu; attempt/report tách luyện thêm. Không coi thời lượng là bằng chứng tập trung hoặc chống cheat tuyệt đối.
- Analytics thật trong báo cáo bằng chứng: start/submit/abandon/open/review/hint/timing/content errors và Tutor success/fallback/latency; chỉ phạm vi được phân quyền, có nhãn khoảng thời gian/toàn lịch sử.

## Kết quả của phiên bản nghiệm thu ngày 17/10/2026

| Kiểm tra | Kết quả |
|---|---|
| Backend Python | **164 passed**, 10,98s; `PYTHONPATH=backend DATA_BACKEND=sqlite ENVIRONMENT=test GEMINI_API_KEY= …pytest backend/tests -q` |
| Worker | **45 passed**, 2,34s; SQL/transaction thật qua node:sqlite, gồm all-bank + legacy pending objective regression |
| Frontend unit | **6 passed**; 3 clock (15 phút/idle/blur/cap) và 3 session (retry mạng có giới hạn, release lock, giữ 401/403 fail-closed) |
| Ruff, oxlint, TypeScript/Vite build | Qua; build sau thay đổi giao diện/nhãn cuối |
| Browser matrix cuối | **65 passed**, 15.6m, một worker; đủ năm cấu hình, LIVE_LEARNING=true, không gọi Gemini |
| D1 HTTP/load | **572 checks qua** trên stack tạm; 16 Math6 unit qua 6 tuần + activity; 16 concurrent reads/8 concurrent submissions, không lỗi mẫu |
| Storage/upgrade | Cài mới 0001–0036, v1→v2 import lặp/giữ key và submitted paper; FK sạch |
| D1 export/restore thật | **51 bảng** khớp schema/count/hash; catalog 449 mappings/67 nhánh và FK qua; bản sao restore tự xóa |
| Docker Compose thật | Build, migration/seed, ba service healthy; recreate cùng volume giữ hash 5 bảng domain chính; **572 checks HTTP/load qua** |
| Gemini live riêng | Configured True; một request tổng hợp với `gemini-3.5-flash-lite`: **generated**, fixed fields preserved True; không gửi hồ sơ học sinh |
| `git diff --check` | Qua sau cập nhật tài liệu và artifact cuối |

Các lượt trước có lỗi locator/fake-clock/dropdown/popup và các lượt bị dừng được giữ riêng để chẩn đoán, không tính là pass. macOS còn ghi nhận Idle Sleep/những khoảng ngủ 900 giây trong lượt lỗi trước; ca giới hạn 180 giây đã kéo dài 15,7 phút. Lượt cuối dùng `caffeinate -dimsu -t 1800` tạm theo vòng đời lệnh, không đổi cài đặt nguồn lâu dài. Regression focus/live **10/10**, chọn nhánh **5/5**, rubric modal **5/5**, xác nhận lưu trữ Firefox **2/2** và network/workspace/showcase **6/6** đã qua. Gate toàn bộ dùng đúng một lượt `playwright-final-single`: **65/65 qua** sau các sửa cuối; không ghép các lượt còn lỗi thành một kết quả xanh.

State riêng `/tmp/studyplanner-completion-20261017`; host stack `5194/8030/8810`; Compose project `studyplanner-completion-20261017`, cổng `5195/8031/8820`. Container frontend cuối được kiểm tra lại đúng source qua HTTP và API `/ready` kết nối D1. Project container test đã dừng sau kiểm chứng, giữ volume. Compose kiểm tra persistence bằng count/hash của users/students/plans/tasks/attempts trước/sau recreate (5/3/8/61/26 ở mẫu đó), không xuất credentials/bài làm. Source/volume chủ dự án không bị xóa.

Script restore được sửa để đọc theo trang thay vì JSON aggregate cả bảng và chọn state bằng config tạm (Wrangler `d1 export` không hỗ trợ `--persist-to`). Chỉ chạy local; so hash đầy đủ, không bỏ dữ liệu để qua test.

## Lệnh chạy và kiểm chứng lại

Sau khi đã cài dependencies/cấu hình theo [LOCAL_GUIDE.md](LOCAL_GUIDE.md):

```bash
backend/.venv/bin/python scripts/dev_local.py
```

Mở `http://127.0.0.1:5173`. Ctrl+C dừng ba dịch vụ do script tạo, giữ D1 local. Các bước phụ huynh → học sinh → rubric/luyện lại/báo cáo tại [FULL_FLOW_TEST_GUIDE.md](FULL_FLOW_TEST_GUIDE.md).

Stack nghiệm thu riêng, giữ terminal mở:

```bash
LEARNING_ENGINE_ENABLED=true LEARNING_CONTENT_PREVIEW=true \
backend/.venv/bin/python scripts/dev_local.py \
  --api-port 8030 --worker-port 8810 --frontend-port 5194 \
  --test-state-dir /tmp/studyplanner-completion-20261017
```

Terminal khác:

```bash
backend/.venv/bin/python scripts/smoke_learning.py --load \
  --api-origin http://127.0.0.1:8030 --frontend-origin http://127.0.0.1:5194

E2E_BASE_URL=http://127.0.0.1:5194 E2E_API_BASE_URL=http://127.0.0.1:8030 \
E2E_OUTBOX_DIR=/tmp/studyplanner-completion-20261017/mail-outbox \
E2E_CROSS_BROWSER=true E2E_LIVE_LEARNING=true \
npm --prefix frontend run e2e -- --workers=1
```

## Artifacts và phần chưa xác minh

- Logs/traces/screenshot thử riêng nằm dưới `/tmp/studyplanner-completion-20261017`; trace lỗi được giữ để chẩn đoán, không đưa token/bài làm vào báo cáo công khai.
- Đã lưu **8 ảnh** từ lượt browser cuối tại [completion-20261017](screenshots/completion-20261017/). [Bản ghi JSON](verification/local-completion-20261017.json) và [log tổng hợp](verification/local-completion-20261017/) chứa kết quả/lệnh/SHA-256; source gồm **332 tệp**, fingerprint `10604bc29b78a08e839c70086a12853ff84a2d3c4c80e0c36b039162e5c61b33` được đối chiếu không đổi trong lượt cuối. Hướng dẫn đối chiếu ở [verification/README.md](verification/README.md).
- **Screen-reader thủ công chưa xác minh**: System Events báo quyền Accessibility chưa bật. Keyboard/focus/contrast token/responsive test không thay VoiceOver/NVDA audit. Gate này tiếp tục mở.
- Hosted GitHub Actions chưa được chạy trong lượt này. Workflow đã cập nhật test/pack mới; kết quả CI cần được xác nhận trên commit được đẩy sau này.
- Chưa deploy/kiểm chứng D1 remote, Render, Pages, domain, SMTP hoặc staging/production; đúng phạm vi đã hoãn của người dùng.
- Nội dung được owner phê duyệt cho local, chưa thẩm định độc lập để dùng như chương trình/điểm chính thức của nhà trường.

Không công bố toàn bộ dự án đã hoàn tất tuyệt đối khi các phần chưa xác minh ở trên vẫn còn. Các giới hạn đó không thay thế kết quả kỹ thuật local đã ghi.
