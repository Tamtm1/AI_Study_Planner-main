# Sửa lỗi modal, chọn nhánh và popup lưu trữ trong CI — 18/10/2026

**Cập nhật tiếp theo:** source đã có [bản sửa điều hướng mobile](CI_NAVIGATION_FIX_2026-10-18.md) sau log CI mới. Kết quả 75/75 bên dưới thuộc source của phiên sửa modal; xem manifest điều hướng để biết kiểm chứng của source hiện tại.

## Log được báo

Run GitHub Actions do người dùng gửi: **62 passed, 10 skipped, 3 failed** trong bước browser đầu. Các ca đăng ký mới đều qua. Ba lỗi nằm trong `parent-planner.spec.ts`:

1. Desktop Chromium không thấy ô chọn nhánh sau thao tác chọn Tin học.
2. Mobile WebKit báo popup lưu trữ chỉ có khoảng 98,46% diện tích nằm trong viewport; assertion yêu cầu 100%.
3. Mobile WebKit bị `.ant-modal-wrap` chặn khi bấm đổi theme sau thao tác đóng modal chủ đề.

Đối chiếu source cho thấy field nhánh chỉ xuất hiện sau khi GET variants hoàn tất; test chưa xác nhận môn đã chọn/response tương ứng. Test đóng modal cũng chưa xác nhận modal thực sự đóng. Log không có DOM/request timeline của ca Chromium nên chưa quy nguyên nhân duy nhất cho ca đó. Bản sửa xử lý cả lifecycle của modal và trạng thái tải nhánh, giữ kiểm tra dữ liệu thực tế.

## Thay đổi

- Form chọn môn dùng `afterOpenChange` để mở tương tác sau khi hiệu ứng mở modal kết thúc. Wrapper có `aria-busy`; nút đóng và các trường chưa sẵn sàng được disable trong giai đoạn mở.
- Field nhánh có trạng thái đang tải hoặc lỗi, không tạm biến mất trong lúc tải dữ liệu. Chặn lưu khi lookup chưa hoàn tất hoặc đang lỗi; nhánh vẫn tùy chọn sau khi tải thành công, quy tắc chỉ dùng Topic chung được giữ.
- Modal chủ đề và lịch sử cũng dùng lifecycle thật để nút đóng chỉ tương tác khi đã mở xong. Test xác nhận dialog và wrapper đã đóng trước khi thao tác trang.
- Popup lưu trữ rộng 360px, tối đa `calc(100vw - 32px)` để có khoảng trống hai bên. Nút xác nhận chờ hoàn tất hiệu ứng mở popup. Giữ nguyên assertion `toBeInViewport({ ratio: 1 })`, kiểm tra archive HTTP 200 và kết quả học cũ.
- Ca chọn nhánh cố ý giữ response GET variants bằng một promise gate. Kiểm tra field/loading và nút lưu đang disable, sau đó cho request thật đi tiếp; xác nhận HTTP 200, chọn nhánh từ catalog thật, kiểm tra POST lưu đúng ID và GET selections trả lại chính ID đó.
- Dùng role/text và kết quả API để xác nhận lựa chọn; không phụ thuộc tên CSS nội bộ của single Select. Giữ đủ assertion hai Topic thuộc nhánh và nội dung chỉnh sửa ảnh.

Không thay API contract, thuật toán planner, schema/migration, dữ liệu cũ hoặc tông màu khách hàng đã chọn. Không deploy.

## Kiểm chứng

- Lint, TypeScript/Vite build, chín frontend unit test và Ruff theo lệnh CI: **qua**.
- Ca chọn nhánh với API chậm: **5/5 cấu hình qua**, 41,8 giây.
- Hai ca toàn luồng trên desktop Chromium và Mobile WebKit đã qua trong lượt chẩn đoán; không tính lượt đó thành một bộ xanh vì assertion CSS của fixture nhánh còn lỗi và đã sửa.
- Lượt cuối: **75/75 E2E passed, 17,1 phút, không skip**, với `E2E_LIVE_LEARNING=true`, một worker, đủ 15 ca cho mỗi cấu hình: desktop/mobile Chromium, desktop Firefox, desktop/mobile WebKit. Cả ba ca từng lỗi trong log CI đều qua ở lượt này.

Bằng chứng: [ci-dialogs-20261018.json](verification/ci-dialogs-20261018.json), sáu log trong [verification/ci-dialogs-20261018](verification/ci-dialogs-20261018/). Bản ghi lưu commit nền, hash **380 tệp source** không đổi trong lượt cuối, hash artifact và kết quả cleanup. Các lượt chẩn đoán/khởi động bị dừng hoặc còn lỗi fixture được giữ riêng, không ghép thành bộ nghiệm thu xanh.

`E2E_LIVE_LEARNING=true` kiểm tra API và D1 thật của Learning Engine; E2E không gọi Gemini live. Các kiểm tra provider live/thẩm định nội dung/accessibility thủ công vẫn giữ phạm vi đã ghi trong báo cáo tổng.

Stack test có D1 riêng tại `/tmp/studyplanner-ci-dialogs-20261018`, frontend/API/Worker trên `5196/8032/8812`. Đã dừng supervisor và xác nhận ba cổng riêng đóng; giữ state D1 test. Dữ liệu và service local chính của người dùng được giữ nguyên.

Learning live tự sinh ảnh trong thư mục tài liệu. Đã giữ riêng 23 ảnh thay đổi tại `/tmp/studyplanner-ci-dialogs-20261018/generated-learning-ui` và khôi phục các ảnh đã theo dõi về bản trước lượt test; chi tiết nằm trong `cleanup.generated_screenshots` của manifest.

## Chạy lại

```bash
LEARNING_ENGINE_ENABLED=true LEARNING_CONTENT_PREVIEW=true \
backend/.venv/bin/python scripts/dev_local.py \
  --api-port 8032 --worker-port 8812 --frontend-port 5196 \
  --test-state-dir /tmp/studyplanner-ci-dialogs-20261018
```

Terminal khác:

```bash
E2E_BASE_URL=http://127.0.0.1:5196 \
E2E_API_BASE_URL=http://127.0.0.1:8032 \
E2E_OUTBOX_DIR=/tmp/studyplanner-ci-dialogs-20261018/mail-outbox \
E2E_CROSS_BROWSER=true E2E_LIVE_LEARNING=true \
npm --prefix frontend run e2e -- --workers=1
```

Hosted GitHub Actions vẫn cần chạy lại trên bản sửa. Kết quả macOS local không thay xác nhận runner Linux. Mười ca live learning được skip ở bước browser đầu của CI rồi chạy riêng ở bước tiếp theo; lần CI được báo đã dừng trước bước đó vì ba lỗi trên.
