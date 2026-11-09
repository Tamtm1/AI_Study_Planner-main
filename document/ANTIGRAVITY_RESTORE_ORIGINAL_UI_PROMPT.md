# Antigravity — đưa giao diện về thiết kế gốc của khách hàng

Đã đối chiếu lịch sử Git ngày 14/10/2026:

- `1e1a447`: first commit, đã có giao diện và màu chủ đạo `#4361ee`.
- `6f8914efcf121d9254c91d073a4bdfec2ef75bfe`: bản ngay trước commit `b0f31b5` (`Implement mvp`), dùng làm tham chiếu giao diện trước đợt triển khai MVP.
- Source của layout, theme, auth và component dashboard cũ còn đầy đủ trong commit này. Một số component đã bị xóa/thay thế ở bản hiện tại nhưng vẫn đọc được bằng `git show`.
- `frontend/src/assets/hero.png` hiện tại có cùng Git blob hash với bản `6f8914e`.
- Bản cũ có mock store, số liệu hardcode và công cụ đổi role demo; chỉ dùng nó làm tham chiếu thiết kế.

Copy phần bên dưới vào Antigravity. Yêu cầu này thay thế hướng tự do chọn phong cách/màu mới trong prompt redesign trước đó.

---

Hãy đưa toàn bộ giao diện AI Study Planner về đúng phong cách thiết kế gốc mà khách hàng muốn, đồng thời giữ nguyên chức năng đang chạy.

**Nguồn tham chiếu:** commit `6f8914efcf121d9254c91d073a4bdfec2ef75bfe`, ngay trước commit `Implement mvp`. Bản đầu tiên `1e1a447` cũng còn trong Git nếu cần đối chiếu. Đọc source cũ bằng `git show`, không checkout/reset/restore toàn bộ frontend về commit cũ. Kiểm tra và bảo toàn thay đổi chưa commit trước khi sửa.

Đọc trước các file sau tại commit tham chiếu:

```bash
git show 6f8914e:frontend/src/styles/globals.css
git show 6f8914e:frontend/src/lib/antd.ts
git show 6f8914e:frontend/src/components/layout/MainLayout.tsx
git show 6f8914e:frontend/src/components/layout/AppHeader.tsx
git show 6f8914e:frontend/src/components/layout/AppSidebar.tsx
git show 6f8914e:frontend/src/features/auth/components/AuthHeroSection.tsx
git show 6f8914e:frontend/src/features/student/dashboard/StudentHeroBanner.tsx
git show 6f8914e:frontend/src/pages/student/DashboardPage.tsx
git show 6f8914e:frontend/src/pages/parent/DashboardPage.tsx
```

Lần theo các component được import trong dashboard và các page cũ để lấy cả bố cục, card, biểu đồ, bảng, lịch, typography và style nút. Nhiều style cũ nằm inline trong TSX; chỉ đọc CSS là chưa đủ.

**Nhận diện cần bám theo:**

- Màu chính `#4361EE`, hover `#3751D4`.
- Gradient thương hiệu `#4361EE → #7209B7`; hero `#4361EE → #3A0CA3`.
- Light: nền `#F8FAFC`, card/header/sidebar trắng, chữ chính `#1E293B`, viền `#E2E8F0`.
- Dark: nền `#0B0F19`, header/sidebar `#0F172A`, card `#1E293B`, chữ sáng.
- Font Inter, card bo góc vừa phải, shadow nhẹ, icon và bố cục dashboard theo bản gốc.
- Header ngang phía trên; sidebar bên dưới header; auth chia hai vùng giới thiệu và form; dashboard có hero, KPI và các vùng nội dung/biểu đồ như source tham chiếu.

Khách hàng muốn nhận ra giao diện gốc. Hãy phục hồi nhận diện, bố cục và cách trình bày của bản đó; không tự đổi sang một phong cách mới. Có thể cải thiện khoảng cách, độ tương phản, khả năng đọc và responsive; không mang lại các lỗi chữ chìm, form trộn light/dark hay tràn ngang của bản cũ.

Áp dụng cho **tất cả màn hiện tại**, gồm đăng nhập/đăng ký/khôi phục tài khoản, phụ huynh, học sinh, thiết lập kế hoạch, lịch, mục tiêu, báo cáo, chương trình học, profile, Study Player, tutor và mọi modal/drawer/loading/empty/error. Các màn mới chưa có trong bản gốc phải dùng cùng hệ thiết kế. Study Player vẫn giữ layout tập trung riêng của luồng hiện tại.

**Ràng buộc:**

1. Chỉ sửa phần trình bày frontend. Giữ backend, API, D1, auth/phân quyền, route/query parameter, validation, query/mutation và logic nghiệp vụ hiện tại.
2. Giữ toàn bộ flow học, autosave, resume/offline, session lock, điều kiện chuyển bước, nộp/chấm bài và Gemini. Không copy hook, auth store, API hoặc mock store cũ vào bản hiện tại.
3. Không phục hồi role switch demo, reset mock, streak/điểm/thông báo giả, chat giả hoặc số liệu hardcode. Lấy hình thức của card/biểu đồ cũ rồi gắn dữ liệu thật; phần không có dữ liệu tương ứng phải dùng chỉ số thật phù hợp hoặc không hiển thị.
4. Không làm mất chức năng mới để giống screenshot cũ. Giữ accessible label/ID/test hook và event handler; tránh remount làm mất dữ liệu đang nhập/học.
5. Giữ thư viện hiện tại, chuyển style cũ sang API Ant Design hiện hành. Giữ font local đã có; không cần quay lại cách tải font hoặc dependency của bản cũ.

Triển khai trực tiếp toàn bộ giao diện. Sau khi sửa, mở trình duyệt kiểm tra desktop/mobile, light/dark; đối chiếu thiết kế với source tham chiếu, chạy lint/build và các test E2E hiện có. Không bỏ hoặc giảm test để che lỗi. Bàn giao ảnh các màn chính và kết quả kiểm tra thực tế.
