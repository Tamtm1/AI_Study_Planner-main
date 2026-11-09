# Sửa đồng bộ test WebKit và chẩn đoán CI — 31/10/2026

## Log được báo

- Desktop WebKit: 17/18 qua; ca hai lượt học liên tiếp không tìm thấy radio `Kết quả 22` sau khi bấm tiếp từ bài luyện.
- Mobile WebKit: 17/18 qua; modal thêm lịch Thứ Ba vẫn mở sau thao tác lưu.
- Job tổng hợp in dòng đầu `test "$BACKEND_RESULT" = success` rồi kết thúc với mã 1. Dòng đầu không xác định lệnh nào trong ba điều kiện thực sự thất bại.

Log không kèm trace/DOM nên chưa xác nhận nguyên nhân duy nhất của hai lỗi. Source có autosave 650 ms, nút điều hướng khóa khi đang lưu; lần thêm lịch thứ hai chưa có bước blur/xác nhận input giờ như lần đầu.

## Bản sửa

- Ca hai lượt học đợi `Đã đồng bộ` sau nhập đáp án trước khi chuyển bước, xác nhận heading bước kiểm tra. Giữ kiểm tra hai attempt, mất phản hồi submit và retry cùng event.
- Hai lần thêm lịch dùng chung thủ tục chờ modal mở xong, điền/blur và xác nhận giờ, kiểm tra POST lưu thành công và payload đúng ngày/giờ trước khi xác nhận modal đóng. Giữ kiểm tra lịch Thứ Ba trên giao diện.
- Job tổng hợp in đủ ba trạng thái, phát annotation chỉ rõ nhóm lỗi, vẫn thất bại nếu bất kỳ nhóm nào không thành công.
- Không tăng timeout, không bật retry tự động hoặc bỏ ca kiểm tra.

## Kiểm chứng

- Frontend lint, TypeScript/production build và 9 unit test: qua trên Windows.
- Ca hai lượt học trên production preview: **6/6 qua**, gồm Desktop WebKit 3 lượt và Mobile WebKit 3 lượt, một worker, không retry; tổng 4,7 phút. Dùng `E2E_CROSS_BROWSER=true`, `E2E_SERVER_MODE=preview` và `--grep "submit two consecutive" --project desktop-webkit --project mobile-webkit --repeat-each 3 --retries 0 --workers 1`. Đây là kiểm tra UI với HTTP mock của spec, không thay thế kiểm tra D1 thật.
- YAML workflow đọc được; script tổng hợp được chạy bằng Git Bash với 64 tổ hợp success/failure/cancelled/skipped: chỉ tổ hợp ba success trả mã 0.
- Playwright nạp được ba ca parent-planner cho Mobile WebKit.

Môi trường này không có Docker; chưa kiểm chứng lại toàn bộ Linux/D1 hoặc hosted GitHub Actions. Ca phụ huynh thêm lịch cần được xác nhận lại bằng job browser thật. Lệnh Linux tương ứng:

```powershell
python scripts/check_local.py linux --project desktop-webkit --grep "submit two consecutive" --repeat 3
python scripts/check_local.py linux --project mobile-webkit --grep "parent configures a weekly plan" --repeat 3
```
