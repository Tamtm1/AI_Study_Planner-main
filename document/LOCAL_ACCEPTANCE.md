# Biên bản nghiệm thu các luồng local

Cập nhật **17/10/2026**. Phạm vi: React → FastAPI → Worker → D1 local. Không bao gồm deploy server.

## MVP legacy đã nghiệm thu

Ngày 04/10, luồng nền tảng auth, hồ sơ học sinh, cấu hình môn/lịch/mục tiêu, planner, task legacy, báo cáo và password recovery được kiểm tra.

| Kiểm tra baseline | Kết quả tại thời điểm đó |
|---|---|
| Python và Worker | 100 Python, 18 Worker passed |
| Playwright legacy | 20/20 lượt trên Chromium desktop/Android, Firefox desktop, WebKit desktop/iPhone; hai theme |
| Frontend lint/typecheck/build và Ruff | Qua |
| D1 catalog | 30 migration; 449 Topic, 67 nhánh; FK sạch |
| Backup/restore | Schema, row count và hash của 29 bảng khớp bản sao local |
| HTTP reliability | Hai complete đồng thời chỉ cập nhật tiến độ một lần; snapshot cũ trả 409; overlap rollback |

## Learning Engine sau audit 14/10

Kết quả hiện hành tại [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md) và [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md), cập nhật 17/10:

- Python **164**, Worker **45**, frontend unit **6** (3 clock + 3 session); Ruff/lint/typecheck/build qua.
- D1 HTTP/load **572 checks**, migration 0001–0036, v1→v2 import lặp/bảo toàn key và bài làm cũ.
- Backup/restore D1 thật: schema/count/hash **51 bảng** khớp; catalog **449 mappings/67 nhánh**, FK sạch.
- Docker Compose đã build/chạy container thật, readiness qua, recreate giữ dữ liệu và HTTP/load smoke qua.
- Browser matrix cuối **65/65 qua**, 15.6m, Chromium desktop/mobile, Firefox desktop, WebKit desktop/mobile; không skip. Lượt còn lỗi hoặc bị dừng không tính vào gate này. [Bản ghi và hash](verification/local-completion-20261017.json).
- Một Gemini enrichment live tổng hợp thành công (`generated`, fixed fields preserved True), không gửi dữ liệu học sinh; hồi quy thường không gọi AI thật.

## Cổng còn mở

VoiceOver/NVDA thủ công chưa xác minh do quyền Accessibility. Hosted CI chưa có kết quả trên commit phát hành trong lượt này. Deploy/remote/staging/SMTP tiếp tục ngoài phạm vi local đã chốt.

Pack v2 có 456 unit/2.752 câu/449 Topic, 32 prerequisite và bank exit cho đủ 304 bài đánh giá; 152 activity không chấm điểm học thuật. Receipt `reviews-v2.json` là standing owner approval đúng hash/version, không thay thẩm định chuyên môn độc lập nếu dùng chính thức trong trường.
