# Mẫu giao diện cũ

Các component ở đây dùng `mockStore` và dữ liệu giả của giao diện trước khi nối D1. Chúng được chuyển ra ngoài `src` ngày 27/09/2026 sau khi kiểm tra đồ thị import từ `src/main.tsx`: không có file nào trong nhóm này nằm trên đường chạy của ứng dụng hiện tại.

Thư mục này chỉ để tham khảo thiết kế. Các import `@/mock/...` bên trong chưa được chuyển đổi thành API thật; không đưa trực tiếp trở lại `src` hoặc bundle phát hành. Nếu cần một ý tưởng giao diện, tạo component mới trong `src` dùng API và quyền truy cập hiện tại.

`components/ai/AiChatDrawer.tsx` và `components/feedback/NotificationDrawer.tsx` được chuyển vào đây ngày 04/10/2026. Chúng là mẫu chat/thông báo giả, không có trong ứng dụng chạy thật. Nếu mở rộng Tutor hoặc thông báo, cần API và tiêu chí nghiệm thu riêng.
