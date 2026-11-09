# StudyPlanner frontend

React, TypeScript, Vite, Ant Design và TanStack Query. Các trang đang dùng lấy dữ liệu từ FastAPI/D1; giao diện mẫu cũ nằm trong `archive/legacy-ui`.

## Chạy local

Từ thư mục gốc dự án, chạy cả Worker, API và frontend bằng một lệnh:

```bash
backend/.venv/bin/python scripts/dev_local.py
```

Mở http://127.0.0.1:5173. Xem [hướng dẫn local](../document/LOCAL_GUIDE.md) để chuẩn bị thư viện, cấu hình và nghiệm thu.

Nếu API/Worker đã chạy, từ `frontend/`:

```bash
npm ci
npm run dev
```

API local mặc định ở `http://127.0.0.1:8000`; `VITE_API_BASE_URL` đặt địa chỉ khác. Chỉ dùng cấu hình công khai trong frontend. Gemini key và gateway secret thuộc backend/Worker.

## Luồng màn hình

- Phụ huynh: quản lý con/tài khoản, môn và nhánh, mục tiêu và trạng thái, lịch/giờ rảnh/giới hạn, preview/tạo/tái tạo, báo cáo theo tuần và lịch sử.
- Học sinh: tổng quan, kế hoạch/lịch/phiên theo tuần, ghi thời gian và phản hồi, tiến độ chủ đề và ngày ôn.
- Chung: hồ sơ, sáng/tối, giao diện điện thoại, font Tiếng Việt local.
- Tài khoản: quên/đặt lại/đổi mật khẩu; nhiều tab đồng bộ đăng xuất và điều phối refresh. Phiên: Học bù khi bỏ lỡ, phụ huynh Dời phiên tại preview.

`?week=YYYY-MM-DD` giữ tuần giữa kế hoạch, lịch, phiên và báo cáo; `?student=` chọn con trên các trang phụ huynh, `?tab=` chọn phần thiết lập.

## Kiểm tra

Từ `frontend/`:

```bash
npm run lint
npm run build
```

Khi API/D1 local đang chạy:

```bash
E2E_CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" npm run e2e
```

Đặt `E2E_API_BASE_URL` nếu API dùng cổng khác. Trên máy không có Chrome theo đường dẫn trên, cài Chromium bằng `npx playwright install chromium` rồi chạy `npm run e2e`. Playwright chạy desktop/mobile, tạo hồ sơ thử riêng và lưu ảnh/trace trong `test-results/`.

Phạm vi còn lại và phần server để sau nằm trong [kế hoạch](../document/IMPLEMENTATION_PLAN.md).

Toàn bộ 20 lượt với `E2E_CROSS_BROWSER=true` gồm Chromium desktop/Android, Firefox desktop và WebKit desktop/iPhone. Cài các engine bằng `npx playwright install chromium firefox webkit`; dùng stack `--test-state-dir` và `E2E_OUTBOX_DIR` theo [LOCAL_GUIDE.md](../document/LOCAL_GUIDE.md) để giữ dữ liệu/hạn mức kiểm thử riêng.
