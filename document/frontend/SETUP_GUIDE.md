# Chạy và phát triển frontend

Frontend hiện dùng React 19, TypeScript, Vite và Ant Design 6. Giao diện phụ huynh và học sinh gọi FastAPI; browser không gọi Worker D1 trực tiếp. Trạng thái tính năng và phạm vi nội dung ở [kế hoạch triển khai](../IMPLEMENTATION_PLAN.md).

## Chạy local

Cần Node.js 22 và npm. Chạy D1 Worker/FastAPI trước theo [hướng dẫn backend](../backend/SETUP_GUIDE.md), sau đó:

```bash
cd frontend
npm ci
cp .env.example .env
# Đặt VITE_API_BASE_URL=http://127.0.0.1:8000 nếu backend dùng cổng 8000.
npm run dev
```

Trên Windows, dùng `Copy-Item .env.example .env`. Mở `http://127.0.0.1:5173`. Vite có proxy `/api` tới `localhost:8000` khi không đặt URL khác, nhưng `VITE_API_BASE_URL` local cho phép chỉ rõ backend. Để đổi cổng backend, sửa biến này và khởi động lại Vite.

Phụ huynh tự đăng ký rồi tạo hồ sơ/cấp email và mật khẩu cho học sinh. Học sinh đăng nhập bằng tài khoản được phụ huynh cấp. Access token chỉ ở bộ nhớ tab; refresh token ở cookie HttpOnly do FastAPI cấp. Gọi API lỗi 401 sẽ thử refresh một lần. Giáo dục địa phương đang khóa vì chưa có nội dung theo tỉnh; Ngoại ngữ 1 là Tiếng Anh, Ngoại ngữ 2/Tiếng dân tộc ngoài phạm vi bản này.

## Kiểm tra chất lượng

```bash
cd frontend
npm run lint
npm run build
npm run e2e
```

`build` đã gồm typecheck. E2E cần D1 Worker local có migration, FastAPI chạy và Chromium Playwright (`npx playwright install chromium`). Bài test tự mở Vite ở cổng 5173 và chạy cùng luồng phụ huynh → học sinh → phụ huynh trên desktop/mobile. Nếu dùng Chrome cài sẵn, đặt `E2E_CHROME_PATH` là đường dẫn binary; `E2E_API_BASE_URL` đổi cổng FastAPI chỉ cho E2E. Không chạy E2E với backend/D1 production vì bài test tạo tài khoản và dữ liệu thử.

## Build cho Cloudflare Pages

```bash
cd frontend
npm ci
npm run build
```

Bản production không đặt `VITE_API_BASE_URL` trỏ trực tiếp Render. Client gọi `/api/v1/*` trên cùng origin Pages; [Pages Function](../../frontend/functions/api/v1/[[path]].js) chuyển tiếp tới FastAPI bằng biến **runtime** `API_ORIGIN=https://<backend-host>`. Cấu hình `API_ORIGIN` trong Pages cho đúng môi trường, không đưa secret Worker vào Vite. `public/_redirects` xử lý React Router khi reload trang con; `public/_routes.json` chỉ áp dụng Function cho API. `API_ORIGIN` phải là HTTPS origin, không kèm path.

Workflow frontend lint/build trên PR/push; deploy Pages cần kích hoạt thủ công sau khi Worker D1, Render và `/ready` đã qua kiểm tra. D1 remote trong repo hiện chưa được xác minh với account nào đang đăng nhập, nên chưa phát hành Pages production. Xem [runbook triển khai](../CONFIG_AND_DEPLOYMENT_GUIDE.md) và [phạm vi phát hành](../RELEASE_SCOPE_DRAFT.md).

## Xử lý lỗi thường gặp

- `CORS` hoặc refresh trả 403: thêm chính xác frontend origin vào `CORS_ORIGINS` của FastAPI; kiểm tra proxy Pages và cookie trên cùng origin.
- API trả 503 hoặc `/ready` thất bại: kiểm tra Worker local, secret adapter, migration và `D1_ADAPTER_URL`.
- Trang con reload thành 404 trên Pages: kiểm tra `public/_redirects` có trong `dist` sau build.
- TypeScript không tìm thấy `@/`: chạy `npm ci`, kiểm tra alias trong `vite.config.ts` và `tsconfig.app.json`.
