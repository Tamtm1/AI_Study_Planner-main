# Learning Engine — nghiệm thu local sau audit

Cập nhật **17/10/2026**, trên working tree hiện tại. React → FastAPI → Worker → D1 local; không dùng kết quả 10/10 thay cho code cuối. Chi tiết từng lỗi ở [COMPLETION_CHECKLIST.md](COMPLETION_CHECKLIST.md), [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md); contract tại [LEARNING_CONTRACT.md](LEARNING_CONTRACT.md).

## Kết quả hiện hành

| Kiểm tra | Kết quả 17/10 |
|---|---|
| Python backend | **164 passed**, 10,98 giây |
| Worker/D1 | **45 passed**, gồm scoring 2.955 biến thể, review/timing, rollback/concurrency/idempotency và đọc pending objective cũ |
| Frontend unit | **6 passed**, gồm 15 phút/blur/idle và refresh lỗi mạng một lần; HTTP 401/403/cancel không retry |
| Ruff, oxlint, TypeScript/Vite build | Qua trên source cuối |
| D1 HTTP/load | **572 checks qua**; hoàn thành 16 Math6 unit qua 6 tuần, activity, quyền/keys/resume/retry/concurrency/report |
| Browser toàn bộ | **65 passed**, 15.6m, 5 cấu hình/một worker, LIVE_LEARNING=true; không skip, không gọi Gemini |
| Storage/upgrade | 0001–0036; v1→v2 hai lần giữ private keys/version 1, 456 unit/760 version; giữ bài làm cũ và completion 30 phút; FK sạch |
| Backup/restore D1 local thật | **51 bảng** khớp schema/count/hash; 449 source mappings, 67 nhánh, FK qua |
| Docker Compose thật | Build/seed/migration/readiness qua; recreate cùng volume giữ hash users/students/plans/tasks/attempts; HTTP/load **572 checks qua** |
| Gemini provider riêng | Một yêu cầu tổng hợp enrichment: `generated`, model `gemini-3.5-flash-lite`, fixed fields preserved True; configured True |
| Hosted CI | Chưa chạy trên commit phát hành trong lượt này |
| VoiceOver/NVDA | Chưa xác minh thủ công vì quyền Accessibility chưa có |

Logs/screenshot/trace thử riêng: `/tmp/studyplanner-completion-20261017`. Đã lưu 8 ảnh từ lượt cuối, [bản ghi JSON](verification/local-completion-20261017.json) và [log tổng hợp](verification/local-completion-20261017/); không công khai SQL backup, đáp án private, cookie/token hoặc mail outbox.

## Theo phase

| Phase | Trạng thái kỹ thuật local |
|---|---|
| L0 | Contract/migration additive/quyền/transaction và tương thích dữ liệu cũ có regression |
| L1/L5 | 456 unit/449 Topic có receipt phù hợp; 304 academic v2/152 activity; 32 prerequisite; exit bank cho cả 304 academic unit |
| L2 | Study Player/autosave/resume/retry, event theo attempt và giữ focus khi autosave |
| L3 | Deterministic scoring/evidence-v2, review rubric có nguồn, prerequisite đủ evidence, planner v7 và preview chung |
| L4 | Tutor/Authoring/enrichment có mock/quota/fallback; live 17/10 xác nhận riêng enrichment, không coi cấu hình là toàn bộ AI đã chạy |
| L6 | UI giữ phong cách gốc, queue/modal review, analytics thật, keyboard/theme/responsive tự động; screen reader thủ công còn mở |
| L7 | Gate tự động local đã qua trên source cuối; screen reader thủ công và hosted CI chưa xác nhận |

## Dữ liệu và giới hạn

Version v1/receipt/attempt cũ được giữ. V2 có 741 template exit và 2.955 biến thể toàn pack; chọn ưu tiên chưa dùng và quay vòng hữu hạn, không hứa câu luôn mới. Đánh giá của phụ huynh/người hướng dẫn là nguồn provisional, không tự biến thành xác nhận chuyên môn hoặc điểm chính thức. Pending tự luận không dùng điểm riêng phần tự chấm để mở prerequisite.

Receipt v2 phản ánh standing approval thật của chủ dự án đúng hash/version, không giả reviewer. Nội dung nền gồm 392 bài Gemini từ lần authoring trước; chưa có review riêng từng bài/thẩm định độc lập của chuyên gia. Owner sign-off đủ cho phạm vi local đã chốt, không thay thẩm định nếu triển khai như chương trình học chính thức.

Thời gian là ước lượng tương tác; task/history giữ lần hoàn thành đầu, từng attempt có thời lượng riêng. Load result là mẫu kiểm tra cục bộ, không phải SLA hoặc chứng nhận chống gian lận.

## Các phần chưa xác minh

1. VoiceOver/NVDA thực tế: máy chưa có quyền Accessibility. Keyboard/DOM/contrast token không thay audit screen reader.
2. Hosted GitHub Actions trên commit được đẩy: đã cập nhật workflow nhưng chưa có kết quả chạy từ lượt local.
3. Staging/production/D1 remote/Render/Pages/SMTP: tiếp tục hoãn theo phạm vi người dùng; không deploy trong nhiệm vụ này.

Hướng dẫn chạy lại: [LOCAL_GUIDE.md](LOCAL_GUIDE.md), [FULL_FLOW_TEST_GUIDE.md](FULL_FLOW_TEST_GUIDE.md). Báo cáo audit 14/10 là lịch sử các lỗi đầu vào; trạng thái mới theo biên bản này.
