# Nội dung chương trình THCS

Cập nhật **04/10/2026**, đọc từ D1 local sau migration `0001`–`0030`.

## Danh mục

Số dưới đây tính **tất cả nhánh được cung cấp**. Một học sinh chỉ dùng phần chung cộng **một nhánh trường đã chọn** của từng môn.

| Môn/hoạt động | Lớp 6 | Lớp 7 | Lớp 8 | Lớp 9 | Phạm vi |
|---|---:|---:|---:|---:|---|
| Toán | 9 | 8 | 9 | 9 | Chủ đề khái quát |
| Ngữ văn | 9 | 9 | 9 | 10 | Đọc, viết, nói và nghe |
| Khoa học tự nhiên | 11 | 10 | 12 | 15 | Có phi kim, vỏ Trái Đất/carbon lớp 9 |
| Lịch sử và Địa lí | 10 | 10 | 10 | 10 | Có đối chiếu TT 17/2025 |
| Giáo dục công dân | 10 | 10 | 10 | 10 | Có đối chiếu TT 17/2025 |
| Tin học | 8 | 7 | 11 | 11 | Lớp 8–9: 7 chung + 2 nhánh × 2 Topic |
| Công nghệ | 5 | 5 | 5 | 19 | Lớp 9: 4 chung + 15 mô đun × 1 Topic |
| Giáo dục thể chất | 28 | 28 | 28 | 28 | Mỗi lớp: 4 chung + 12 môn thể thao × 2 Topic |
| Nghệ thuật | 5 | 5 | 5 | 5 | Âm nhạc/Mĩ thuật; đề tài theo trường |
| Trải nghiệm, hướng nghiệp | 5 | 5 | 5 | 5 | Chủ đề khái quát |
| Ngoại ngữ 1 | 6 | 7 | 7 | 6 | **Tiếng Anh** |
| Giáo dục địa phương | 0 | 0 | 0 | 0 | Chờ tài liệu tỉnh/thành |
| Ngoại ngữ 2 | 0 | 0 | 0 | 0 | Ngoài phạm vi bản này |
| Tiếng dân tộc thiểu số | 0 | 0 | 0 | 0 | Ngoài phạm vi bản này |

**449 Topic = 330 chung + 119 theo nhánh; 67 lựa chọn = 4 Tin học + 15 Công nghệ + 48 thể thao.** Catalog giữ 56 bản ghi môn/lớp; 44/56 có Topic. Giáo dục thể chất của một học sinh có 4 Topic chung, hoặc 6 khi chọn môn thể thao; không xếp cả 12 môn.

## Đối chiếu nguồn

[Biên bản của Codex](CURRICULUM_SOURCE_AUDIT.json) ghi ID, tên, mục tiêu, URL, trang/mục, nhánh và ngày đối chiếu từng Topic; manifest ghi SHA256 của PDF đã đọc. Đây là đối chiếu các **đơn vị ôn tập rộng** với chương trình môn của Bộ GDĐT và [TT 17/2025](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/9/17-bgddt.pdf). Bản PDF môn được lưu tại cổng trường/đại học; nguồn cụ thể nằm trong manifest.

Migration `0028` sửa 12 đơn vị, giữ ID và tiến độ: Toán 6 không còn đưa lăng trụ lớp 7 vào; Lịch sử/Địa lí 6, 8, 9 cập nhật phạm vi/sửa đổi; kiến thức sức khỏe Giáo dục thể chất phù hợp từng lớp. Thêm 4 đơn vị Khoa học tự nhiên/Tiếng Anh. `0026` và `0029` bổ sung nhánh có nguồn.

`review_status='verified'` là cờ kỹ thuật cho planner. `source_reference`/`source_reviewed_on` ghi đối chiếu của Codex, **không phải chứng nhận của giáo viên hoặc bộ sách giáo khoa đầy đủ**. `estimated_minutes`/`order_index` là ước tính/nhóm của planner, không phải số tiết/thứ tự bắt buộc. Mô đun thực hành, Võ thuật, bài hát và hoạt động thể lực cụ thể cần hướng dẫn của trường.

[Hàng đợi](CURRICULUM_REVIEW_QUEUE.csv) ghi nhận owner sign-off ngày 08/10/2026 cho 449 mục catalog theo chỉ đạo trong phiên làm việc. Đây là quyết định phạm vi/nguồn của chủ dự án, không phải xác nhận sư phạm độc lập. `python scripts/export_curriculum_review.py` xuất từ D1 local; trường đối chiếu kỹ thuật tách khỏi receipt sign-off. Kết quả được giữ cho Topic không đổi; dòng đã sửa quay về `pending`. Nội dung Learning Unit vẫn được theo dõi riêng trong `document/learning-content/review-queue.json`.

## Lựa chọn và bảo toàn dữ liệu

### Quy trình người rà soát

1. Chạy `backend/.venv/bin/python scripts/export_curriculum_review.py` với D1 local đã migrate. Giữ bản sao CSV trước khi nhập kết quả.
2. Người chịu trách nhiệm nội dung ghi đúng vai trò vào `reviewer`, ngày `reviewed_on` (YYYY-MM-DD), `source_page_or_section`, `content_decision=approved` hoặc `needs_changes`. Trường hợp cần sửa phải có `notes`. Chưa rà soát giữ `pending`. Không gán owner sign-off cho giáo viên/chuyên gia ngoài.
3. Chạy `backend/.venv/bin/python scripts/validate_curriculum_reviews.py`: chặn thiếu/trùng ID, nội dung/nguồn/thời lượng đã đổi, thiếu người/ngày/mục nguồn hoặc ngày trong tương lai.
4. `--require-approved` kiểm tra mọi hàng catalog có receipt hợp lệ; nó không phê duyệt tự động và không thay thế review từng Learning Unit. CSV là biên bản, không tự cập nhật nội dung D1. Sửa nội dung qua migration mới rồi export để các dòng đổi quay về pending.

- Phụ huynh chọn tại **Thiết lập kế hoạch → Môn học → Chọn/Sửa môn → Nhánh/mô đun trường đang dạy**. Để trống thì chỉ dùng Topic chung.
- API Topic/snapshot/progress lọc lớp, môn và nhánh. D1 kiểm tra lại khi ghi task, kể cả khi lựa chọn thay đổi giữa lúc đọc và lưu.
- Nhánh/môn còn phiên chưa xong thì không thể đổi/xóa. Lưu trữ kế hoạch dừng phiên chờ; phiên đang học phải hoàn thành hoặc bỏ qua trước. Kết quả và tiến độ cũ được giữ.
- Đổi lớp cần dọn môn/mục tiêu cũ và lưu trữ các kế hoạch chưa xong. Không xóa tiến độ; dashboard dùng lớp/nhánh hiện tại, lịch sử giữ kế hoạch cũ.
- Ngoại ngữ 2/Tiếng dân tộc bị chặn ở UI/API/planner, kể cả lựa chọn cũ. Giáo dục địa phương khóa chọn chờ tỉnh/thành, nguồn và migration; Gemini không lấp chỗ trống bằng nội dung tự tạo.

## Bằng chứng local

`scripts/verify_curriculum_catalog.py` so khớp 449 bản ghi, 67 nhánh, thứ tự và FK. Cài mới 30 migration và chạy lại seed `0026`/`0028`/`0029` giữ đúng các số này.

`scripts/smoke_curriculum_variants.py` kiểm tra Tin học/Công nghệ/thể thao, quyền truy cập, ghi task sai nhánh, lưu trữ, chuyển lớp và giữ tiến độ. Đây là bằng chứng kỹ thuật local; staging và nghiệm thu trường học nằm riêng trong [kế hoạch](IMPLEMENTATION_PLAN.md).
