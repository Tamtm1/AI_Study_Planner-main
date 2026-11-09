# Prompt cho Antigravity — thiết kế lại toàn bộ giao diện StudyPlanner

Copy toàn bộ nội dung từ dòng bên dưới vào Antigravity khi đang mở đúng repository `AI_Study_Planner`. Prompt này yêu cầu triển khai giao diện, không chỉ lập kế hoạch hoặc tạo mockup.

---

Bạn là Senior Product Designer, UI/UX Engineer và Frontend Engineer chịu trách nhiệm thiết kế lại **toàn bộ giao diện đang hoạt động** của dự án này thành một sản phẩm học tập hiện đại, đẹp, dễ dùng và nhất quán.

Hãy đọc code thực tế, tự đưa ra quyết định thiết kế và triển khai đến khi hoàn thành toàn bộ phạm vi bên dưới. Không dừng sau dashboard, trang đăng nhập, design system hoặc bản demo. Không yêu cầu người dùng duyệt lại các quyết định thị giác thông thường. Giữ nguyên chức năng, dữ liệu và luồng nghiệp vụ hiện có.

## 1. Bối cảnh và mục tiêu

- Dự án: **AI Study Planner / StudyPlanner**, ứng dụng lập kế hoạch và học tập dành cho học sinh THCS lớp 6–9 tại Việt Nam.
- Hai nhóm sử dụng: **phụ huynh** thiết lập, quản lý và theo dõi việc học; **học sinh** xem kế hoạch, học bài tương tác, làm bài và xem kết quả.
- Backend đang dùng FastAPI kết nối Cloudflare D1 qua Worker adapter. Gemini hỗ trợ những tác vụ AI đã được backend triển khai. Giao diện phải phản ánh dữ liệu thực tế và nguồn phản hồi thật.
- Người dùng không hài lòng với giao diện hiện tại. Cần thiết kế lại bố cục, phân cấp thông tin, typography, màu sắc, thành phần, trạng thái, responsive và trải nghiệm thao tác; không coi việc đổi màu hoặc tăng bo góc là đã hoàn thành.
- Mục tiêu trải nghiệm: phụ huynh dễ biết con đang học thế nào và cần thiết lập gì; học sinh dễ biết nên học bài nào tiếp theo, thao tác học tự nhiên và đọc nội dung thoải mái.
- Phạm vi là hoàn thiện giao diện chạy local. Không triển khai production trong nhiệm vụ này.

## 2. Đọc repository trước khi sửa

1. Xác nhận repository đang mở là `AI_Study_Planner`. Kiểm tra `git status` và hướng dẫn `AGENTS.md` nếu có. Giữ nguyên thay đổi có sẵn của người dùng.
2. Đọc `frontend/src/router/index.tsx` và `frontend/src/router/routes.ts`. Router thực tế quyết định phạm vi; không chỉ dựa vào route constants, tài liệu cũ hoặc những thư mục archive.
3. Đọc `frontend/package.json`, `frontend/src/App.tsx`, `frontend/src/lib/antd.ts`, `frontend/src/features/theme/themeStore.ts`, toàn bộ các file trong `frontend/src/styles/` và CSS auth.
4. Đọc các page, layout, shared component và feature component đang được import. Lần theo các modal/drawer/tab/form/trạng thái để không bỏ sót giao diện bên trong.
5. Đọc các file `frontend/e2e/*.spec.ts` và `frontend/playwright.config.ts` để nhận diện contract hành vi, accessible name, selector và browser matrix cần giữ.
6. Đọc `document/LOCAL_GUIDE.md`, `document/FULL_FLOW_TEST_GUIDE.md`, `document/LEARNING_PRODUCT_PLAN.md`, `document/LEARNING_ACCEPTANCE.md` để hiểu luồng; đối chiếu bằng code hiện tại nếu tài liệu khác thực tế.
7. Chạy ứng dụng và quan sát màn hiện tại với tài khoản phụ huynh và học sinh trong hai browser context độc lập. Không chỉ xem source rồi tự đoán giao diện.
8. Lập checklist route → tab/overlay → trạng thái → viewport → theme. Ghi vào `document/UI_REDESIGN_CHECKLIST.md`, rồi bắt đầu triển khai ngay.

Hiện có **18 màn hình đang được router phục vụ**: 4 màn auth, 6 màn phụ huynh, 7 màn học sinh và 404. `/` là điều hướng theo phiên đăng nhập. Các constants `/admin/*` và `/parent/extra-classes` hiện chưa được mount; không tự tạo màn quản trị, vai trò hoặc route mới cho chúng. Lớp học thêm được quản lý bên trong giao diện lịch hiện có.

## 3. Ranh giới thay đổi: chỉ thiết kế lại phần trình bày

### Được thay đổi

- JSX trình bày, bố cục, CSS, design token, Ant Design theme, responsive, spacing, typography, icon, trạng thái hover/focus và animation nhẹ.
- Tách phần trình bày thành component nhỏ, có props rõ ràng; tái sử dụng component để các màn đồng nhất.
- Cải thiện mô tả/hướng dẫn thuần giao diện khi giữ đúng ý nghĩa nghiệp vụ và contract kiểm thử.
- Thêm asset SVG/CSS trang trí, biểu đồ minh họa phi dữ liệu hoặc illustration nhẹ. Asset trang trí phải phân biệt được với số liệu sản phẩm.
- Trạng thái UI thuần trình bày như disclosure hoặc drawer, miễn là không thay đổi quy tắc thao tác và không mất state đang nhập.

### Phải giữ nguyên

- Toàn bộ backend, Cloudflare Worker/D1, schema, migration, nội dung học, pack, rubric, đáp án, receipt, Gemini prompt và cấu hình triển khai.
- API endpoint, method, payload, response mapping, role, ownership, validation nghiệp vụ và cách tính số liệu.
- Router, quyền truy cập, redirect, URL parameter, query parameter và deep link.
- Auth bootstrap, cookie/refresh flow, access token trong memory, đăng xuất và đồng bộ phiên giữa các tab. Không chuyển token sang localStorage.
- Các API module, business hook, query key, query invalidation, mutation callback, retry, idempotency, revision và cách phục hồi trạng thái.
- Field name/id/type, default value, giới hạn min/max, validator, disabled/loading và submit behavior của form. Không đổi input ngày/giờ hoặc numeric thành widget có cách serialize khác.
- Điều kiện hiển thị CTA, quyền thao tác, cảnh báo và bước xác nhận trước hành động xóa/lưu trữ/tái tạo/bỏ qua.
- Logic chọn học sinh, chọn tuần, hiển thị lịch sử, đổi nhánh chương trình và quy tắc làm bài.

Không sửa `backend/`, `cloudflare/`, migration, `.env`, `.dev.vars`, GitHub Actions, `render.yaml`, script chạy local hoặc dữ liệu học chỉ để làm giao diện đẹp hơn. Không in secret/key ra output. Không hardcode số liệu, tạo progress giả, gửi thêm request AI hoặc thêm endpoint để lấp chỗ trống của thiết kế.

Các page hiện có một số logic ngay trong file TSX. Khi sửa những file này, giữ nguyên phần query/mutation/effect và điều kiện nghiệp vụ; chỉ thay phần trình bày. Tránh thêm `key` hoặc conditional mount khiến form, timer, tutor conversation hay bài làm đang nhập bị reset ngoài hành vi hiện có.

## 4. Định hướng thiết kế thị giác

Tạo cảm giác **một sản phẩm học tập cao cấp, nhẹ nhàng, chỉn chu và có cá tính**, phù hợp cả phụ huynh và học sinh THCS. Tham khảo tư duy về độ rõ ràng của dashboard chuyên nghiệp và trải nghiệm đọc của ứng dụng học tập tốt; không cần sao chép website cụ thể.

### Hướng màu và bề mặt

- Light: canvas trắng ngà/xám lạnh rất nhẹ; surface trắng; chữ slate đậm; indigo làm màu thao tác chính; teal cho tiến bộ/tích cực; amber cho lưu ý. Có thể dùng violet hoặc pastel ở illustration và một vài điểm nhấn.
- Dark: canvas navy/slate sâu; surface nâng cấp theo tầng; chữ sáng dễ đọc; màu nhấn đủ tương phản. Thiết kế dark riêng, không đảo màu tự động hoặc dùng cùng background trắng của light.
- Dùng màu nhấn có chủ đích. Không phủ gradient cả sidebar, mọi nút và mọi card. Không dùng glow/neon, glassmorphism nặng, quá nhiều border, shadow hoặc hàng loạt badge cạnh tranh nhau.
- Gradient chỉ dùng tiết chế ở hero/illustration hoặc một điểm nhận diện. Màu semantic cho status phải nhất quán trên mọi màn.
- Giữ tên sản phẩm StudyPlanner; có thể tinh chỉnh logo SVG/wordmark phù hợp hệ thống mới.

### Typography và nhịp bố cục

- Dùng Inter đã được bundle với Vietnamese/Latin đầy đủ, ưu tiên không tải font từ dịch vụ ngoài. Font fallback phải hỗ trợ dấu tiếng Việt.
- Chữ nội dung chính khoảng 14–16px; nội dung bài học 16–18px với line-height khoảng 1.7–1.85; metadata 12–13px. Không thu nhỏ chữ toàn trang để nhồi dữ liệu.
- Tiêu đề có cấp bậc rõ, khoảng 24–32px tùy màn hình; heading của bài học có thể lớn hơn khi có đủ không gian.
- Dùng scale khoảng cách nhất quán 4/8/12/16/24/32/48px; radius chủ yếu 10–16px, bề mặt lớn có thể 20–24px; shadow nhẹ.
- Mỗi vùng có mục đích rõ. Chỉ dùng card khi cần nhóm thông tin hoặc thao tác; tránh lồng nhiều card nhỏ và tạo khoảng trắng lớn vô nghĩa.
- Dashboard dùng grid cân đối, tối ưu không gian đọc. Study Player dùng cột nội dung khoảng 680–800px, không kéo đoạn văn dài ra toàn màn hình.
- Mỗi vùng có một thao tác chính nổi bật; các thao tác sửa/xóa/phụ trợ có thứ bậc rõ. Hành động phá hủy dùng màu danger và xác nhận hiện có.

### Hai không gian, một hệ thiết kế

- Phụ huynh: rõ cấu trúc, đáng tin, thông tin tổng quan và hành động thiết lập dễ tìm.
- Học sinh: thân thiện, tạo động lực, ưu tiên bài sắp học và bước nhỏ tiếp theo; dùng illustration vừa đủ, không tạo cảm giác ứng dụng trẻ mầm non.
- Study Player: tập trung, ít nhiễu, khoảng đọc thoải mái, câu hỏi và trạng thái lưu rõ ràng.
- Không thêm leaderboard, điểm thưởng, streak, huy hiệu thành tích hay thông báo nếu dữ liệu/chức năng đó chưa tồn tại.

## 5. Design system và thành phần dùng chung

Thiết kế hệ thống trước rồi áp dụng xuyên suốt. Dùng stack hiện có: **React + TypeScript + Vite + Ant Design + TanStack Query + Zustand + React Router**. Giữ thư viện UI và icon hiện tại; không thay bằng Tailwind, shadcn hoặc component library khác để thực hiện redesign. Không thêm dependency chỉ cho animation/trang trí có thể làm bằng CSS/SVG.

- Đồng bộ CSS variables trong `styles/globals.css` với `lib/antd.ts`: màu, text, border, surface, radius, shadow, spacing, focus, control height.
- Giữ cơ chế `html[data-theme]`, key `app_theme`, theme store và toggle. Các token đang được test đọc như `--text-secondary`, `--bg-surface` cần tiếp tục tồn tại và có màu tương phản đo được; giữ dạng hex đặc 6 ký tự cho những token này nếu test đang parse hex.
- Rà toàn bộ AntD Button/Input/Select/InputNumber/DatePicker/Checkbox/Tabs/Segmented/Table/Card/Modal/Drawer/Dropdown/Menu/Tag/Tooltip/Alert/Progress/Skeleton/Empty/notification.
- Dropdown, tooltip, DatePicker và popup render qua portal cũng phải đúng theme, font, border và layer; không chỉ style container bên trong page.
- Thiết kế thống nhất PageHeader, SectionHeader, StatCard, SubjectBadge/SubjectMark, StatusBadge, PriorityBadge, SessionCard, WeekNavigator, DataList, LoadingState và EmptyState.
- Chuẩn hóa tất cả trạng thái default/hover/active/selected/focus/disabled/loading/error/success. Selected và disabled phải phân biệt được ngay.
- Skeleton phản ánh cấu trúc nội dung thật, giảm layout shift; vẫn giữ accessible loading status và error/retry.
- Empty state chỉ rõ chưa có dữ liệu hay lọc không có kết quả; CTA đúng quyền và đúng chức năng đang có.
- Không dùng overlay hoặc toast để che lỗi thật. Lỗi lưu phải hiển thị và cho phép xử lý theo flow hiện tại.

Các file trọng tâm gồm `components/layout/`, `components/common/`, `components/ui/`, `features/auth/components/`, `features/students/components/`, `features/student/tasks/`, `features/learning/components/`, `pages/`, `styles/` và `lib/antd.ts`. Tìm thêm component đang được import nếu danh sách này chưa bao quát bản code mới nhất.

## 6. Phạm vi từng màn — phải hoàn thiện tất cả

### A. Public và tài khoản

**1. `/login`**

- Thiết kế auth layout có nhận diện đẹp, form dễ đọc, vùng giới thiệu ngắn gọn và illustration phù hợp học tập.
- Đăng nhập dùng chung cho phụ huynh và học sinh. Hiển thị rõ học sinh dùng tài khoản do phụ huynh cấp.
- Giữ email/password, toggle hiện mật khẩu, validation, pending/error, quên mật khẩu, link đăng ký và redirect theo role.
- Mobile ưu tiên form, rút gọn vùng giới thiệu; không buộc người dùng cuộn qua một hero lớn mới thấy form.

**2. `/register`**

- Cùng hệ thống với login; họ tên/email/password, validation, loading/error và link đăng nhập rõ ràng.
- Đăng ký công khai vẫn chỉ tạo tài khoản phụ huynh. Không thêm selector đăng ký học sinh hoặc vai trò admin.

**3. `/forgot-password`**

- Form email; trạng thái đang gửi/đã tiếp nhận/lỗi; hướng dẫn bước tiếp theo và link quay lại đăng nhập.
- Không tiết lộ email có tồn tại; không đổi behavior khôi phục hiện có.

**4. `/reset-password`**

- Form mật khẩu mới/nhập lại, trạng thái token không hợp lệ/hết hạn/đã dùng, pending/lỗi/thành công và link yêu cầu mới.
- Giữ token query param và các điều kiện validation.

**5. `/parent/profile` và 6. `/student/profile`**

- Rà toàn bộ `pages/ProfilePage.tsx` và form đổi mật khẩu: thông tin tài khoản, vai trò, hồ sơ học sinh hoặc thông tin phụ huynh đang có, khu vực bảo mật.
- Giữ form sửa họ tên/số điện thoại hiện có; email vẫn không chỉnh sửa tại đây. Phân nhóm thông tin rõ, không thêm nút chỉnh sửa/upload avatar nếu chưa có xử lý tương ứng.
- Giữ đăng xuất phiên và yêu cầu đăng nhập lại sau đổi mật khẩu.

### B. Layout toàn ứng dụng

- Thiết kế lại sidebar, header, breadcrumb, brand, mục menu theo role, user menu, theme toggle, footer và trạng thái menu mobile.
- Sidebar desktop gọn, dễ định hướng; active route rõ. Header nhẹ, không chiếm quá nhiều chiều cao.
- Giữ menu tài khoản, điều hướng profile và đăng xuất với cơ chế xóa cache/broadcast phiên hiện có; giữ skip link tới `#main-content`.
- Mobile có menu mở/đóng, backdrop, focus và scroll đúng; chuyển trang phải đóng menu theo hành vi hiện tại.
- Giữ đầy đủ điều hướng hiện có; không làm mất tính năng vì ẩn menu trên màn hình nhỏ.
- Kiểm soát z-index cho sticky header, sidebar, dropdown, backdrop, modal, drawer và toast.
- Có thể thêm visual grouping trong menu, nhưng không đổi route hoặc điều kiện quyền truy cập.

### C. Không gian phụ huynh

**7. `/parent/dashboard` — Tổng quan học tập**

- Chọn học sinh rõ ràng khi có nhiều con; hồ sơ con, lớp/trường/tình trạng tài khoản, các chỉ số và phiên sắp tới theo dữ liệu hiện có.
- Làm nổi bật CTA đúng ngữ cảnh: thêm học sinh, thiết lập kế hoạch, xem báo cáo, cấp tài khoản/đặt lại mật khẩu.
- Thiết kế đầy đủ modal thêm/sửa hồ sơ nếu có, cấp tài khoản, reset mật khẩu học sinh và xác nhận lưu trữ hồ sơ.
- Trạng thái chưa có học sinh, chưa có kế hoạch, chưa cấp tài khoản, đang tải và lỗi phải có hướng dẫn hữu ích.

**8. `/parent/students/:studentId/setup` — Thiết lập kế hoạch**

Thiết kế lại toàn màn và **đủ 5 tab**, gồm tab con, form và modal bên trong. Có overview ngắn giúp hiểu thứ tự thiết lập, nhưng không tạo wizard bắt buộc mới hoặc thêm điều kiện hoàn thành nghiệp vụ.

- `subjects` / **Môn học**: card môn, mức hiện tại/mục tiêu, ưu tiên, cần củng cố/môn mục tiêu, nhánh chương trình; modal chọn/sửa môn, xem chủ đề, xác nhận xóa. Giữ catalog và nhánh theo lớp/môn.
- `goals` / **Mục tiêu**: mục tiêu chung và theo môn, ưu tiên, số giờ, deadline, trạng thái; thêm/sửa/xóa/hoàn thành/dừng/mở lại với đúng xác nhận và giá trị dữ liệu.
- `schedule` / **Lịch và thời gian**: đủ 4 loại `school-schedule`, `extra-classes`, `availability`, `blocked-times`; nhóm theo ngày, phân biệt giờ ở trường/học thêm/giờ rảnh/giờ bận; thêm/sửa/xóa khung giờ, gắn môn/lý do nếu loại lịch hỗ trợ.
- `settings` / **Giới hạn học**: nhóm giấc ngủ, giới hạn mỗi ngày, thời lượng phiên, nghỉ giữa phiên, giới hạn học liên tục, phiên tối thiểu, phiên/ngày và bài mới/môn/ngày. Đơn vị phút/giờ rõ, helper text dễ hiểu, validation gần field. Giữ toàn bộ giới hạn của backend/engine.
- `preview` / **Xem trước giờ học**: chọn thứ Hai, tổng giờ rảnh/sức chứa/mục tiêu/phần thiếu, khung khả dụng từng ngày, trạng thái đủ hoặc thiếu điều kiện, CTA tạo kế hoạch và kết quả các phiên theo ngày.
- Cả phần tái tạo phiên chưa bắt đầu, dời phiên, lưu trữ kế hoạch, lịch sử và modal chi tiết kế hoạch đã lưu đều phải được thiết kế lại.
- Giữ `?tab=...`, `?week=YYYY-MM-DD`, `studentId`, selected schedule và cách chuyển giữa tab/select trên mobile. Giữ các accessible name **Phần thiết lập**, **Loại lịch**, **Ngày thứ Hai đầu tuần**.
- Tách rõ tải kế hoạch, đang tạo/tái tạo, thành công, xung đột, thiếu nội dung/không đủ giờ, kế hoạch archived và read-only khi cần.

**9. `/parent/goals`**

- Bộ chọn học sinh, mục tiêu đang diễn ra/hoàn thành/đã hủy, ưu tiên, deadline, giờ/tuần và các action.
- Cùng một GoalsPanel/design với tab mục tiêu; tránh hai phiên bản UI lệch nhau.

**10. `/parent/timetable`**

- Bộ chọn học sinh, đủ 4 loại lịch và toàn bộ modal/form quản lý tương ứng.
- Bố cục ngày/khung giờ dễ quét, time rõ, responsive đầy đủ. Nếu dùng cách trình bày khác, vẫn giữ các control và thao tác cũ.

**11. `/parent/monitor` — Báo cáo tiến độ**

- Bộ chọn học sinh và tuần, kế hoạch đang xem, phiên/phút đã học, trạng thái phiên, biểu đồ ngày và phân bố môn nếu dữ liệu có.
- Phân biệt thời gian dự kiến/thực học, chỉ số của tuần đang chọn và mức nắm vững hiện tại. Không thay nghĩa số liệu để khớp thiết kế.
- Rà `LearningEvidenceReport`: tổng quan bằng chứng, danh sách bài làm, điểm hoặc hoạt động không có điểm, số lần gợi ý, trạng thái mastery, ngày ôn tiếp và modal xem chi tiết bài làm/đáp án/giải thích.
- Giữ distinction **ước lượng tạm thời / đã xác nhận qua ôn**, bài hoạt động chỉ ghi nhận phản tư, preview/published khi có.
- Biểu đồ có legend, đơn vị và accessible label; thiết kế cho không có dữ liệu hoặc chỉ một ngày có dữ liệu.

### D. Không gian học sinh

**12. `/student/dashboard`**

- Greeting, ngày/lớp nếu có, bài tiếp theo/tiếp tục học là điểm nổi bật.
- Thống kê tuần, phiên hôm nay, phiên sắp tới, tiến độ theo môn và chủ đề đến hạn ôn.
- Có cảm giác mời học, không biến dashboard thành hàng loạt số liệu nhỏ hoặc một hero khổng lồ.
- Trạng thái chưa có kế hoạch giải thích cần chọn đúng tuần hoặc nhờ phụ huynh tạo lịch; CTA chỉ tới nơi học sinh có quyền.

**13. `/student/study-plan`**

- WeekNavigator, tóm tắt tuần, tiến độ, giờ/mục tiêu/phần thiếu, nhóm phiên theo ngày, phân bố môn và lịch sử kế hoạch.
- SessionCard hiển thị rõ tên bài, môn, giờ, thời lượng, trạng thái và nút đi học.
- Giữ đầy đủ lịch sử gần/cũ, kế hoạch lưu trữ và hướng dẫn tuần chưa có kế hoạch.
- Gợi ý phương pháp học là thông tin phụ mở rộng được, không lấn át tên bài hoặc CTA.

**14. `/student/calendar`**

- Lịch 7 ngày, ngày hiện tại, giờ học, màu môn, trạng thái, duration và link xem đúng phiên.
- Desktop rõ cột, mobile trình bày theo ngày/agenda dễ đọc; giữ đủ 7 ngày và toàn bộ phiên, không ép bảng 7 cột chữ siêu nhỏ lên điện thoại.
- Giữ tuần đang xem và `task` khi đi sang phiên học; không sai ngày/giờ do timezone.

**15. `/student/tasks` — Phiên học**

- WeekNavigator, summary, bài tiếp theo/đang học, cảnh báo phiên lỡ, search, lọc môn/trạng thái, **Danh sách** và **Theo trạng thái**.
- Thiết kế lại cả agenda và Kanban, không chỉ view mặc định. Kanban phải hiển thị đủ pending/in_progress/completed/skipped/missed/rescheduled theo code hiện tại.
- Task có tên bài rõ ràng, môn, ngày/giờ, thời lượng, trạng thái và action chính. Gợi ý AI/hệ thống ở disclosure phụ, không hiển thị mã nội bộ như `GOAL_SUBJECT`.
- Giữ start/resume/makeup/result/skip và luồng xác nhận tương ứng, phân biệt task tương tác và task legacy.
- Rà modal lý do bỏ qua, feedback hoàn thành task legacy, Popconfirm, highlight task deep link và disclosure tiến độ/chủ đề ôn.
- Pomodoro drawer đầy đủ tập trung/nghỉ ngắn/nghỉ dài, timer, progress và các nút bắt đầu/tạm dừng/bắt đầu lại/đặt lại; không thay duration hoặc cơ chế đếm giờ.

**16. `/student/curriculum`**

- Summary nội dung, publish/preview, search, filter tất cả/chưa học/đến hạn ôn, accordion môn, chủ đề, mục tiêu học, mastery, số lần học, ngày ôn và chi tiết learning unit.
- Tên môn/chủ đề/bài dài vẫn đọc được. Phân cấp môn → chủ đề → bài rõ; không biến toàn màn thành danh sách tag.
- Trạng thái engine tắt, thiếu nội dung, không có kết quả lọc hoặc chưa có bài tương tác phải được xử lý đẹp và đúng sự thật.

**17. `/student/tasks/:taskId/learn` — Study Player**

Đây là phần quan trọng nhất của trải nghiệm học. Route hiện nằm **ngoài MainLayout**; giữ không gian học tập tập trung, không nhét lại dashboard sidebar vào đây.

- Header gọn: quay về lịch/phiên học, tên bài khi phù hợp, trạng thái đồng bộ, theme toggle, Pomodoro và trợ lý theo chức năng hiện có.
- Outline/progress rõ, cột bài học có độ rộng dễ đọc; mobile có điều hướng bước dễ dùng. Footer CTA có thể sticky nhưng không che câu hỏi, lỗi, nguồn hoặc bàn phím.
- Thiết kế đủ **7 bước**: `overview → warmup → lesson → practice → exit → reflection → result`.
- Overview: tên bài, môn, thời lượng, mục tiêu, trạng thái nội dung và bắt đầu.
- Warmup: câu hỏi khởi động, selected state, required state và bước tiếp theo.
- Lesson: explanation, worked example, flashcards, concept map, independent practice, summary, các mục và nguồn hiện có; phân cấp typography phù hợp loại nội dung.
- Practice: single choice, multi choice, ordering, matching, short answer và numeric/text theo renderer thực tế. Option có vùng bấm lớn, selected/focus rõ; ordering vẫn thao tác được bằng nút và bàn phím.
- Exit: bài kiểm tra cuối phiên, giữ việc không có gợi ý và vô hiệu tutor trong giai đoạn này.
- Reflection: độ khó/tự tin, số câu đã trả lời, nội dung đã xem, submit pending/disabled/error và CTA nộp bài.
- Result: điểm nếu có, kết quả theo mục tiêu/câu hỏi, giải thích, hoạt động không có điểm, mức nắm vững, phần cần ôn, ngày ôn và các action xem lại/thử lại/quay về theo code.
- Drawer tutor: action giải thích/ví dụ/gợi ý/feedback, conversation, source Gemini/fallback, quota nếu response có, follow-up, rubric feedback và cảnh báo mức tin cậy thấp.
- Thiết kế tất cả loading/unavailable/retry, đang nhập/chưa đồng bộ/đang lưu/đã lưu, offline, revision conflict, tab khác đang học, session hết hạn, giới hạn ngày/rate limit, thiếu nội dung, rời bài và resume.

**18. `*` — 404**

- Trang lỗi có nhận diện cùng sản phẩm, thông điệp rõ và nút quay về đúng vai trò/đăng nhập theo logic hiện có.
- Rà cả Suspense fallback và auth bootstrap loading để không có màn spinner trắng lạc theme.

## 7. Các bất biến của luồng học và AI

1. Giữ nguyên `useLearningSession`, API module và state machine. Việc trình bày đẹp không được thay đổi autosave, draft, checkpoint, session lock hoặc cách nộp bài.
2. Giữ autosave 650ms hiện có, serialized writes, idempotency event ID, revision, xử lý 409, offline retry và draft theo đúng user/task/attempt/version.
3. Giữ câu hỏi được backend pin/randomize sau khi bắt đầu. Không xáo trộn option/câu hỏi bằng frontend và không thay giá trị đáp án khi chỉ đổi visual.
4. Giữ required answers, required blocks và điều kiện khám phá flashcard trước khi chuyển bước. Không thêm nút bỏ qua/đánh dấu hoàn thành nhanh cho bài tương tác.
5. Không coi click bắt đầu, xem nội dung, hết Pomodoro hoặc đổi theme là đã hoàn thành bài học.
6. Điểm/mastery do server quyết định. Phản hồi Gemini tham khảo không thay điểm và không được thiết kế như điểm chính thức.
7. Gemini chưa cấu hình, timeout, hết hạn mức hoặc fallback phải hiển thị trung thực. Chỉ phản hồi thực sự từ Gemini được gắn nguồn Gemini; không dùng badge AI làm người dùng hiểu mọi nội dung đều vừa được AI sinh.
8. Không lộ đáp án private hoặc nội dung file SQL/pack chứa đáp án lên frontend để render thiết kế.
9. Giữ `navigator.locks`, cảnh báo tab khác, khả năng tiếp tục tại đây và phục hồi sau refresh. Thay đổi layout không được unmount session rồi tạo attempt mới.
10. Luồng task legacy vẫn giữ chính sách hoàn thành riêng hiện có; không ép tất cả task qua một policy mới trong nhiệm vụ UI.

## 8. Responsive, accessibility và độ hoàn thiện

- Kiểm tra ít nhất các chiều rộng **360, 390, 768, 1024, 1440px**, kết hợp chiều cao màn hình thấp và bàn phím mobile.
- Không có horizontal scroll của toàn trang. Đối với bảng thực sự cần cuộn, chỉ cuộn trong container có chỉ dẫn và không đẩy viewport rộng ra.
- Không dùng `overflow-x: hidden` trên `html/body` để giấu lỗi. Sửa intrinsic width, `min-width: 0`, grid/flex, wrapping và chiều rộng control tại nguồn.
- Tên bài/môn/học sinh dài, văn bản tiếng Việt, số lớn, 0 dữ liệu, dữ liệu nhiều dòng đều phải hiển thị hợp lý. Dùng truncation có chủ đích và cách xem đầy đủ nếu cần.
- Modal/drawer fit viewport, có vùng cuộn nội dung, header/footer dùng được, keyboard/focus trap và restore focus đúng; background không bị cuộn ngoài ý muốn.
- Native date/time input, AntD Select/InputNumber/DatePicker/Segmented và radio/checkbox phải dùng được trên Safari/WebKit.
- Đạt mức tương phản WCAG AA: text thường tối thiểu 4.5:1, text lớn/UI quan trọng tối thiểu 3:1. Không dùng màu làm dấu hiệu duy nhất cho trạng thái.
- Touch target chính hướng tới 44×44px; button/menu không chồng nhau. Không chỉ hiển thị action khi hover vì mobile không có hover.
- Giữ heading hierarchy, label/input, `aria-labelledby`, `aria-label`, role, live status, tab order, skip link, focus-visible. Không bỏ outline focus để đẹp hơn.
- Đổi bước bài học vẫn đưa focus tới heading theo behavior hiện có. Hỗ trợ Tab/Shift+Tab/Enter/Space/Escape phù hợp control.
- Animation nhẹ khoảng 120–220ms; tôn trọng `prefers-reduced-motion`. Không dùng animation làm layout nhảy hoặc che nội dung khi test đổi theme.
- Không render hàng loạt tooltip/popover ẩn gây tràn trang; không để sticky footer che dropdown hoặc input.
- SVG trang trí có `aria-hidden`, không truyền tải số liệu giả; ảnh có kích thước trước để tránh layout shift.
- Không dùng nội dung HTML từ AI bằng `dangerouslySetInnerHTML` chỉ để có rich text.

## 9. Giữ contract E2E và tránh regression

Đọc toàn bộ test thực tế và giữ các accessible name, role, ID và hook chúng sử dụng. Có thể tái cấu trúc DOM để đẹp hơn, nhưng phải giữ hook tương thích trên đúng phần tử tương tác/dữ liệu tương đương, không đặt hook lên một wrapper ẩn giả.

Ví dụ cần giữ, nhưng danh sách này không thay thế việc đọc test:

- `html[data-theme]`, nút có accessible name `Toggle Theme`; menu `Mở menu` / `Đóng menu`.
- Label auth: `Họ và tên`, `Địa chỉ Email`, `Mật khẩu`; nút `Đăng Nhập Ngay`, `Tạo tài khoản phụ huynh`.
- Selector `Phần thiết lập`, `Loại lịch`, `Chọn học sinh`, `Ngày thứ Hai đầu tuần`; tab và dialog theo tên hiện có.
- `#task-${id}`, `aria-labelledby="question-${id}"`, `aria-labelledby="block-${id}"`, field `#skip-learning-reason` và mối liên hệ label/input.
- `.session-card-title`, `.session-card-time`, `.welcome-banner-copy`, `.goal-card`, `.learning-agenda`, `.agenda-session`, `.task-highlighted`, `.task-kanban-grid`.
- `.calendar-week`, `.calendar-day`, `.curriculum-collapse`, `.curriculum-learning-units`, `.learning-catalog-summary`, `.learning-report-card`.
- `.learning-flashcard`, `.lesson-block`, trạng thái `.is-complete`, role `timer`, figure `Thời gian học từng ngày`, loading status `Đang tải dữ liệu`.
- Các nút/heading của Study Player, khôi phục đồng bộ, tutor và Pomodoro mà test đang tìm theo tên.

Giữ class hook có thể là class bổ sung cùng class mới; không bắt buộc giữ nguyên hình dáng DOM cũ. Với tên đã là accessible contract, ưu tiên giữ nguyên và cải thiện visual xung quanh.

Không bỏ, skip, giảm assertion, tăng timeout hàng loạt hoặc mock API trong sản phẩm để làm test xanh. Nếu một selector thực sự cần cập nhật do thay đổi presentation hợp lệ, thay ở mức tối thiểu, ghi rõ ánh xạ cũ → mới và giữ nguyên ý nghĩa kiểm tra hành vi/khả năng truy cập. Không sửa backend contract để khớp UI.

Đặc biệt bảo vệ hai điểm từng lỗi trên WebKit: lưu input giờ trước khi kiểm tra lịch đã lưu; đo overflow sau khi theme/layout đã cập nhật. Không xóa các bước đồng bộ và bản sửa responsive đã có.

## 10. Cách triển khai

1. **Audit và baseline:** inventory đầy đủ route/state; chụp trước các màn trọng tâm light/dark, desktop/mobile; ghi nhận số liệu và hành vi hiện có.
2. **Visual foundation:** định nghĩa token, theme AntD, typography, component dùng chung và layout; chọn một hướng thiết kế duy nhất và áp dụng có kỷ luật.
3. **Auth + parent:** hoàn thiện auth, shell, dashboard, toàn bộ thiết lập, lịch, mục tiêu, báo cáo và profile.
4. **Student:** hoàn thiện dashboard, kế hoạch, lịch, agenda/Kanban, chương trình và profile.
5. **Study Player:** hoàn thiện đủ bước/loại câu hỏi/khối nội dung/overlay/trạng thái phục hồi; kiểm tra không đổi logic học.
6. **Responsive + dark + accessibility:** rà từng màn/từng modal cả hai theme, input dài và màn nhỏ; sửa tận nguồn các lỗi overflow/focus/contrast.
7. **Regression + visual QA:** chạy lint/build, E2E desktop/mobile và cross browser; chụp ảnh sau, tự mở ảnh kiểm tra và sửa lỗi còn nhìn thấy.
8. **Bàn giao:** cập nhật checklist, lưu bằng chứng, báo cáo file thay đổi, các luồng đã kiểm tra và giới hạn thực tế nếu có.

Hoàn thành liên tục theo các bước trên. Không coi xong shared stylesheet là xong toàn bộ redesign. Không gửi người dùng một kế hoạch rồi dừng khi còn có thể triển khai.

## 11. Kiểm tra local và lệnh gợi ý

Kiểm tra hướng dẫn hiện tại và cổng trước khi chạy. Không dừng tiến trình của ứng dụng khác. Dùng D1 và mail state riêng cho việc tạo tài khoản/dữ liệu kiểm thử; không reset dữ liệu người dùng.

Từ root repository, các kiểm tra frontend bắt buộc:

```bash
npm --prefix frontend run lint
npm --prefix frontend run build
git diff --check
```

Có thể mở stack test riêng bằng lệnh sau khi các dependency/cấu hình local đã có:

```bash
LEARNING_ENGINE_ENABLED=true LEARNING_CONTENT_PREVIEW=true \
backend/.venv/bin/python scripts/dev_local.py \
  --api-port 8010 --worker-port 8790 --frontend-port 5174 \
  --test-state-dir /tmp/studyplanner-ui-redesign
```

Script dùng test state riêng và tắt gọi Gemini thật trong stack này. Không sửa `.env` để chạy test. Nếu cổng bận, chọn cổng khác và đồng bộ E2E origin. Nếu thiếu dependency/browser, thực hiện theo hướng dẫn hiện tại; không tự thay version để né lỗi.

Ở terminal khác, từ root repository:

```bash
E2E_BASE_URL=http://127.0.0.1:5174 \
E2E_API_BASE_URL=http://127.0.0.1:8010 \
E2E_CROSS_BROWSER=true \
E2E_OUTBOX_DIR=/tmp/studyplanner-ui-redesign/mail-outbox \
npm --prefix frontend run e2e
```

Chạy thêm luồng Learning Engine live integration với preview đã seed:

```bash
E2E_BASE_URL=http://127.0.0.1:5174 \
E2E_API_BASE_URL=http://127.0.0.1:8010 \
E2E_CROSS_BROWSER=true \
E2E_LIVE_LEARNING=true \
E2E_OUTBOX_DIR=/tmp/studyplanner-ui-redesign/mail-outbox \
npm --prefix frontend run e2e -- e2e/learning-live.spec.ts
```

`E2E_LIVE_LEARNING` kiểm tra Study Player với D1 thật; không có nghĩa được phép gọi Gemini có phí. Dùng API bật Learning Engine, không trỏ các test học tương tác sang API legacy tắt engine. Không đổi workflow CI cho nhiệm vụ giao diện.

Chạy test theo browser matrix hiện có: desktop Chromium, mobile Chromium, desktop Firefox, desktop WebKit, mobile WebKit. Nếu máy thiếu browser, báo rõ phần chưa chạy; không tuyên bố browser đó đã qua. Sau khi xong, chỉ tắt các tiến trình test do bạn khởi động.

## 12. Điều kiện hoàn thành và bàn giao

Chỉ coi công việc hoàn tất khi:

- Tất cả 18 màn thực tế và các tab/modal/drawer/states tương ứng đã có giao diện mới nhất quán.
- Light/dark đều đầy đủ, không có mảng trắng lạc theme, chữ chìm, icon khó thấy hoặc bảng/card trộn màu.
- Desktop/mobile sử dụng được, không tràn ngang toàn trang, không cắt CTA, không che nội dung bằng sticky control.
- Auth, tạo/cấp tài khoản học sinh, thiết lập/tạo kế hoạch, chuyển tuần, học/nộp/xem lại kết quả, báo cáo, retry/offline/conflict/multi-tab vẫn hoạt động như trước.
- Không có mock data trong sản phẩm, tính năng giả, CTA không hoạt động hoặc thay đổi nghiệp vụ ngoài phạm vi.
- Lint/build và các test cần thiết đã chạy, kết quả được ghi trung thực. Test từng pass trước đó không phải bằng chứng cho bản code mới.
- Không có lỗi console mới do redesign và không có asset/font bị thiếu.
- Đã mở xem screenshot sau sửa; không chỉ tạo file ảnh mà không đánh giá.

Lưu `document/UI_REDESIGN_CHECKLIST.md` với trạng thái từng màn và bằng chứng; lưu báo cáo ngắn tại `document/UI_REDESIGN_REPORT.md`. Screenshot để trong thư mục artifact local/test output hoặc theo convention repository; không commit hàng loạt ảnh binary nếu không cần.

Báo cáo cuối cần nêu: hướng thiết kế đã áp dụng, màn/thành phần đã hoàn thành, file thay đổi, lệnh kiểm tra và kết quả, đường dẫn ảnh/bằng chứng, điều gì chưa xác minh nếu có. Không tuyên bố toàn dự án hoàn tất chỉ vì build thành công.

**Bắt đầu bằng việc đọc repository, lập inventory và triển khai. Hãy đưa ra một giao diện mới có chất lượng sản phẩm thật cho toàn bộ ứng dụng, đồng thời giữ nguyên độ tin cậy của các luồng đang có.**
