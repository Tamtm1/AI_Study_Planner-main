# Điều hướng mobile trong CI — 18/10/2026

## Lỗi được báo và giới hạn chẩn đoán

Lượt GitHub Actions người dùng gửi có **64 passed, 10 skipped, 1 failed**: ca `parent configures a plan, student completes a lesson, and parent sees progress` trên Mobile WebKit hết ngân sách 120 giây khi bấm lựa chọn **Xem trước giờ học**. Dropdown AntD đã xuất hiện nhưng thao tác còn chờ phần tử visible/enabled/stable. Điểm lỗi nằm sau khi đóng context học sinh và quay lại trang phụ huynh.

Không có trace của chính lượt CI này. Hai lượt tái hiện trước bản sửa trên macOS đều qua (**40,3 và 39,3 giây**); chưa chứng minh được một nguyên nhân duy nhất trên runner Linux. Log này không cho thấy lỗi D1 hoặc Gemini. Bản sửa loại bỏ popup JavaScript khỏi thao tác đang lỗi và làm rõ việc chuyển về cửa sổ phụ huynh.

## Bản sửa

- Thêm `MobileTabSelect` dùng `<select>` của trình duyệt cho **Phần thiết lập** và **Loại lịch**, tại trang thiết lập học sinh và thời khóa biểu. Lựa chọn gọi lại đúng handler/state cũ; tab desktop và các form chọn môn/nhánh giữ nguyên.
- Giữ token màu xanh/tím, font, theme của dự án. Control cao tối thiểu 44px, chữ 16px, có focus ring bàn phím và màu popup theo theme.
- Test chuyển về tab phụ huynh bằng `bringToFront()` sau khi đóng context học sinh, xác nhận trang visible trước khi xem lại kế hoạch.
- Helper điều hướng chọn theo nhãn, xác nhận lựa chọn và **tabpanel thật** đang hiện. Bước quay lại kế hoạch còn đối chiếu `tab=preview`; mỗi thao tác điều hướng có tên step và thời hạn 10 giây.
- Icon trang thời khóa biểu là trang trí: bỏ nhãn tiếng Anh tự sinh để tên tab/panel phản ánh đúng nhãn tiếng Việt, kể cả khi thanh tab desktop bị ẩn trên mobile.
- Thêm regression cho đủ năm mục thiết lập, bốn loại lịch trên cả hai trang, quay lại từ cửa sổ khác, light/dark, reload, giữ query parameter, resize mobile/desktop, focus bàn phím và kiểm tra tràn ngang.
- CI dùng reporter `list` cho hai bước browser để log có tên và thời lượng từng ca.

Giữ giới hạn toàn ca 120 giây, kiểm tra archive HTTP 200 và popup nằm 100% trong viewport. Không thêm retry hoặc skip để làm xanh test. Không đổi API, schema, thuật toán, dữ liệu chính hoặc `.env`; không deploy.

## Kiểm chứng

- Regression điều hướng mới: **5/5 cấu hình qua**, 1,3 phút; light/dark, chuyển cửa sổ, reload, query parameter, resize và focus bàn phím.
- Frontend lint, TypeScript/Vite build, **9 unit test**, Ruff theo lệnh CI: **qua** trên source cuối.
- Luồng liên quan trong `parent-planner.spec.ts` và `workspace-ui.spec.ts`: **15/15 qua**, 7,5 phút; ba ca trên mỗi cấu hình. Gồm chọn nhánh với API chậm, lưu lịch gắn môn, tạo kế hoạch, học/nộp bài, phụ huynh xem báo cáo/lưu trữ và phục hồi tài khoản.
- Ca Mobile WebKit từng lỗi qua trong **34,3 giây**, giữ timeout toàn ca 120 giây. Kiểm tra archive HTTP 200, kết quả bài cũ và popup nằm hoàn toàn trong viewport đều qua.

Hai lượt xanh kiểm tra **20 ca khác nhau** trên desktop/mobile Chromium, desktop Firefox và desktop/mobile WebKit, mỗi lượt dùng một worker, không skip. Không cộng các lượt chẩn đoán bị dừng hoặc assertion còn lỗi vào kết quả này.

Bằng chứng: [ci-navigation-20261018.json](verification/ci-navigation-20261018.json), tám log trong [ci-navigation-20261018](verification/ci-navigation-20261018/). Manifest lưu commit nền, hash **383 tệp source**, hash artifact và cleanup. Source không đổi trong lượt 15 ca cuối; các kiểm tra Python/Worker/Docker trước đây không được mô tả thành đã chạy lại lần này.

Lần này kiểm tra phạm vi điều hướng và các luồng bị ảnh hưởng; không coi lượt full suite 75 ca trước đó là nghiệm thu đầy đủ của source mới. Sau khi bổ sung regression, toàn suite định nghĩa 80 ca. Hosted GitHub Actions trên bản sửa vẫn chưa xác minh. Docker daemon hiện không chạy nên không có lượt WebKit Linux tại máy này.

Stack kiểm thử riêng: frontend **5197**, API **8033**, Worker **8813**, state `/tmp/studyplanner-ci-navigation-20261018`. Đã dừng đúng supervisor của stack test và xác nhận ba cổng riêng đóng; giữ state D1 test. API chính trên cổng 8000 vẫn chạy; không chạy test vào D1 local chính.

## Chạy lại

Terminal thứ nhất:

```bash
LEARNING_ENGINE_ENABLED=true LEARNING_CONTENT_PREVIEW=true \
LEARNING_TUTOR_ENABLED=true LEARNING_AUTHORING_ENABLED=true \
backend/.venv/bin/python scripts/dev_local.py \
  --api-port 8033 --worker-port 8813 --frontend-port 5197 \
  --test-state-dir /tmp/studyplanner-ci-navigation-20261018
```

Sau khi terminal báo `StudyPlanner ready`, terminal thứ hai:

```bash
E2E_BASE_URL=http://127.0.0.1:5197 \
E2E_API_BASE_URL=http://127.0.0.1:8033 \
E2E_OUTBOX_DIR=/tmp/studyplanner-ci-navigation-20261018/mail-outbox \
E2E_CROSS_BROWSER=true E2E_LIVE_LEARNING=true \
npm --prefix frontend run e2e -- --workers=1 --reporter=list
```

Chạy riêng lỗi được báo bằng cách thêm `e2e/parent-planner.spec.ts --project=mobile-webkit --grep 'parent configures a plan'`. Ca mới nằm trong `e2e/setup-navigation.spec.ts`. `E2E_LIVE_LEARNING=true` dùng API/D1 thật của Learning Engine, không gọi Gemini live.
