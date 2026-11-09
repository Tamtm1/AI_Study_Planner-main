# Kiểm tra local trước push và sửa các lỗi CI — 18/10/2026

## Log được báo

Lượt CI mới: **66 passed, 10 skipped, 4 failed**, 38,9 phút. Các ca điều hướng mới đã qua. Lỗi còn lại nằm ở Tutor Firefox, luồng học/lưu trữ trên hai cấu hình WebKit và workspace Mobile WebKit.

- Tutor: assertion chưa thấy phản hồi fallback sau thao tác bấm khi drawer vừa mở; không có trace gốc để quy một nguyên nhân duy nhất. Bản sửa chốt lifecycle drawer và xác nhận request/response, không chỉ chờ nhãn.
- Kế hoạch: test gộp tạo tài khoản, cấu hình lịch, đổi theme nhiều trang, cấp tài khoản con, học/nộp bài, lưu trữ và báo cáo trong cùng ngân sách 120 giây. Hai ca WebKit chạm đúng giới hạn ở các bước cuối.
- Workspace: test gộp hai vai trò, nhiều ảnh light/dark, goal lifecycle, timer, báo cáo và recovery; hết 180 giây rồi thao tác cleanup gặp request context đã đóng.

## Thay đổi

1. Tutor chỉ mở tương tác sau `afterOpenChange`; vùng nội dung có `aria-busy`. Test đợi câu trả lời được autosave, xác nhận POST tutor, giữ response bằng promise gate để kiểm tra trạng thái đang xử lý, rồi xác nhận HTTP 200, nguồn fallback và nội dung thật. Đóng drawer xong mới đổi theme.
2. Tách test kế hoạch thành hai ca độc lập: phụ huynh cấu hình → con thấy đúng lịch; con nộp bài → phụ huynh lưu trữ/xem tiến độ. Giữ các assertion cũ, popup nằm hoàn toàn trong viewport và archive HTTP 200.
3. Tách workspace thành hai ca độc lập: trang/input/goal/recovery của phụ huynh; trang/skip/timer của học sinh và báo cáo theo tuần. Không tăng timeout toàn ca; các ca đều dùng mặc định **120 giây**.
4. Fixture gia đình có dữ liệu riêng theo từng test, seed qua API thật và cleanup ở teardown có ngân sách riêng. Cleanup không tiếp tục gọi API trong body đã hết thời gian.
5. Browser chạy frontend **production build + preview**. Kiểm tra tương phản đọc màu đã được trình duyệt phân giải thành RGB, giữ ngưỡng 4,5; hỗ trợ token CSS đã minify từ `#ffffff` sang `#fff`. Lỗi NaN này đã được phát hiện khi chuyển sang kiểm tra production trên Linux.
6. Action timeout mặc định 10 giây để xác định thao tác kẹt; JSON report, screenshot lỗi và trace được lưu. Ảnh learning live chuyển vào output của test, không ghi đè ảnh trong tài liệu.
7. Lượt đầy đủ phát hiện cấu hình runner đặt auth limit `1000`, vượt khoảng Worker chấp nhận `1..100` nên quay về mặc định 20 lần đăng ký. Runner đã sửa thành `100`, chỉ trong config test tạm. Regression chạy SQL thật xác nhận mặc định 20, override 100, giá trị 1000 vẫn bị giới hạn 20 và trả 429 sau khi hết quota. Không đổi guard/hạn mức production.
8. Lượt tiếp theo có 89/90 qua; trace Mobile WebKit ghi modal **Thêm học sinh** còn mở và không có POST `/students` sau thao tác bấm. Form này chưa có lifecycle guard. Bản sửa khóa form/nút gửi đến `afterOpenChange`, giữ nguyên validate/mutation; E2E đợi `aria-busy=false`, blur trường họ tên, xác nhận POST trả 201 với đúng tên và modal đóng trước khi kiểm tra dashboard/tải lại.
9. Cùng dạng lỗi mở modal xuất hiện ở **Dời phiên học** khi chạy lại Mobile WebKit. Đã đưa guard vào `components/ui/Modal.tsx` và dùng cho toàn bộ modal: reset trạng thái khi đổi `open`, chờ callback motion, khóa controls/nút gửi và custom footer trong lúc mở, giữ callback/disabled/style của caller. Không thêm phần tử DOM hay đổi màu/animation. Regression dời phiên xác nhận giờ mới, blur trường time, đợi POST reschedule trả 200 rồi mới kiểm tra modal đóng và lịch cập nhật.

Suite tăng từ **80 lên 90 ca** do chia hai test dài trên năm cấu hình; không bỏ các kiểm tra cũ. Lượt Linux đầy đủ bật Learning Engine thật từ đầu, chạy cả 10 ca trước đây được tách thành bước sau trong CI. Không gọi Gemini live.

## Một lệnh trước push

Cần Python 3 và Docker Desktop đang chạy. Từ thư mục gốc:

```bash
python3 scripts/check_local.py all
```

Lệnh này kiểm tra workflow bằng actionlint, build image Linux, chạy Ruff/oxlint, Python unit/integration, Worker tests, frontend unit, build và toàn bộ browser suite. Có thể bỏ `all` vì đây là chế độ mặc định. Không cần đưa `.env` hay credentials thật vào container.

Image cố định digest Node 24 và Python 3.11; browser được cài từ `package-lock.json`. Worker dùng config/secrets tạm, migrations chỉ có `--local`; D1/mail outbox riêng và không publish cổng ra host. Test xong dừng dịch vụ và xóa container test. Script giữ Mac thức trong thời gian chạy, rồi cho phép máy ngủ trở lại.

Giữ Docker Desktop chạy ở menu bar cho đến khi có kết quả cuối. Có thể đóng cửa sổ dashboard; chọn **Quit Docker Desktop** sẽ dừng container và ngắt bộ test. Hai lượt đầy đủ đầu ngày 18/10 đã bị ngắt theo cách này, không phải kết quả E2E thất bại và không được tính là nghiệm thu qua.

### Kiểm tra nhanh khi đang code

```bash
python3 scripts/check_local.py quick
```

Chế độ này dùng dependencies local đã cài, SQLite in-memory cho unit test; chạy lint, unit/integration và build, không chạy browser. Cờ preview/Tutor của E2E không được truyền sang unit test.

### Chạy một nhóm browser hoặc lặp một lỗi

```bash
python3 scripts/check_local.py linux --project mobile-webkit

python3 scripts/check_local.py linux --project desktop-firefox \
  --grep 'complete guided learning' --repeat 5

python3 scripts/check_local.py linux --project mobile-webkit \
  --grep 'student completes a lesson'
```

`linux` chạy browser, build và workflow lint; `all` thêm các gate unit/integration/lint trong cùng Linux image. Mặc định chạy một worker và **retries=0**. `--repeat` là lặp chủ động để phát hiện lỗi chập chờn.

Có thể thêm `--output /tmp/studyplanner-my-check` để chọn nơi lưu artifact. Mặc định dùng một thư mục tạm riêng và in đường dẫn khi kết thúc:

- `results.json`: kết quả từng ca, thời lượng, lỗi và đường dẫn attachment.
- `summary.json`: exit code, kiến trúc, thống kê và trạng thái dừng service.
- `tests/`: ảnh theo ca; screenshot/trace của những ca lỗi.
- Log khởi động có lọc secret chỉ được giữ khi lỗi; không sao chép database, answer-key SQL, cấu hình hoặc mail outbox.

Mở trace từ thư mục gốc sau khi đã cài frontend dependencies:

```bash
frontend/node_modules/.bin/playwright show-trace /duong-dan/trace.zip
```

## CI

- Python/Worker/D1 acceptance và Compose smoke được giữ.
- Năm cấu hình browser chạy trên **năm job độc lập**, mỗi job có D1 mới và dùng cùng `frontend/Dockerfile.e2e`/`scripts/run_e2e.py` với local. Mỗi job chạy toàn bộ ca của browser đó, bao gồm Learning Engine live API.
- Dependency/browser layers dùng Docker build cache. Mỗi job upload artifact riêng, kể cả khi thất bại.
- Giữ tên required check cũ bằng job tổng hợp `test`; check chỉ thành công khi backend, cả browser matrix và Compose đều thành công. Deploy vẫn yêu cầu check này và chỉ chạy bằng workflow dispatch với `deploy=true` như trước.
- Push/PR mới cùng ref hủy lượt cũ cùng loại event; không hủy các lượt workflow dispatch đang deploy.

Thời lượng hosted sau khi chia job chưa được đo. Local hiện chạy Linux **arm64** trong Docker trên Mac; GitHub runner chạy **amd64**. Cùng Dockerfile, digest image nền và lockfile giúp giảm khác biệt môi trường; vẫn cần xác nhận hosted CI và không cam kết tìm hết mọi lỗi chập chờn.

## Kết quả kiểm chứng

**Ma trận cuối: 90/90 qua**, không skip, không retry. Năm lượt browser riêng dùng cùng source cuối có guard modal chung; mỗi lượt chạy đủ 18 ca trên D1 mới như CI, tối đa hai container đồng thời, một Playwright worker/container.

| Cấu hình | Kết quả | Thời gian browser |
|---|---|---|
| Chromium desktop | 18/18 | 4,7 phút |
| Chromium mobile | 18/18 | 3,8 phút |
| Firefox desktop | 18/18 | 4,8 phút |
| WebKit desktop | 18/18 | 7,1 phút |
| WebKit mobile | 18/18 | 6,5 phút |

Quality gate Linux trên cùng source: **164 Python, 46 Worker, 9 frontend unit**; Ruff, oxlint (0 warning/error), TypeScript/production build và actionlint qua. Hash **391 tệp source/test/config** được đối chiếu không đổi sau toàn bộ ma trận; các tệp Modal/regression còn được đối chiếu trực tiếp trong image đang chạy. Các service test đã dừng sau từng lượt.

[Manifest kết quả](verification/ci-linux-20261018.json) lưu lệnh, stats, runtime, hash source/nội dung và hash **10 artifact** trong [thư mục log](verification/ci-linux-20261018/). Trace/ảnh/raw report nằm riêng dưới `/tmp/studyplanner-linux-ci-20261018/shared-matrix`; database, mail và secrets test không được sao chép vào tài liệu.

Các lượt chẩn đoán **61/90** (auth budget), **89/90** (modal thêm học sinh), Mobile WebKit **17/18** (modal dời phiên) và hai lượt bị dừng được giữ riêng. Ma trận 90 ca ở trên gồm năm lượt mới sau bản sửa cuối. Hosted GitHub Actions **chưa được xác nhận**; thời gian local arm64 này không phải thời gian hosted amd64. D1 load/restore và Compose vẫn tham chiếu gate riêng ngày 17/10; không chạy lại chúng trong đợt sửa CI này.
