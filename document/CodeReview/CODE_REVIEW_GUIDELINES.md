# 🧐 Senior Software Engineer: Code Review Guidelines & Coding Standards

> **Tài liệu quy chuẩn chất lượng mã nguồn & hướng dẫn Review Code cho đội ngũ phát triển**  
> **Dự án**: AI-driven Personalization System (FastAPI + React TypeScript)  
> **Tác giả / Vai trò**: Senior Software Engineer / Tech Lead  
> **Mục tiêu**: Đảm bảo tính ổn định, dễ bảo trì (Maintainability), bảo mật (Security) và hiệu năng (Performance) cao nhất cho toàn bộ hệ thống.

---

## 1. Triết Lý & Văn Hóa Code Review (Review Philosophy)

Code review không phải là buổi "bắt lỗi" hay công kích cá nhân, mà là **chốt chặn chất lượng (Quality Gate)** và cơ hội **học hỏi lẫn nhau (Knowledge Sharing)**.

### Nguyên tắc vàng:
1. **Review Code, không Review Người**: Luôn giữ thái độ khách quan, tôn trọng, giải thích rõ *LÝ DO (Why)* thay vì chỉ ra lệnh *CẦN LÀM GÌ (What)*.
2. **Không có gì là "đương nhiên"**: Mọi logic phức tạp, thuật toán ngoại lệ, hoặc workaround đều phải có comment giải thích lý do kỹ thuật.
3. **Khen ngợi khi xứng đáng**: Nếu đồng nghiệp viết một đoạn code tinh gọn, tối ưu thuật toán xuất sắc hoặc xử lý edge-case thấu đáo, hãy để lại một lời khen `[PRAISE]`.
4. **Giới hạn kích thước PR**: Một Pull Request lý tưởng nên dưới **300 - 400 dòng thay đổi (lines of code)**. PR quá lớn (>800 dòng) làm giảm chất lượng review và tăng nguy cơ sót bug nguy hiểm.

---

## 2. Quy Chuẩn Đánh Nhãn Nhận Xét (Review Severity Taxonomy)

Khi để lại comment trên GitHub Pull Request, Reviewer **bắt buộc** gắn tiền tố sau để người tạo PR biết mức độ ưu tiên xử lý:

| Nhãn Tiền Tố | Ý Nghĩa & Mức Độ Ảnh Hưởng | Yêu Cầu Bắt Buộc |
|---|---|---|
| `[BLOCKER]` | Lỗi nghiêm trọng: Lỗ hổng bảo mật, rò rỉ dữ liệu, memory leak, crash ứng dụng hoặc sai lệch hoàn toàn nghiệp vụ. | **Bắt buộc sửa**. Không được phép merge PR nếu chưa giải quyết. |
| `[MAJOR]` | Vi phạm kiến trúc phân lớp, code duplication lớn, query N+1, thiếu xử lý lỗi ngoại lệ (exception handling) hoặc thiếu test case quan trọng. | **Bắt buộc sửa** trước khi release production. |
| `[MINOR]` | Naming chưa chuẩn, logic có thể tối ưu gọn gàng hơn, thiếu type annotation rõ ràng, comment chưa đầy đủ. | Nên sửa để codebase sạch đẹp hơn. |
| `[NITPICK]` | Vấn đề thẩm mỹ nhỏ: Dư dòng trắng thừa, typo trong comment, import chưa sắp xếp alphabet (nếu linter chưa bắt). | Có thể sửa ngay hoặc tạo task refactor sau, không chặn merge. |
| `[QUESTION]` | Thắc mắc vì sao chọn cách implement này, cần làm rõ ngữ cảnh nghiệp vụ. | Tác giả cần giải thích rõ ràng. |
| `[PRAISE]` | Đoạn code xử lý rất khéo léo, clean và dễ đọc! | Động viên tinh thần đồng đội. |

---

## 3. Quy Chuẩn Code Backend (FastAPI / Python 3.11)

### 3.1. Kiến Trúc Phân Lớp Tuyệt Đối (Strict Layered Architecture)
Luồng xử lý bắt buộc phải tuân theo 1 chiều duy nhất:
$$\text{Endpoint (Router)} \longrightarrow \text{Service (Business Logic)} \longrightarrow \text{Repository (Database Access)} \longrightarrow \text{SQLAlchemy Model}$$

- ❌ **CẤM**: Viết câu lệnh truy vấn database (`db.execute`, `select(...)`) trực tiếp trong file Endpoint (`app/api/`). Mọi câu truy vấn DB **bắt buộc** phải nằm trong `app/repositories/`.
- ❌ **CẤM**: Trả trực tiếp SQLAlchemy ORM Model về client. Luôn phải serialize thông qua Pydantic Schema (`response_model=...`) để kiểm soát dữ liệu trả về và tránh rò rỉ các trường nhạy cảm như `hashed_password`.
- ❌ **CẤM**: Viết logic nghiệp vụ (tính toán SM-2, sinh prompt AI, kiểm tra quyền sở hữu) trong Repository. Repository chỉ đơn thuần làm nhiệm vụ tương tác với Database.

### 3.2. Quy Tắc Lập Trình Bất Đồng Bộ (Async/Await Rules)
- ❌ **CẤM GỌI HÀM BLOCKING SYNC TRONG HÀM `async def`**:
  ```python
  # ❌ SAI: Hàm time.sleep, requests.get làm block toàn bộ Event Loop của FastAPI!
  async def get_study_data():
      time.sleep(2)
      res = requests.get("https://external-api.com")
  
  # ✅ ĐÚNG: Dùng thư viện async tương ứng
  async def get_study_data():
      await asyncio.sleep(2)
      async with httpx.AsyncClient() as client:
          res = await client.get("https://external-api.com")
  ```
- Mọi thao tác I/O với database qua `asyncpg` phải luôn có `await`.
- Khởi tạo transaction rõ ràng với context manager:
  ```python
  async with session.begin():
      # Các thao tác ghi CSDL đảm bảo tính toàn vẹn (Atomic Transaction)
      await repo.create(...)
  ```

### 3.3. Tối Ưu Hóa Truy Vấn Database & Tránh Lỗi N+1
- Khi load quan hệ cha-con (One-to-Many, Many-to-Many), **bắt buộc** dùng `selectinload` hoặc `joinedload`:
  ```python
  # ❌ SAI: Gây ra N+1 queries khi lặp qua danh sách plans
  stmt = select(StudyPlan)
  
  # ✅ ĐÚNG: Eager loading quan hệ tasks đi kèm trong 1 query tối ưu
  stmt = select(StudyPlan).options(selectinload(StudyPlan.tasks))
  ```
- Mọi trường dùng để tìm kiếm thường xuyên (`user_id`, `created_at`, `status`) hoặc Foreign Key bắt buộc phải được đánh **Index** trong SQLAlchemy Model (`index=True`).

### 3.4. Xử Lý Lỗi Ngoại Lệ & HTTP Status Codes (Exception Handling)
- ❌ **CẤM**: Bắt ngoại lệ chung chung và nuốt lỗi:
  ```python
  # ❌ CỰC KỲ NGUY HIỂM: Giấu nhẹm lỗi hệ thống
  try:
      do_something()
  except Exception:
      pass
  ```
- ✅ **ĐÚNG**: Bắt đúng exception cụ thể, ghi log bằng logger và ném `HTTPException` với status code chuẩn RESTful:
  - `400 Bad Request`: Input đầu vào không hợp lệ về mặt logic nghiệp vụ.
  - `401 Unauthorized`: Chưa cung cấp token hoặc token hết hạn/không hợp lệ.
  - `403 Forbidden`: Token hợp lệ nhưng user không có quyền can thiệp vào tài nguyên của user khác (IDOR protection).
  - `404 Not Found`: Không tìm thấy bản ghi.
  - `409 Conflict`: Dữ liệu bị trùng lặp (ví dụ: email đã được đăng ký).
  - `500 Internal Server Error`: Lỗi phát sinh ngoài dự kiến từ hệ thống.

### 3.5. Bảo Mật & Xác Thực (Security & Auth)
- Mật khẩu **phải** được băm bằng thuật toán bảo mật cao (`bcrypt` hoặc `argon2`), không bao giờ lưu plain text.
- Không bao giờ hardcode `SECRET_KEY`, `GEMINI_API_KEY`, mật khẩu DB trong mã nguồn. Toàn bộ phải đọc qua `app/core/config.py` từ `.env`.
- Mọi endpoint thao tác với dữ liệu cá nhân phải kiểm tra quyền sở hữu:
  ```python
  if goal.user_id != current_user.id:
      raise HTTPException(status_code=403, detail="Không có quyền truy cập mục tiêu này")
  ```

---

## 4. Quy Chuẩn Code Frontend (React 19 / TypeScript / Vite)

### 4.1. TypeScript Strictness & Tránh `any`
- ❌ **CẤM DÙNG `any`**: Sử dụng `any` làm mất đi hoàn toàn sức mạnh kiểm soát lỗi thời điểm biên dịch của TypeScript.
  ```typescript
  // ❌ SAI:
  const handleData = (res: any) => console.log(res.data);

  // ✅ ĐÚNG: Định nghĩa interface/type rõ ràng cho payload
  interface StudyPlanResponse {
    id: string;
    title: string;
    totalHours: number;
  }
  const handleData = (res: ApiResponse<StudyPlanResponse>) => console.log(res.data);
  ```
- Nếu kiểu dữ liệu chưa xác định rõ ngay lập tức, dùng `unknown` kết hợp type guard (Zod validation hoặc `typeof`).

### 4.2. Phân Tách Quản Lý Trạng Thái (State Management Separation)
Tránh việc lạm dụng hoặc lưu trữ trùng lặp trạng thái (State Duplication):

1. **Local UI State (`useState`)**: Chỉ dùng cho trạng thái cục bộ của component (mở/đóng modal, toggle tab, giá trị input tạm thời).
2. **Global Client State (Zustand)**: Chỉ dùng cho dữ liệu client toàn cục cần truy cập ở nhiều trang độc lập (thông tin user đăng nhập, JWT token, trạng thái thu gọn sidebar).
3. **Server Cache State (TanStack React Query)**: Mọi dữ liệu lấy từ API backend (danh sách goals, lịch học, lịch sử làm bài) **phải** dùng React Query:
   - Tận dụng cơ chế `staleTime`, `cacheTime`.
   - Tự động gọi `queryClient.invalidateQueries({ queryKey: [...] })` sau mỗi Mutation (Create/Update/Delete) để giao diện luôn đồng bộ với DB.

### 4.3. Hiệu Năng & Tối Ưu Rendering (React Performance)
- Luôn cung cấp `key` duy nhất và ổn định khi render danh sách (`map()`):
  ```tsx
  // ❌ SAI: Dùng index làm key khi danh sách có thể sắp xếp, xóa, thêm mới
  {items.map((item, index) => <ItemCard key={index} data={item} />)}

  // ✅ ĐÚNG: Dùng ID duy nhất của bản ghi
  {items.map((item) => <ItemCard key={item.id} data={item} />)}
  ```
- Tránh tạo hàm mới inline trong các component con phức tạp nhận callback nếu nó gây ra re-render không cần thiết.
- Tận dụng `lazy()` và `Suspense` cho các Route trang lớn để giảm kích thước bundle ban đầu.

### 4.4. Trải Nghiệm Người Dùng (UX & Error States)
- Mọi thao tác bất đồng bộ (gọi API) bắt buộc phải có 3 trạng thái giao diện rõ ràng:
  1. **Loading**: Sử dụng Skeleton hoặc Spin của Ant Design (tránh màn hình trống trơn).
  2. **Error**: Hiển thị thông báo lỗi thân thiện (Ant Design `message.error` hoặc `Alert`), không để trang bị crash trắng màn hình.
  3. **Empty State**: Khi danh sách rỗng, hiển thị component `Empty` hướng dẫn người dùng tạo mới.

---

## 5. Quy Chuẩn Git, Commit & Pull Request

### 5.1. Đặt Tên Commit Chuẩn (Conventional Commits)
Format bắt buộc: `<type>(<scope>): <mô tả ngắn gọn bằng tiếng Anh hoặc tiếng Việt rõ nghĩa>`

- `feat(goal)`: Thêm tính năng tạo mục tiêu học tập theo tuần
- `fix(auth)`: Sửa lỗi không tự động refresh token khi gặp mã lỗi 401
- `refactor(scheduler)`: Tối ưu thuật toán phân bổ thời gian OR-Tools
- `perf(query)`: Đánh index cho bảng study_plans để tăng tốc độ load
- `test(sm2)`: Bổ sung unit test cho thuật toán lặp lại ngắt quãng SM-2
- `docs(readme)`: Cập nhật tài liệu hướng dẫn setup môi trường local
- `chore(deps)`: Cập nhật phiên bản Ant Design lên 5.x

### 5.2. Nội Dung Mô Tả Pull Request (PR Template)
Mỗi PR khi tạo trên GitHub cần có phần tóm tắt ngắn gọn:

```markdown
### 📝 Tóm tắt thay đổi
- Mô tả 1-3 gạch đầu dòng về những gì PR này thực hiện.

### 🎯 Mục đích & Ngữ cảnh
- Giải quyết issue nào hoặc đáp ứng yêu cầu nghiệp vụ gì?

### 🧪 Đã kiểm thử như thế nào?
- [x] Đã chạy unit tests (pytest / oxlint pass 100%)
- [x] Đã kiểm tra thủ công luồng UI trên trình duyệt Chrome
- [x] Đã test trên mobile / màn hình nhỏ (nếu là UI)

### 📸 Ảnh chụp màn hình / Video (Nếu có thay đổi UI)
```

---

## 6. Senior Dev Quick Review Checklist (Bảng Kiểm Nhanh)

Trước khi bấm nút **Approve Pull Request**, Senior Reviewer sẽ quét qua checklist sau:

| Danh mục | Câu hỏi kiểm tra | Đạt? |
|---|---|:---:|
| **Kiến trúc** | Code có đặt đúng tầng (Router / Service / Repository)? Không bị rò rỉ logic? | [ ] |
| **Hiệu năng** | Có dính query N+1 không? Có loop lồng nhau $O(n^2)$ không cần thiết không? | [ ] |
| **Bất đồng bộ** | Có lệnh sync blocking nào nằm trong hàm `async def` của backend không? | [ ] |
| **Bảo mật** | Có hardcode secret/token không? Đã validate dữ liệu đầu vào và kiểm tra quyền sở hữu user chưa? | [ ] |
| **TypeScript** | Có xuất hiện kiểu `any` không? Interface và Props đã được type đầy đủ chưa? | [ ] |
| **Quản lý lỗi** | Có khối `except: pass` hoặc promise bị bỏ rơi không catch lỗi không? | [ ] |
| **Trải nghiệm UI** | Thao tác bất đồng bộ đã có Skeleton/Loading và Toast báo lỗi chưa? | [ ] |
| **Kiểm thử** | Code mới đã có Unit Test tương ứng đi kèm chưa? CI pipeline có xanh không? | [ ] |
| **Clean Code** | Tên biến/hàm có tự giải thích được ý nghĩa không? Có xóa bỏ code thừa/console.log debug chưa? | [ ] |

---

> *"Code sạch không phải là code được viết trong một ngày, mà là code mà bất kỳ thành viên nào trong team đọc lại sau 6 tháng vẫn hiểu ngay lập tức mà không cần hỏi người viết."*
