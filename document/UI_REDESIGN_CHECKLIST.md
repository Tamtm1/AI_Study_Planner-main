# Checklist giao diện gốc — 17/10/2026

Thay checklist hướng redesign trước đây bằng phong cách khách hàng chọn tại `6f8914e`: xanh `#4361EE`, gradient xanh/tím, Inter. Bằng chứng hiện tại ở [UI_REDESIGN_REPORT.md](UI_REDESIGN_REPORT.md) và [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md).

## Đã triển khai và kiểm tra thành phần

- [x] Giữ token/hero/header/sidebar/card của thiết kế gốc; không reset thay đổi có sẵn.
- [x] Auth login/register/recovery và thông báo tài khoản học sinh do phụ huynh cấp.
- [x] Parent dashboard, goals, timetable, profile, setup môn/nhánh/lịch/giới hạn/mục tiêu/preview.
- [x] Student dashboard/study-plan/calendar/tasks/curriculum/profile.
- [x] Study Player, flashcard, câu hỏi, autosave/resume, tutor, kết quả, luyện lại.
- [x] Queue review mọi tuần, rubric modal, điểm tiêu chí/nhận xét/yêu cầu luyện lại.
- [x] Nhãn pending/automatic/parent-reviewed/participation tách rõ; không giả danh giáo viên hoặc Gemini.
- [x] Thời gian completion gốc và từng lượt luyện có nhãn đúng, biểu đồ giữ accessible label.
- [x] Dashboard semantic hook vẫn đối chiếu đúng bài planner xếp.
- [x] Menu/dropdown/time inputs, modal/drawer, tuần/deep-link/highlight và Pomodoro có test thật.
- [x] Keyboard/focus Study Player; giữ focus ô trả lời khi autosave; private key không vào payload trước nộp.
- [x] Theme/responsive/overflow và cặp token contrast trong ca đã kiểm tra; không khẳng định mọi pixel đạt WCAG.
- [x] Showcase route/API thật, seed/status/tài nguyên đúng, loại 404; ảnh theo test output.
- [x] Frontend lint và TypeScript/Vite build.

## Gate toàn bộ và giới hạn

- [x] Full matrix cuối **65/65 qua**, 15.6m, đủ 5 cấu hình; không skip.
- [ ] VoiceOver/NVDA thủ công — chưa xác minh vì quyền Accessibility chưa có.
- [ ] Hosted CI trên commit phát hành — chưa chạy trong lượt local này.

Không lấy dấu đã triển khai hoặc ảnh lịch sử làm chứng nhận tự động cho code cuối. Kết quả cuối có ngày/lệnh/artifact trong báo cáo nghiệm thu.
