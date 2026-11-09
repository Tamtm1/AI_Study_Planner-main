# Báo cáo giao diện — giữ thiết kế gốc khách hàng

Cập nhật **17/10/2026**. Tham chiếu phong cách: commit `6f8914efcf121d9254c91d073a4bdfec2ef75bfe`. Báo cáo này thay các kết luận nghiệm thu ngày 14/10 vốn không còn khớp code và test. Kết quả nghiệm thu code cuối được ghi tại [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md).

## Thiết kế được giữ

| Thành phần | Phong cách hiện tại |
|---|---|
| Primary | `#4361EE`, hover `#3751D4` |
| Gradient thương hiệu | Xanh `#4361EE` → tím `#7209B7`; hero xanh → `#3A0CA3` |
| Typography | Inter, font Tiếng Việt có trong repository |
| Layout | Header ngang, sidebar dưới header, nội dung/card có khoảng cách và giới hạn chiều rộng |
| Light | Canvas `#F8FAFC`, bề mặt trắng, chữ/border theo token |
| Dark | Canvas `#0B0F19`, header/sidebar `#0F172A`, card `#1E293B` |
| Mobile | Menu đóng/mở, điều khiển chọn tab, lịch và danh sách có bố cục theo viewport |
| Học tương tác | Study Player, bước học, flashcard, tutor, kết quả và review rubric dùng cùng token |

Các thay đổi thiết kế có sẵn trong working tree được giữ; không reset/checkout về commit cũ. Auth dùng hero gradient/badge C2SE.20; dashboard giữ hero/card thống kê; Kanban giữ màu trạng thái. Không phục hồi role switch hoặc mock logic của bản thiết kế cũ.

## Cập nhật UI đi kèm audit A1–A12

- Dashboard học sinh có nội dung bài tiếp theo thật và `data-testid="next-session-summary"`; E2E vẫn đối chiếu đúng tiêu đề planner đã tạo.
- Dashboard/auth/sidebar không gắn nhãn Gemini/SM-2 cho nội dung rule. Tutor chỉ gắn nguồn/model khi có metadata của phản hồi đó; fallback có nhãn riêng.
- Kết quả chờ tự luận tách điểm tự chấm khỏi điểm toàn bài. Phụ huynh có hàng đợi mọi tuần, modal rubric, điểm từng tiêu chí/nhận xét và yêu cầu luyện lại; học sinh thấy nhận xét ở lượt cũ và tạo lượt mới.
- Màn báo cáo hiển thị thời gian completion gốc, thời gian từng attempt và luyện thêm riêng. Biểu đồ ghi rõ phạm vi dữ liệu, không coi thời lượng là bằng chứng tập trung tuyệt đối.
- Preview phân biệt giờ rảnh lý thuyết và bài/phút thực tế có thể xếp. Curriculum có giải thích prerequisite còn thiếu.
- Điều hướng tới task được tô nổi dùng cuộn tức thì, tránh cuộn tiếp trong khi mở menu ở Firefox. Assertion menu hiển thị được giữ trước thao tác bỏ phiên. Danh sách môn/nhánh nhỏ dùng render thường để lựa chọn ổn định trên Firefox.

## Phạm vi màn hình kiểm tra

Auth/login/register/recovery; parent dashboard/goals/timetable/monitor/profile; thiết lập môn/nhánh/lịch/giới hạn/mục tiêu/preview/kế hoạch; cấp/reset tài khoản con; student dashboard/study-plan/calendar/tasks/curriculum/profile; danh sách/Kanban, Pomodoro, Study Player/tutor/kết quả và modal rubric.

Showcase seed qua API thật, kiểm tra status/tài nguyên, URL/heading cụ thể và loại trừ 404. Ảnh được lưu dưới output của test; không dùng ảnh lịch sử để khẳng định code hiện tại đã qua.

## Kiểm chứng và giới hạn

- Frontend lint/TypeScript/Vite build đã qua. Matrix cuối **65/65 qua**, 15.6m, Chromium desktop/mobile, Firefox desktop và WebKit desktop/mobile; [bản ghi](verification/local-completion-20261017.json).
- Keyboard Study Player kiểm tra focus, radio, flashcard, chuyển bước và nộp bài; workspace kiểm tra theme, modal/form/calendar/page overflow; review thử cả hai vai trò và cả hai theme.
- Phép đo contrast tự động kiểm tra cặp token chữ phụ/bề mặt ≥4,5:1 trong ca parent planner. Đây không phải audit toàn bộ WCAG hoặc mọi pixel/thành phần.
- Screenshot modal rubric dùng viewport theo CSS pixel để nhìn đúng overlay/điều khiển; full-page dùng cho trang dài. Đã lưu 8 ảnh từ lượt cuối tại [completion-20261017](screenshots/completion-20261017/); modal đã hiện đầy đủ trước khi chụp.
- **VoiceOver/NVDA thủ công chưa xác minh**: kiểm tra môi trường macOS chưa có quyền Accessibility để điều khiển VoiceOver. Không coi keyboard/DOM test là screen-reader audit.
- Hosted CI và cloud chưa chạy trong lượt local này. Không tuyên bố mọi viewport hoặc khả năng truy cập đã đạt chỉ vì một vài ảnh đẹp.

Chạy lại theo [LOCAL_GUIDE.md](LOCAL_GUIDE.md), [FULL_FLOW_TEST_GUIDE.md](FULL_FLOW_TEST_GUIDE.md). Chi tiết review/thời gian/thuật toán tại [LEARNING_CONTRACT.md](LEARNING_CONTRACT.md).
