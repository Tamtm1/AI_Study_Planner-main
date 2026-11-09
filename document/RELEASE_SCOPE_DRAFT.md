# Phạm vi bản phát hành lõi

Cập nhật **04/10/2026**. Đây là phạm vi code và nghiệm thu local; **chưa phát hành production**.

## Chức năng

- Phụ huynh đăng ký, quản lý hồ sơ và cấp/reset tài khoản học sinh. Hai vai trò đăng nhập riêng; refresh bằng cookie HttpOnly.
- Phụ huynh khôi phục mật khẩu qua link một lần và đổi mật khẩu trong hồ sơ; phiên/access cũ hết hiệu lực ngay. Local dùng email file, server cần SMTP.
- Cấu hình môn/nhánh theo trường, mục tiêu chung/từng môn, lịch trường/học thêm, giờ rảnh/nghỉ/ngủ và giới hạn học. Preview, tạo/tái tạo kế hoạch tuần; báo phần giờ chưa xếp được.
- Học sinh xem kế hoạch, lịch, Topic/hạn ôn; bắt đầu, hoàn thành hoặc bỏ qua phiên. Phản hồi cập nhật tiến độ một lần; phụ huynh xem báo cáo.
- Phiên bỏ lỡ có Học bù; phụ huynh dời phiên chưa bắt đầu trong tuần với đủ ràng buộc lịch. Planner dùng mức mục tiêu môn và ngày ôn thực tế; revision/trigger chặn ghi từ snapshot cũ và chồng giờ.
- Phụ huynh lưu trữ kế hoạch và xem lịch sử. Đổi nhánh/lớp giữ kết quả đã học.
- Learning Engine mở task mới thành Study Player có bài tĩnh, luyện tập, exit ticket, chấm phía server và evidence. Gemini Tutor hỗ trợ trong context của attempt; Authoring tạo draft qua schema/source validator. Lỗi/quota/key thiếu dùng fallback. Gemini không thay đáp án chuẩn/mastery; preview không được coi là đã phát hành.
- Dữ liệu chính: FastAPI → Worker riêng → D1. Có validation cấu hình staging/production, hạn mức đăng ký/đăng nhập/Gemini, readiness kiểm tra schema và log không chứa dữ liệu cá nhân.

## Nội dung

449 đơn vị ôn tập rộng lớp 6–9; Ngoại ngữ 1 là **Tiếng Anh**. Có 67 lựa chọn Tin học, Công nghệ và thể thao. Planner chỉ dùng phần chung + một nhánh đã chọn.

Đã ghi nguồn/trang/mục qua đối chiếu bằng Codex; **không phải nghiệm thu sư phạm của giáo viên hoặc bộ sách giáo khoa đầy đủ**. Thời lượng/thứ tự là ước tính; nội dung thực hành/đề tài cụ thể theo trường. Xem [kiểm kê](CURRICULUM_COVERAGE.md) và [biên bản](CURRICULUM_SOURCE_AUDIT.json).

Giáo dục địa phương khóa chọn chờ tỉnh/thành. Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi theo yêu cầu người dùng; UI/API chặn cả lựa chọn cũ và mới.

## Cổng còn mở trước phát hành

1. Chạy Docker Compose và toàn bộ CI trên phiên bản sẽ phát hành. Máy local hiện không có Docker; cấu hình/job đã có nhưng chưa có bằng chứng chạy container.
2. Chốt account/UUID D1 của riêng AI Study Planner và Render/Pages. Kiểm tra chỉ đọc 04/10/2026: hai account đăng nhập không chứa D1 tên/UUID theo cấu hình.
3. Xác minh/tạo đúng tài nguyên, cấu hình secrets/origins, backup và diễn tập restore **remote trên bản sao riêng**; dựng staging, UAT hai vai trò, cookie, Gemini thật/fallback và kiểm tra sau restart.
4. Qua staging mới triển khai production, bật cảnh báo/backup định kỳ và chạy smoke production. [Runbook](OPERATIONS_RUNBOOK.md) nêu trình tự/phục hồi.
5. Nghiệm thu theo trường nếu dùng chính thức trong lớp. Chủ dự án đã chấp thuận phạm vi/catalog 449 Topic; đây không phải review sư phạm độc lập.

Trạng thái Learning Engine local và các cổng nội dung được ghi riêng tại [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md). Chủ dự án đã duyệt đủ 456 unit theo hash, phủ 449/449 Topic. 403 receipt mới được tạo theo chỉ đạo duyệt hàng loạt ngày 10/10; trong đó 392 bài là nội dung do Gemini tạo. Owner approval không phải xác nhận độc lập của chuyên gia bộ môn, vì vậy vẫn cần nghiệm thu sư phạm trước khi triển khai sử dụng chính thức ở trường.

Trạng thái từng mốc và bằng chứng ở [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md).
