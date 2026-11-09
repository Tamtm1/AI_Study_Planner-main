# Nội dung học có phiên bản

## Bản local v2 — 17/10/2026

Mặc định startup/Compose/CI dùng `packs/local-v2.json` và `reviews-v2.json`; kiểm kê release hiện tại ở [coverage-v2.json](coverage-v2.json). Đây là nâng cấp additive: 304 academic unit có version 2/câu hỏi ID mới; 152 activity giữ version/hash cũ. Không sửa `local-preview.json`, receipt v1 hay attempt đã pin.

- 456 unit / 2.752 câu / 449 Topic; 304/304 academic unit có template exit, tổng 741 template exit và 2.955 biến thể toàn pack.
- 32 prerequisite được giải thích trong `dependencies-v2.json`, dùng cho những bài phụ thuộc kiến thức nền; không ép toàn bộ môn thành chuỗi. Validator kiểm tra tồn tại/scope/self/cycle; planner/catalog kiểm tra evidence và hiện lý do khóa.
- Bank hữu hạn được tạo trước từ nội dung/đáp án gốc, có đáp án/giải thích private riêng. Ưu tiên biến thể chưa dùng, sau đó quay vòng biến thể dùng lâu nhất; resume dùng instance đã pin. Không gọi AI tạo đáp án lúc kiểm tra.
- Receipt v2 được tạo đúng hash/version theo standing approval thật của chủ dự án. Ghi rõ biến thể được kiểm tra cơ học, **không có kiểm tra riêng từng bài bởi con người hoặc thẩm định độc lập của chuyên gia**. Receipt v1 chỉ dùng lại cho activity hoàn toàn không đổi hash/version.

```bash
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-v2.json validate
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-v2.json validate-reviews --reviews document/learning-content/reviews-v2.json
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-v2.json export-sql --reviews document/learning-content/reviews-v2.json --approved-only --output /tmp/learning-v2.sql
```

`scripts/build_learning_upgrade.py` biên soạn v2 từ baseline v1 và dependency map. Cờ `--owner-authorized` chỉ dùng khi có chỉ đạo owner thật cho nội dung/hash mới; không phải cách tự nhận được thẩm định chuyên môn. Sau thay đổi, validator/receipt và regression upgrade phải được kiểm tra lại. SQL có đáp án private; giữ bên server.

## Baseline v1 và workflow tác giả

Các đường dẫn và lượt authoring ngày 05–10/10 bên dưới mô tả baseline được giữ để đọc lịch sử. Chọn pack v2/receipt v2 ở các lệnh release nếu muốn nâng cấp local hiện tại.

Kho này có **456 bài với receipt owner-approved gắn đúng SHA-256**, phủ đủ 449 Topic. 53 receipt ban đầu ghi ngày 08/10/2026; 403 receipt còn lại được thêm theo chỉ đạo duyệt tất cả của chủ dự án ngày 10/10/2026. Đây là blanket owner approval; không được mô tả thành xác nhận độc lập của giáo viên/chuyên gia bộ môn.

## Dữ liệu đang có

`packs/math6-foundation.json` chứa 16 bài Toán 6, 112 câu hỏi trên 9 Topic. Mười bài đầu về số tự nhiên, chia hết/ước bội và số nguyên có ba biến thể câu hỏi đã kiểm định cấu trúc. Sáu bài về phân số, số thập phân/tỉ số, hình phẳng, hình học cơ bản, đo lường và dữ liệu vẫn mang `status=draft` trong pack nguồn; cả sáu có receipt owner approval ở `review-queue.json` để chọn vào release.

`packs/subject-foundations.json` chứa 48 bài, 288 câu hỏi cho các môn/lớp còn lại. `packs/gemini-curriculum-drafts.json` có 392 bài do Gemini tạo, 2.352 câu hỏi, mỗi bài cho một Topic còn thiếu. `packs/local-preview.json` gộp 456 bài, 2.752 câu hỏi và phủ đủ 449/449 Topic thuộc 11 môn/hoạt động, lớp 6–9. Cả 456 bài đều có receipt owner-approved; 403 receipt mới áp dụng theo blanket instruction ngày 10/10/2026 cho 11 bài draft cũ và 392 bài Gemini. Các pack nguồn vẫn giữ status draft; receipt cho phép chọn chúng vào local release. Xem `coverage.json` để biết từng Topic, nguồn và trạng thái.

152 bài Nghệ thuật, Thể chất và Trải nghiệm hướng nghiệp dùng `completion_policy=activity_evidence`. Học sinh ghi hoạt động, quyết định và phản tư; không biến một bảng tự khai thành điểm năng lực. Validator bắt buộc các bài hoạt động dùng câu trả lời mở có rubric phản tư thay cho câu trắc nghiệm tính điểm. Bài Thể chất có phương án chỉ lập kế hoạch khi không đủ điều kiện vận động, không yêu cầu thành tích, camera hoặc dữ liệu sức khỏe riêng.

Nguồn trong mỗi bài xác định chương trình và phạm vi Topic. Phần lời giải, bài đọc và ví dụ được viết mới. Tệp `review-queue.json` ghi lại 53 owner receipt theo chỉ đạo ngày 08/10 và 403 receipt theo chỉ đạo duyệt tất cả ngày 10/10/2026; không gán phê duyệt này cho giáo viên hoặc chuyên gia ngoài dự án. Nội dung AI chưa có xác nhận độc lập về chuyên môn.

## Lệnh chạy từ thư mục gốc dự án

```bash
# Tạo lại pack nguyên tác. Thay đổi nội dung sẽ làm receipt cũ không còn hợp lệ.
backend/.venv/bin/python scripts/build_learning_packs.py

# Đối chiếu schema, nguồn, phạm vi, đáp án và độ phủ mục tiêu.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json validate

# Xuất payload xem trước không có answer key/hint/rubric/biến thể riêng tư.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json preview-json --output /tmp/learning-preview.json

# Xuất release local có receipt; SQL có đáp án riêng tư, không dùng làm frontend asset.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json export-sql --reviews document/learning-content/review-queue.json --approved-only --output /tmp/learning-approved.sql

# Hoặc chủ động xuất bản xem trước, không đưa status published vào D1.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json export-sql --preview --output /tmp/learning-preview.sql

# Chạy khi Worker đã start, migrations 0031–0036 đã apply và preview được bật.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json publish --preview

# Xuất bảng kiểm từng Topic, không tạo bài học giả để lấp số lượng.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json coverage --reviews document/learning-content/review-queue.json --output document/learning-content/coverage.json

# Xuất checklist để người có chuyên môn xem và điền quyết định.
backend/.venv/bin/python scripts/learning_content.py --pack document/learning-content/packs/local-preview.json review-template --output /tmp/learning-reviews.json
```

SQL export có thể nhập qua `wrangler d1 execute DB --local --file <file.sql>` tại `cloudflare/d1-adapter`. `--approved-only` chỉ xuất bài có receipt hợp lệ; receipt stale làm lệnh thất bại. CLI không tự start server hay tự sửa DB. `dev_local.py` chọn các bài đã duyệt khi preview tắt và tự kiểm tra receipt trước import; `LEARNING_CONTENT_PREVIEW=true` bật toàn pack draft. Staging/production phải tắt preview. Các task đã bắt đầu vẫn ghim version và hash cũ; chỉnh nội dung sau khi import cần tăng version cùng ID câu hỏi theo version, không ghi đè.

## Tạo bài bằng Gemini

Mỗi request cần canonical pack có **kiến thức lõi cụ thể**, mục tiêu đo được, điều kiện an toàn và nguồn chương trình. Chỉ tên Topic và một câu mục tiêu không đủ để sinh giáo trình toàn môn. `author_draft` từ chối thiếu knowledge/objectives, trường không hợp lệ và kill switch tắt. Output luôn là draft dù model đề nghị published.

Ví dụ một bài Toán 6; API thật chỉ được gọi khi chạy lệnh `author`:

```bash
GEMINI_TIMEOUT_SECONDS=60 backend/.venv/bin/python scripts/learning_content.py author --canonical document/learning-content/canonical/math6-sets.json --topic-id 6ba62d51-ae03-5301-b8c3-018687bef817 --code MATH6.AI_SETS --output /tmp/math6-ai-draft.json
backend/.venv/bin/python scripts/learning_content.py --pack /tmp/math6-ai-draft.json validate
```

Cần `LEARNING_AUTHORING_ENABLED=true`, Gemini SDK/key/model hợp lệ. CLI nạp `backend/.env` theo đường dẫn repository, giữ giá trị đã đặt trong môi trường, không phụ thuộc thư mục terminal. Khi provider lỗi hoặc output không qua validator, không tạo/import/publish nội dung dở dang. Học sinh vẫn dùng được các bài tĩnh đã nhập.

Contract gửi Gemini được rút gọn thành title, blocks và questions có `answer_json` là chuỗi JSON. Backend giải mã, giữ cố định objective, Topic/lớp/môn, nguồn, version và trạng thái trước khi chạy schema đầy đủ. Cách này tránh để model tự tạo metadata duyệt/xuất bản và xử lí giới hạn độ phức tạp schema của provider. Biến thể dữ liệu được thêm riêng trong giai đoạn authoring/review, không chạy code do model sinh.

Lần kiểm chứng live ngày 05/10/2026 đã tạo một bản nháp Toán 6 có ba block, sáu câu, đủ warmup/practice/exit và qua validator. Bằng chứng ở `verification/gemini-authoring-live.json`, bản nháp ở `verification/gemini-math6-draft.json`. Sáu bài Toán 6 và năm bài Tiếng Anh 6 được thêm sau đó là nội dung nguyên tác trong local preview; pack nguồn giữ trạng thái draft nhưng các bài có receipt owner approval và được chọn vào release mặc định.

## Sinh nháp cho Topic còn thiếu

`scripts/bulk_author_learning.py` sinh một bài riêng cho từng Topic chưa có bài, tiếp tục từ checkpoint sau khi dừng hoặc gặp giới hạn provider, và bỏ qua Topic đã có trong preview/checkpoint. Generator dùng tiêu đề, mục tiêu và nguồn của catalog cùng kiến thức nền phù hợp lứa tuổi; nó không đọc hay trích sách giáo khoa. Schema/answer-key validator chạy ngay sau mỗi lần sinh. `HTTP 429` sẽ tạm dừng batch; nội dung đầu ra luôn là Gemini draft, không có receipt review và không được phát hành mặc định. Tự động kiểm tra cấu trúc không thay thế việc thẩm định kiến thức trước khi phát hành.

```bash
# Xem còn bao nhiêu Topic cần tạo, không gọi Gemini.
backend/.venv/bin/python scripts/bulk_author_learning.py --dry-run

# Tiếp tục hoặc bắt đầu batch; checkpoint được lưu ở packs/gemini-curriculum-drafts.json.
GEMINI_TIMEOUT_SECONDS=60 backend/.venv/bin/python scripts/bulk_author_learning.py --concurrency 4 --minimum-interval-seconds 5

# Gộp các draft đã tạo vào preview cục bộ, không sửa review receipts.
backend/.venv/bin/python scripts/build_learning_packs.py
```

## Duyệt và xuất bản

Receipt gắn `unit_id`, `version` và SHA-256 của nội dung thực thi; sửa một đáp án cũng làm receipt hết hiệu lực. Với pack hiện tại, người duyệt được ghi chính xác là chủ sở hữu dự án: 53 bài theo chỉ đạo ngày 08/10/2026 và phần còn lại theo blanket instruction ngày 10/10/2026. Phê duyệt chuyên môn độc lập bên ngoài chưa được xác nhận.

```bash
backend/.venv/bin/python scripts/learning_content.py --pack path/to/reviewed-pack.json validate-reviews --reviews path/to/real-reviews.json
backend/.venv/bin/python scripts/learning_content.py --pack path/to/reviewed-pack.json export-sql --reviews path/to/real-reviews.json --output /tmp/reviewed-learning.sql
backend/.venv/bin/python scripts/learning_content.py --pack path/to/reviewed-pack.json publish --reviews path/to/real-reviews.json
```

Không có receipt approved đúng hash thì không thể xuất release published. `--preview` chỉ đổi đường nhập local, không sinh receipt. Nội dung và câu hỏi published bị trigger D1 bảo vệ; thay đổi tạo version mới và duyệt lại. Import cùng payload có thể lặp; khác hash cùng version bị từ chối. 449 dòng duyệt catalog ở `CURRICULUM_REVIEW_QUEUE.csv` vẫn tách khỏi review bài học.

Khi phát hiện bản xuất bản có lỗi, người phụ trách thu hồi bằng version ID và lí do thực; không cần đọc lại pack từ máy người chạy. Hành động lưu audit, loại khỏi catalog cho phiên mới và giữ nội dung đã ghim của attempt cũ:

```bash
backend/.venv/bin/python scripts/learning_content.py retire --version-id VERSION_UUID --reviewer "TEN_NGUOI_PHU_TRACH" --reason "LY_DO_THU_HOI_CU_THE"
```

## Validator và kiểm chứng

Contract nằm tại `backend/app/schemas/learning_content.py`. Validator kiểm tra UUID, objective/stage coverage, nguồn HTTPS, Topic/lớp/môn, câu trùng, answer key xác định, rubric cho câu mở, biến thể dữ liệu và markup nguy hiểm. Không chạy code do Gemini sinh; template chỉ chứa danh sách biến thể đã kiểm tra.

Hash sử dụng JSON UTF-8 sắp xếp key đệ quy của `{unit,version,questions}` trong publishing payload, bỏ `content_hash`, trạng thái, review và preview flag. Số float nguyên được chuẩn hóa thành integer, khớp hashing của Worker. Đáp án, rubric, gợi ý và mọi biến thể đều nằm trong hash. `public_content` dùng allowlist để loại các trường riêng tư trước khi xem trước.

```bash
PYTHONPATH=backend backend/.venv/bin/python -m pytest backend/tests/unit/test_learning_content.py -q
```

Bộ kiểm chứng bao gồm import/reimport thật vào SQLite với toàn bộ migrations D1, xung đột version/hash, trigger published, nguồn không khớp, key sai, preview không giả duyệt, payload công khai không chứa đáp án và biến thể không chạy code. Nó xác nhận tính đúng của hệ thống nội dung; duyệt kiến thức vẫn cần người có chuyên môn.
