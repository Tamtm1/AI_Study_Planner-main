# Chạy và nghiệm thu StudyPlanner ở local

Cập nhật 18/10/2026. Phạm vi hiện tại là ứng dụng local với D1 local, FastAPI và React. Phần server triển khai sau theo yêu cầu của người dùng.

## 1. Chạy bằng một lệnh

Từ thư mục gốc dự án, khi đã có thư viện và cấu hình:

```bash
backend/.venv/bin/python scripts/dev_local.py
```

| Dịch vụ | Địa chỉ |
|---|---|
| Giao diện | http://127.0.0.1:5173 |
| API và Swagger | http://127.0.0.1:8000/docs |
| Kiểm tra kết nối dữ liệu | http://127.0.0.1:8000/ready |
| D1 Worker nội bộ | Cổng 8787, chỉ API sử dụng |

Lệnh áp dụng các migration **local** còn thiếu, mở Worker và API, đợi `/ready` đạt rồi mở frontend. **Ctrl+C** dừng cả ba dịch vụ; dữ liệu ở `cloudflare/d1-adapter/.wrangler/state` vẫn được giữ. Lệnh không đổi nội dung các file cấu hình.

Nếu cổng đang được dùng, lệnh báo lỗi và không dừng ứng dụng đang chiếm cổng. Có thể chọn cổng khác:

```bash
backend/.venv/bin/python scripts/dev_local.py --api-port 8001 --worker-port 8788 --frontend-port 5174
```

Trên Windows, dùng `backend\.venv\Scripts\python.exe scripts/dev_local.py`. Có `--skip-migrations` khi database local đã cập nhật đủ; mặc định nên để script kiểm tra migration.

## 2. Chuẩn bị lần đầu

Cần Python 3.11+ và Node 24 LTS (đã kiểm thử; Worker test dùng `node:sqlite`). Chạy từng nhóm lệnh từ thư mục gốc:

```bash
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
```

```bash
npm --prefix cloudflare/d1-adapter ci
npm --prefix frontend ci
```

Nếu chưa có, tạo `backend/.env` từ `backend/.env.example` và `cloudflare/d1-adapter/.dev.vars` từ `.dev.vars.example`. Giữ file đang dùng nếu đã cấu hình. Đặt `D1_ADAPTER_SECRET` trong backend bằng `GATEWAY_SECRET` trong Worker; chúng chỉ dùng ở server. Cấu hình `DATA_BACKEND=d1`, môi trường `development`, và `SECRET_KEY` riêng.

`GEMINI_API_KEY` để trống thì tạo lịch và gợi ý hệ thống vẫn hoạt động. Khi có key hợp lệ, backend gọi Gemini sau khi đã xếp môn/chủ đề/giờ; xem **Gợi ý AI** trong phiên học. Cài SDK đã nằm trong `backend/requirements.txt`, không phải toàn bộ bước kích hoạt AI. Model, key, kết nối và hạn mức phải hợp lệ. Script chạy local giữ cấu hình Gemini của bạn.

Có thể chạy từng dịch vụ riêng theo [README](../README.md). Docker Compose là cách chạy bổ sung nếu máy có Docker.

## 3. Thứ tự test chức năng

Mở cửa sổ thường cho phụ huynh, một profile hoặc cửa sổ ẩn danh riêng cho học sinh; hai tab cùng trình duyệt dùng chung cookie nên không phù hợp để thử hai tài khoản cùng lúc.

| Bước | Nơi thao tác | Kết quả cần thấy |
|---|---|---|
| 1 | Đăng ký → **Thêm học sinh** | Hồ sơ con lớp 6–9 được lưu; tải lại vẫn còn. |
| 2 | **Thiết lập kế hoạch → Môn học** | Chọn Toán, Ngữ văn, Tiếng Anh và môn khác; nhánh đúng lớp/môn. |
| 3 | **Mục tiêu** | Mục tiêu chung 5 giờ/tuần; mục tiêu môn nằm trong tổng. Có hoàn thành/dừng/mở lại; chỉ mục tiêu đang diễn ra áp dụng cho kế hoạch mới. |
| 4 | **Lịch và thời gian** | Giờ trường, học thêm, giờ rảnh và ăn/nghỉ. Gắn môn cho lớp học thêm để planner tính tải học của môn đó. |
| 5 | **Giới hạn học** | Ví dụ 120p/ngày, 30p/phiên, nghỉ 10p, liên tục 60p, tối thiểu 15p; ngủ 22:00–06:30. |
| 6 | **Xem trước giờ học** | Chọn Thứ Hai tương lai; thấy giờ rảnh, sức chứa, mục tiêu và phần thiếu nếu có. |
| 7 | **Tạo kế hoạch tuần** | Phiên nằm trong giờ rảnh, không chồng lịch/ngủ/nghỉ; ưu tiên môn cần củng cố và có sự đa dạng khi đủ thời gian. |
| 8 | Dashboard phụ huynh → **Cấp tài khoản** | Email riêng và mật khẩu cho học sinh. |
| 9 | Đăng nhập học sinh → **Kế hoạch học tập** | Chọn tuần đã tạo; thấy môn/chủ đề/giờ/gợi ý. **Mở phiên học** đi đến đúng tuần. |
| 10 | **Phiên học** | Với bài có nội dung: mở Study Player, hoàn thành khởi động, các phần học/luyện tập và câu hỏi cuối bài rồi nộp để xem phản hồi. Với task chưa gắn bài tương tác: dùng luồng hoàn thành task và nhập thời gian/phản hồi. Chỉ kết quả được hệ thống chấm mới tạo bằng chứng mastery; hoạt động thực hành chỉ ghi nhận phản tư. |
| 11 | **Chương trình học** và dashboard | Chủ đề có mức nắm vững, số lần học và ngày ôn; không có số liệu giả. |
| 12 | Phụ huynh → **Báo cáo tiến độ** | Chọn đúng tuần để xem phiên/phút đã học, biểu đồ từng ngày và phản hồi. Bỏ qua vẫn tính trong tổng phiên báo cáo. Mức nắm vững/đến hạn ôn có nhãn số liệu hiện tại. |
| 13 | **Tái tạo phiên chưa bắt đầu** | Kết quả đã xong và phiên đang học giữ nguyên; lịch mới dùng tiến độ và cấu hình mới. |
| 14 | **Lưu trữ kế hoạch → Lịch sử kế hoạch** | Kết quả vẫn đọc được; phiên chưa bắt đầu đã dừng. |

Nếu tạo cho tuần sau, **Tổng quan** vẫn thống kê tuần hiện tại. Xem **Những phiên học sắp tới** hoặc chọn tuần sau ở **Kế hoạch học tập/Lịch tuần/Phiên học**. URL giữ `?week=YYYY-MM-DD` khi chuyển giữa các trang này.

## 4. Những thao tác cần thử thêm

- **Đặt lại mật khẩu:** dashboard phụ huynh → chọn con → Đặt lại mật khẩu. Email giữ nguyên; đăng nhập mới phải dùng mật khẩu mới. Các refresh session cũ bị thu hồi và access token cũ bị vô hiệu hóa ngay. Học sinh và phụ huynh không liên kết không được đặt lại.
- **Quên mật khẩu phụ huynh:** Đăng nhập → Quên mật khẩu → nhập email. Local dùng `MAIL_BACKEND=file`, mở file `.eml` mới trong `backend/.local/mail-outbox/` bằng ứng dụng email rồi mở liên kết. Có thể dùng Python `email.parser.BytesParser` để đọc MIME; không đọc chuỗi raw vì nội dung Tiếng Việt có thể được mã hóa base64. Link chỉ dùng một lần, mặc định hết hạn sau 30 phút. Email không có tài khoản vẫn nhận cùng thông báo.
- **Đổi mật khẩu:** Menu tài khoản → Hồ sơ tài khoản → Mật khẩu và bảo mật. Nhập mật khẩu hiện tại/mới/xác nhận; sau khi lưu, mọi refresh/access cũ hết hiệu lực và các tab cùng browser đăng xuất.
- **Mức mục tiêu môn:** Chọn/Sửa môn → mức mục tiêu 1–5, tương ứng ngưỡng nắm vững ước lượng 20–100%. Để trống dùng mức 4. Mức này ảnh hưởng kế hoạch mới/tái tạo; Learning Engine ước lượng tiến độ từ evidence; tự đánh giá chỉ là tín hiệu phụ. Task legacy giữ nhãn tự báo cáo.
- **Phiên bỏ lỡ/học bù:** phiên chờ đã qua giờ kết thúc thành Bỏ lỡ khi tải kế hoạch/task/dashboard; không tự ghi hoàn thành hoặc tăng tiến độ. Học sinh chọn Học bù hoặc Bỏ qua; phụ huynh chọn Dời phiên tại Xem trước giờ học. Chỉ dời phiên chưa bắt đầu trong tuần gốc và phải giữ đủ giờ rảnh, nghỉ/ngủ và giới hạn.
- **Mất kết nối lúc lưu:** hộp phản hồi giữ dữ liệu để thử lại; cùng thao tác dùng lại event ID, chỉ tăng tiến độ một lần. Nếu có ai thay lịch/giới hạn/bắt đầu phiên trong lúc tạo kế hoạch, API trả 409; tải lại rồi tạo bằng dữ liệu mới.
- **Pomodoro:** ở Phiên học, chọn tập trung 25p, nghỉ ngắn 5p hoặc nghỉ dài 15p; bắt đầu/tạm dừng/đặt lại. Đóng bảng không dừng đếm giờ. Kết quả Learning Engine chỉ lưu sau khi nộp đủ bài; Pomodoro không tự hoàn thành phiên hoặc tạo mastery.
- **Tìm/lọc:** tìm chủ đề có dấu hoặc không dấu; lọc môn/trạng thái, đổi danh sách/bảng trạng thái; mở phiên từ lịch phải tô nổi đúng phiên.
- **Báo cáo theo tuần:** chọn tuần trước/sau hoặc chọn một ngày trên lịch để mở tuần chứa ngày đó. Reload vẫn giữ tuần; **Xem kế hoạch tuần** mở đúng tuần trong phần thiết lập. **Lịch sử kế hoạch → Báo cáo tuần** xem được kết quả sau lưu trữ.
- **Thông tin cá nhân:** sửa tên/số điện thoại rồi tải lại; tên học sinh đồng bộ hồ sơ của con.
- **Sáng/tối và điện thoại:** thử đăng nhập, dashboard, thiết lập, modal, lịch, phiên, chương trình và báo cáo. Menu mở/đóng được, không tràn ngang trang; bảng desktop giữ nút thao tác khi cuộn.
- **Lỗi nhập:** email/mật khẩu sai, khung giờ đảo ngược/chồng nhau, mục tiêu môn vượt tổng chung, giới hạn phiên mâu thuẫn. Có thông báo và không ghi dữ liệu sai.
- **Quyền:** tài khoản học sinh chỉ được đổi trạng thái phiên của mình; phụ huynh thứ hai không đọc/sửa con của người khác.
- **Lưu dữ liệu:** Ctrl+C rồi chạy lại; hồ sơ, tài khoản, kế hoạch và kết quả còn nguyên. Không xóa `.wrangler/state` khi muốn giữ dữ liệu.

Xem [hướng dẫn full luồng](FULL_FLOW_TEST_GUIDE.md) để thử sâu các tình huống nhánh, đổi lớp, lưu trữ và chống ghi lặp.

## 5. Kiểm thử tự động

### Chạy trước khi push

Mở Docker Desktop ở nền, rồi chạy từ thư mục gốc:

```bash
python3 scripts/check_local.py all
```

Giữ Docker chạy ở menu bar; thoát Docker sẽ dừng bộ test. Lệnh tự tạo D1/mail outbox riêng trong container, chạy lint/unit/build và toàn bộ E2E trên Linux, sau đó dừng dịch vụ test. Không cần mở app local và không publish cổng test ra host. Không dùng `.env` hay dữ liệu hiện có của bạn.

Khi đang code, kiểm tra nhanh bằng `python3 scripts/check_local.py quick` (cần dependencies local, không chạy browser). Để chỉ chạy Safari mobile trên Linux:

```bash
python3 scripts/check_local.py linux --project mobile-webkit
```

Xem [hướng dẫn Linux/CI](CI_LINUX_CHECKS_2026-10-18.md) để chạy một ca, lặp test, đọc `summary.json`/trace và xem giới hạn giữa Linux arm64 local với amd64 hosted CI.

### Chạy từng gate trên dependencies local

Từ thư mục gốc:

```bash
PYTHONPATH=backend DATA_BACKEND=sqlite ENVIRONMENT=test GEMINI_API_KEY= \
backend/.venv/bin/python -m pytest backend/tests -q
(cd backend && .venv/bin/python -m ruff check app/ tests/ ../scripts/)
npm --prefix cloudflare/d1-adapter test
npm --prefix frontend run test:unit
npm --prefix frontend run lint
npm --prefix frontend run build
```

Test Python gồm planner/password/reschedule/curriculum, cùng dữ liệu trong bộ nhớ cho route ORM cũ. Worker test dùng SQLite thật với toàn bộ schema SQL để kiểm tra transaction; kiểm tra Cloudflare D1 local thật nằm ở smoke và Playwright. Smoke HTTP legacy cần Learning Engine tắt, vì task mới bắt buộc nộp bài đánh giá và không thể hoàn tất bằng endpoint legacy:

```bash
LEARNING_ENGINE_ENABLED=false LEARNING_CONTENT_PREVIEW=false backend/.venv/bin/python scripts/dev_local.py --test-state-dir /tmp/studyplanner-legacy-test
```

Mở terminal khác để chạy smoke:

```bash
backend/.venv/bin/python scripts/smoke_http.py --allow-test-writes
```

```bash
cd frontend
E2E_CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run e2e
```

Trên máy chưa có Chrome theo đường dẫn này, cài Chromium bằng `npx playwright install chromium` rồi dùng `npm run e2e` không cần biến trên. Bộ E2E tạo tài khoản/dữ liệu thử riêng, chạy desktop/mobile và lưu ảnh vào `frontend/test-results`. Có thể đặt `E2E_API_BASE_URL` nếu API dùng cổng khác. Dùng backend local cho các lệnh này.

Để chạy ma trận browser trên Chromium, Firefox, WebKit và điện thoại, nên dùng D1/outbox riêng với hạn mức thử phù hợp. Dừng stack thường trước, chạy ở terminal 1 từ thư mục gốc:

```bash
backend/.venv/bin/python scripts/dev_local.py --test-state-dir /tmp/studyplanner-acceptance
```

Terminal 2:

```bash
cd frontend
npx playwright install chromium firefox webkit
E2E_CROSS_BROWSER=true E2E_OUTBOX_DIR=/tmp/studyplanner-acceptance/mail-outbox npm run e2e
```

Chế độ này dùng fallback Gemini, không gửi dữ liệu thử tới AI; giữ D1 thử ở `/tmp/studyplanner-acceptance/d1`. Nếu không có Chromium Playwright, thêm `E2E_CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'` trước `npm run e2e`. Ctrl+C terminal 1 dừng cả stack. Chạy lại lệnh thường để dùng dữ liệu của bạn. Hạn mức môi trường thường vẫn giữ nguyên.

Test luồng học đầy đủ cần preview database riêng. Dừng stack ở trên, chạy terminal 1:

```bash
LEARNING_CONTENT_PREVIEW=true backend/.venv/bin/python scripts/dev_local.py --test-state-dir /tmp/studyplanner-learning-live
```

Terminal 2 chạy test này trên đủ browser project:

```bash
cd frontend
E2E_CROSS_BROWSER=true E2E_LIVE_LEARNING=true E2E_OUTBOX_DIR=/tmp/studyplanner-learning-live/mail-outbox npm run e2e -- --grep 'real parent setup to student learning submission'
```

`E2E_LIVE_LEARNING` ở đây bật bài test tích hợp Study Player với D1 preview; nó không gọi Gemini. D1 và toàn bộ ghi dữ liệu thử nằm riêng trong `/tmp`.

## 6. Phạm vi nội dung

Hỗ trợ lớp 6–9, 11 mã môn/hoạt động, Ngoại ngữ 1 là **Tiếng Anh**, cùng các nhánh Tin học/Công nghệ/thể thao. Kho v2 có 456 bài/2.752 câu trên đủ 449 Topic; đây chưa phải toàn bộ bài học trong sách. Giáo dục địa phương chờ tài liệu tỉnh/thành; Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi đã chốt.

V2 giữ nội dung nền (gồm 392 bài Gemini ngày 10/10), thêm 32 quan hệ tiên quyết và biến thể exit cho cả 304 bài đánh giá. 152 bài hoạt động không chấm điểm học thuật. Phê duyệt local theo `reviews-v2.json` đúng hash/version dựa trên chỉ đạo của chủ dự án; chưa có thẩm định độc lập của giáo viên/chuyên gia. Xem [workflow nội dung](learning-content/README.md).

Gemini Tutor giải thích/gợi ý, góp ý theo rubric sau nộp, không tự đổi điểm/mastery. Học sinh vẫn học/nộp được từ nội dung tĩnh khi Gemini lỗi hoặc tắt.

## 6.1. Chạy và test phần học mới

`scripts/dev_local.py` tự áp dụng 36 migration và nhập pack `document/learning-content/packs/local-v2.json` vào D1 local. Mặc định nhập 456 bài có receipt hợp lệ. Đặt `LEARNING_CONTENT_PREVIEW=true` trong `.env` để chạy acceptance path với đủ 456 bài ở trạng thái draft preview, không publish. `.env` cũng có thể đặt `LEARNING_ENGINE_ENABLED`, `LEARNING_TUTOR_ENABLED`, `LEARNING_AUTHORING_ENABLED`. `--skip-learning-seed` bỏ nhập pack; dùng `--learning-pack <path> --learning-reviews <path>` để chọn pack/receipt khác. Pack khác phải có receipt khớp hash nếu preview tắt. Mặc định v2 dùng `reviews-v2.json`, không dùng receipt v1 cho hash mới. Bài đã có attempt hoặc published không được ghi đè dưới cùng version. Compose cũng mặc định dùng release đã duyệt; trong `.env.compose`, bật `LEARNING_CONTENT_PREVIEW=true` để chạy acceptance smoke cho preview.

Luồng thử rõ nhất: tạo học sinh **lớp 6**, chọn Toán, cho lịch rảnh nhiều ngày → tạo kế hoạch mới → cấp tài khoản học sinh → đăng nhập con → Bắt đầu học. Đọc required blocks, làm luyện tập và exit ticket, nộp → xem kết quả → phụ huynh xem báo cáo bằng chứng. Local mặc định nhập bản phát hành có receipt của chủ dự án; khi bật preview, nhãn `Bản xem trước` cho biết nội dung chưa phát hành. Owner approval không thay nghiệm thu chuyên môn của giáo viên. Các task tạo trước bản nâng cấp vẫn mở theo luồng cũ; phải tạo/tái tạo task pending mới để dùng Study Player.

Test tự động bằng dữ liệu riêng, terminal 1:

```bash
LEARNING_CONTENT_PREVIEW=true backend/.venv/bin/python scripts/dev_local.py --test-state-dir .local/learning-test
```

Terminal 2:

```bash
backend/.venv/bin/python scripts/smoke_learning.py
```

Script tạo hồ sơ giả, dùng đáp án từ pack kiểm thử local và archive hồ sơ khi xong; không phải cách học sinh lấy đáp án qua API. Lệnh trên bật preview vì acceptance script kiểm tra nội dung ở trạng thái preview. Stack `--test-state-dir` mặc định tắt Gemini để không tốn lượt khi hồi quy. Để xác minh **một lượt Tutor thật** với key trong `backend/.env`:

```bash
backend/.venv/bin/python scripts/smoke_learning.py --live-tutor --adapter-origin http://127.0.0.1:8787
```

Chỉ dùng Worker/D1 thử cho lệnh live. Script gọi Tutor Python thật với context/quota/cache D1; kết quả live này được ghi riêng, không làm API test-state có key. `SDK/key/model configured=true` chỉ xác nhận cấu hình; phải có `source: gemini` hoặc smoke live thành công để xác nhận API thật.

Kiểm tra storage an toàn bằng bản sao:

```bash
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-v2.json export-sql --preview --output /tmp/learning-preview.sql
backend/.venv/bin/python scripts/verify_learning_storage.py --pack-sql /tmp/learning-preview.sql
```

SQL chứa private answers; không đưa file này vào public frontend. Nội dung chưa hỗ trợ có trạng thái rõ trong trang Chương trình, không được planner xếp thành bài giả.

## 7. Đánh giá tự luận, luyện lại và thời gian

- **Giám sát & Báo cáo → Bằng chứng học tập → Chờ đánh giá · mọi tuần**: phụ huynh đọc bài/rubric, nhập điểm tiêu chí rồi lưu; hoặc ghi nhận xét và đề nghị luyện lại. Không có tự luận chờ đánh giá thì không hiện nút đánh giá.
- Học sinh đọc nhận xét ở kết quả, chọn **Luyện lại**, học/nộp attempt mới ngay trong cùng màn hình. Attempt trước và lịch sử review được giữ. Phần tự chấm đang chờ rubric không phải điểm toàn bài.
- Dashboard/báo cáo task giữ **thời gian completion gốc**. Bằng chứng học tập có **thời gian tương tác ước lượng của từng attempt**, gồm luyện thêm. Heartbeat mỗi 30 giây với grace đọc 90 giây; tab nền/idle/offline không được cộng vô hạn.
- **Thống kê sử dụng và hỗ trợ học tập** trong báo cáo bằng chứng hiển thị start/submit/review/hint/lỗi nội dung và Tutor success/fallback/latency theo dữ liệu được ghi, có nhãn phạm vi thống kê.
- **Chương trình học** giải thích prerequisite còn thiếu; chờ đánh giá hoặc tham gia hoạt động không được coi là đã nắm vững.

Contract/công thức/API: [LEARNING_CONTRACT.md](LEARNING_CONTRACT.md). Hướng dẫn nhánh chi tiết: [FULL_FLOW_TEST_GUIDE.md](FULL_FLOW_TEST_GUIDE.md).

## 8. Bằng chứng kiểm chứng local

Kết quả hiện hành ngày 17/10/2026 nằm trong [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md) và [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md), gồm Python/Worker/frontend, đủ browser matrix, D1 HTTP/load, migration/restore và Docker Compose thật. Bản audit 14/10 và các biên bản 04–10/10 là lịch sử, không thay bằng chứng phiên bản hiện tại.

Regression không gọi Gemini. Kiểm chứng provider riêng, một yêu cầu tổng hợp:

```bash
backend/.venv/bin/python scripts/smoke_gemini.py
backend/.venv/bin/python scripts/smoke_gemini.py --live
```

Lệnh đầu chỉ kiểm tra SDK/key/model; lệnh sau gọi Gemini và có thể dùng quota. `generated` cùng `fixed fields preserved: True` xác nhận enrichment của yêu cầu đó thành công; không phải chứng nhận mọi tính năng AI. Tutor/Authoring có mock và fallback test riêng.

Audit VoiceOver/NVDA thủ công chưa được xác minh trên máy này vì chưa có quyền Accessibility. Hosted CI, staging, D1 remote và production chưa được chạy trong lượt nghiệm thu local.

Trên macOS, nếu máy ngủ giữa vòng browser dài, có thể chạy `caffeinate -dimsu -t 1800 npm --prefix frontend run e2e`. Cờ giữ thức tạm gắn với lệnh test, giới hạn 30 phút; không đổi cài đặt nguồn lâu dài. Biến môi trường E2E vẫn cần khớp stack thử; trên Linux/CI dùng lệnh npm bình thường. Lượt nghiệm thu đã ghi nhận Idle Sleep làm ca 180 giây kéo dài hơn 15 phút; các lượt đó không được tính là pass.

Backup/restore local, chạy khi đã dừng các dịch vụ ghi dữ liệu:

```bash
backend/.venv/bin/python scripts/verify_d1_restore.py
# Hoặc state thử riêng:
backend/.venv/bin/python scripts/verify_d1_restore.py --persist-to /tmp/studyplanner-completion/d1
```

Script xuất D1 local rồi phục hồi vào bản sao tạm, so schema, row count, hash tất cả bảng và FK; không ghi đè nguồn. Nâng cấp nội dung nhập v2 theo version mới, không xóa `.wrangler/state` hay volume. Không đưa SQL backup/private answers lên frontend hoặc kho công khai.

Hồi quy dữ liệu đồng thời với Worker đang chạy: `backend/.venv/bin/python scripts/smoke_reliability.py --adapter-url http://127.0.0.1:8787`. Chỉ dùng state/tài khoản thử riêng; không gọi Gemini.
