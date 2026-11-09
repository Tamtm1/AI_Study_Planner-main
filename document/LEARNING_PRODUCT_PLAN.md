# Kế hoạch nâng cấp StudyPlanner thành sản phẩm học tập hoàn chỉnh

Cập nhật trạng thái: **17/10/2026**. Phạm vi của tài liệu này là hoàn thiện sản phẩm ở local trên kiến trúc hiện có: React → FastAPI → Worker → D1. Triển khai cloud tiếp tục để sau theo yêu cầu hiện tại.

Tài liệu này là kế hoạch thực thi tiếp theo của dự án. Các phần auth, hồ sơ, lịch, mục tiêu, planner, task, báo cáo và D1 đã hoàn thành được giữ lại. Phần cần xây mới là **Learning Engine**: nội dung học tương tác, bài làm, bằng chứng học tập, đánh giá và trợ lý Gemini có giới hạn.

### Cập nhật sau audit A1–A12 — 17/10/2026

Đã triển khai review rubric phụ huynh, luyện lại an toàn, heartbeat, giữ completion gốc, planner v7/preview chung, prerequisite và bank biến thể v2, nhãn nguồn đúng, analytics và các regression. Migration mới `0036` additive; nội dung v1/attempt cũ được giữ. Pack v2 có 456 unit, 32 prerequisite và exit bank cho đủ 304 bài đánh giá.

Kết quả kiểm chứng từng A1–A12 nằm trong [COMPLETION_CHECKLIST.md](COMPLETION_CHECKLIST.md), [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md) và [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md). Contract thực tế ở [LEARNING_CONTRACT.md](LEARNING_CONTRACT.md) là tham chiếu cho các bổ sung review/thời gian/preview, thay phần đề xuất ban đầu bên dưới khi khác nhau.

Docker Compose thật và restore D1 đã được chạy trên state/volume cô lập. Screen-reader thủ công còn chưa xác minh do quyền công cụ; hosted CI và deploy nằm ngoài lượt local. Approval nội dung là standing owner sign-off đúng hash/version, không phải thẩm định chuyên môn độc lập.

### Bảng thực thi tổng quát

| Phase | Kết quả bàn giao | Phụ thuộc | Cổng để chuyển phase |
|---|---|---|---|
| L0 | Contract nội dung, câu hỏi, attempt, API và tương thích task cũ | MVP hiện tại | Contract được review, baseline D1/E2E đã lưu |
| L1 | Kho nội dung có version và 10 unit Toán 6 mẫu | L0 | Content đã duyệt, validator sạch, API không lộ đáp án |
| L2 | Study Player và vòng đời attempt hoàn chỉnh | L1 | Học/resume/submit được; không thể bấm hoàn thành giả |
| L3 | Scoring, evidence, Mastery v2 và lịch ôn | L2 | Kết quả thật thay đổi progress/planner đúng, retry không ghi đôi |
| L4 | Gemini Authoring và Tutor có giới hạn | L1–L3 | Tắt Gemini vẫn học được; bật Gemini không thể tự sửa điểm/mastery |
| L5 | Nội dung cho toàn bộ môn trong phạm vi | L1–L4 | Mỗi Topic có unit published hoặc quyết định loại khỏi phạm vi |
| L6 | Báo cáo, vận hành nội dung và polish UI/UX | L3–L5 | Hai vai trò hiểu đúng dữ liệu; mobile/theme/accessibility đạt |
| L7 | Nghiệm thu toàn bộ local | L0–L6 | Migration, security, E2E, backup/restore và tài liệu đều qua |

Đường găng là `L0 → L1 → L2 → L3 → L4 → L5 → L6 → L7`. Có thể làm thiết kế UI, validator và golden content song song, nhưng không mở rộng hàng loạt nội dung trước khi schema, Study Player và scorer đã ổn định.

### Lịch sử triển khai — 10/10/2026 (xem cập nhật 17/10 ở trên)

Các phase bên dưới mô tả yêu cầu nghiệm thu đầy đủ. Trạng thái chạy được và bằng chứng được duy trì trong [LEARNING_ACCEPTANCE.md](LEARNING_ACCEPTANCE.md); checkbox yêu cầu chưa được tự xem là hoàn tất chỉ vì code đã có.

| Phase | Trạng thái hiện tại |
|---|---|
| L0 | Hợp đồng, feature flags, migrations additive, tương thích luồng cũ và baseline: đã nghiệm thu kỹ thuật local. |
| L1 | Kho version/hash, validator, preview/review/publish: đủ 456 unit có owner receipt khớp hash trên 449/449 Topic; 403 receipt mới được tạo theo blanket owner approval ngày 10/10. Không có review chuyên môn độc lập. |
| L2 | Study Player, attempt, resume/retry, hoạt động bắt buộc, chấm server và kết quả: E2E local qua 5 cấu hình desktop/mobile Chromium/Firefox/WebKit. |
| L3 | Evidence, mastery/planner policy, review trễ, giới hạn phiên và báo cáo đã có test; activity/skip/tự khai không tự tăng mastery. |
| L4 | Tutor/Authoring, quota/cache/audit/schema/fallback đã kiểm tra; Authoring từng tạo draft qua Gemini live ngày 05/10. Smoke cấu hình hiện tại không gửi request. |
| L5 | **Đủ nội dung và owner receipt cho local release:** 449/449 Topic có unit; 456/456 unit có receipt owner approval. Việc phê duyệt hàng loạt không phải xác nhận sư phạm/chuyên môn độc lập. |
| L6 | Trang học, curriculum, báo cáo, responsive/theme, keyboard flow và CLI nội dung đã kiểm tra tự động. Screen-reader audit thủ công và analytics tổng hợp còn mở. |
| L7 | **Chưa đóng:** Python 143, Worker 39, frontend lint/build, storage/HTTP smoke trước đó và 45/45 lượt Playwright local đã qua. Preview content phủ đủ Topic; Compose thật, screen-reader audit và analytics còn mở; hosted CI chưa có kết quả. |

Stack local mặc định nhập đủ 456 unit có receipt hợp lệ, phủ 449/449 Topic. 392 bài được Gemini tạo ở trạng thái draft; chủ dự án sau đó đã duyệt toàn bộ unit theo hash ngày 10/10. `LEARNING_CONTENT_PREVIEW=true` vẫn dành cho acceptance path muốn nhập chúng như draft preview. Chưa có review độc lập của giáo viên/chuyên gia.

### Các vấn đề hiện tại và quyết định xử lý

| Vấn đề đã thấy khi test | Quyết định trong bản hoàn chỉnh |
|---|---|
| Task chỉ có đoạn gợi ý và nút hoàn thành | Task mở Study Player có nội dung, luyện tập và exit ticket bắt buộc |
| Có thể tự khai phút/confidence để tăng tiến độ | Chỉ evidence do backend chấm mới cập nhật Mastery v2; tự đánh giá là tín hiệu phụ |
| Gợi ý AI lặp, quá ngắn hoặc hiện mã như `GOAL_SUBJECT` | Gợi ý dài chuyển vào bài; mọi enum có nhãn người dùng; content qua schema/preview |
| Chưa rõ Gemini thật có chạy hay chỉ fallback | Thêm trạng thái provider, live smoke và audit generation; UI phân biệt nội dung duyệt, AI live và fallback |
| Cho Gemini sinh cả bài dễ sai kiến thức | Gemini sinh draft/biến thể; canonical data, đáp án, rubric và publish do hệ thống/người duyệt kiểm soát |
| Một tối có thể bị dồn nhiều phiên cùng môn | Planner thêm giới hạn mật độ môn/phiên, khoảng nghỉ và trả conflict rõ khi lịch không đủ |
| Bảng task rộng và khó đọc | Đổi sang agenda/card theo ngày; một CTA chính; Study Player focus layout riêng |
| Báo cáo coi hoàn thành như đã hiểu | Tách participation, submission, assessment, provisional mastery và confirmed mastery |
| Gemini lỗi sẽ làm đứt luồng nếu phụ thuộc live | Mỗi unit published có lesson/hint/exit ticket tĩnh; Tutor là lớp hỗ trợ có fallback |
| 449 Topic mới là catalog rộng, chưa phải bài học | Chia thành Learning Unit 15–30 phút, version hóa, duyệt và chỉ planner unit đã published |

## 1. Quyết định sản phẩm

Phiên bản hiện tại là hệ thống lập lịch có gợi ý học. Một task chỉ có chủ đề, thời gian, đoạn hướng dẫn và nút hoàn thành; học sinh tự khai số phút, độ khó và mức ghi nhớ. Cách này chưa đủ để xác nhận học sinh đã học hoặc hiểu bài.

Phiên bản mới phải thực hiện được luồng sau:

```text
Phụ huynh cấu hình mục tiêu và thời gian
  → Planner xếp phiên theo Learning Unit đã xuất bản
  → Học sinh mở Study Player
  → Khởi động → Học → Thực hành → Kiểm tra cuối phiên
  → Backend chấm phần có đáp án chuẩn và lưu bằng chứng
  → Gemini giải thích lỗi, đưa gợi ý và cá nhân hóa trong giới hạn
  → Mastery v2 và lịch ôn được cập nhật từ kết quả thật
  → Phụ huynh thấy tham gia, hoàn thành và nắm vững là ba chỉ số riêng
```

Các nguyên tắc bắt buộc:

1. Dữ liệu chương trình, mục tiêu học, kiến thức lõi, đáp án và rubric là dữ liệu chuẩn có phiên bản; Gemini không được tự thay đổi.
2. Gemini tạo bản nháp nội dung, cách giải thích, ví dụ, gợi ý và biến thể luyện tập; mọi output đi qua schema, validator và cơ chế fallback.
3. Học sinh không được tăng mastery chỉ bằng nút hoàn thành hoặc tự khai mức nhớ.
4. Đáp án không được gửi xuống trình duyệt trước khi học sinh nộp bài.
5. Nội dung một phiên đã bắt đầu phải cố định theo version, kể cả khi bản nội dung mới được xuất bản sau đó.
6. Không dùng camera, giám sát tab hoặc kết luận gian lận tự động. Dùng câu hỏi biến thể, bằng chứng bài làm và bài ôn trễ để tăng độ tin cậy.
7. Chỉ số mastery là ước lượng hỗ trợ lập kế hoạch, không phải điểm chính thức của nhà trường.

## 2. Điều kiện để gọi là hoàn thành

### 2.1. Hoàn thành về chức năng

- Học sinh mở được task thành một phiên học riêng, có mục tiêu, nội dung, hoạt động bắt buộc, kiểm tra và trang kết quả.
- Task mới chỉ chuyển `completed` sau khi attempt hợp lệ được nộp; retry/mất mạng không tạo hai attempt hoặc tăng mastery hai lần.
- Câu trắc nghiệm, nhiều lựa chọn, đúng/sai, ghép cặp và số học được chấm xác định ở backend.
- Câu trả lời ngắn có rubric; nếu chỉ được Gemini đánh giá thì phải gắn nhãn AI và không được dùng như điểm chính thức.
- Mastery, lỗi kiến thức và ngày ôn được cập nhật từ evidence; confidence chỉ là tín hiệu phụ.
- Gemini có fallback; thiếu key, timeout, quota hoặc output sai vẫn học và nộp bài được.
- Phụ huynh phân biệt được `đã tham gia`, `đã hoàn thành`, `kết quả kiểm tra`, `nắm vững tạm thời` và `nắm vững đã xác nhận qua ôn lại`.
- Task/kế hoạch cũ vẫn đọc được theo chế độ legacy; dữ liệu hoàn thành cũ không bị viết lại.

### 2.2. Hoàn thành về nội dung

- Mỗi Topic nằm trong phạm vi phát hành phải có ít nhất một Learning Unit đã `published`; Topic rộng phải được chia thành nhiều unit 15–30 phút.
- Mỗi unit có mục tiêu đo được, kiến thức lõi, nguồn, ít nhất một hoạt động luyện tập và một exit ticket có đáp án/rubric.
- Tất cả unit và câu hỏi ảnh hưởng mastery phải qua validator và quy trình duyệt nội dung.
- Topic chưa có nội dung học không được planner tạo task giả; UI báo rõ chưa hỗ trợ.
- Chỉ được gọi là sẵn sàng dùng chính thức tại trường khi có nghiệm thu sư phạm phù hợp. Chủ dự án đã chấp thuận phạm vi/catalog 449 Topic và phê duyệt 456 unit theo hash, gồm 403 receipt theo blanket instruction ngày 10/10/2026. Đây không được hiểu là xác nhận chuyên môn của giáo viên; cần review sư phạm độc lập trước khi dùng như chương trình chính thức.
- Hàng đợi 449 Topic hiện tại duyệt phạm vi/catalog; nó không thay thế review Learning Unit. Mỗi version bài học và ngân hàng câu hỏi mới vẫn cần review riêng theo content hash.

### 2.3. Hoàn thành về chất lượng local

- Migration cài mới và nâng cấp từ D1 hiện tại đều qua; backup/restore vẫn giữ toàn bộ dữ liệu.
- Unit, Worker transaction, integration, E2E desktop/mobile và hai theme qua trên các luồng học mới.
- Không có mock trong luồng chạy thật, không lộ đáp án trong API session, không lộ PII/API key trong log hoặc prompt.
- Có bằng chứng Gemini live, fallback, hết quota, output sai schema và retry sau mất kết nối.

## 3. Luồng người dùng sau nâng cấp

### 3.1. Phụ huynh

Luồng cấu hình hồ sơ, môn, mục tiêu, lịch và giới hạn hiện tại được giữ. Khi tạo kế hoạch:

1. Planner chỉ chọn Topic có Learning Unit phù hợp lớp/nhánh và trạng thái `published`.
2. Task lưu `learning_unit_id`, `learning_unit_version_id` và `completion_policy`.
3. Phụ huynh thấy mục tiêu của phiên, loại hoạt động, độ khó dự kiến và trạng thái nội dung.
4. Phụ huynh có thể dời/tái tạo phiên theo quy tắc hiện tại; phiên đã có attempt hoặc đang học được giữ nguyên.
5. Báo cáo hiển thị kết quả theo mục tiêu kiến thức, lỗi thường gặp, số lần dùng gợi ý và kết quả ôn lại; không hiển thị toàn bộ hội thoại riêng tư của học sinh với Tutor.

### 3.2. Học sinh

Danh sách task chỉ là nơi chọn phiên. Nút `Bắt đầu` mở route:

```text
/student/tasks/:taskId/learn
```

Study Player có các bước:

1. **Mục tiêu:** nêu học xong phải làm được gì và thời gian từng phần.
2. **Khởi động:** 1–2 câu ngắn để kích hoạt kiến thức cũ; chưa dùng để phạt điểm.
3. **Học:** giải thích theo block, ví dụ mẫu, hình/bảng/thẻ ghi nhớ tùy môn.
4. **Thực hành:** học sinh phải nhập/chọn/sắp xếp câu trả lời; có gợi ý theo cấp.
5. **Kiểm tra cuối phiên:** 3–5 câu phủ mục tiêu chính, không hiện đáp án trước khi nộp.
6. **Kết quả:** điểm theo mục tiêu, giải thích lỗi, phần cần ôn và ngày ôn dự kiến.
7. **Tự đánh giá:** confidence và difficulty vẫn được thu thập nhưng có nhãn rõ là tự đánh giá.

Autosave giữ bước hiện tại và câu trả lời nháp. Reload hoặc đổi thiết bị tiếp tục attempt còn mở. Chỉ cho một attempt đang hoạt động trên một task; request có idempotency key.

### 3.3. Trạng thái

`study_tasks.status` tiếp tục quản lý lịch: `pending → in_progress → completed|skipped`; `missed` có thể quay lại `in_progress` qua Học bù.

Attempt có state riêng:

```text
not_started → in_progress → submitted → graded
                         ↘ abandoned
```

- `in_progress`: đã mở Study Player.
- `submitted`: đã nộp đủ hoạt động bắt buộc, không còn sửa câu trả lời dùng để chấm.
- `graded`: backend đã ghi score/evidence/mastery một lần.
- `abandoned`: học sinh thoát phiên và chủ động bỏ; không tăng mastery.

Task chỉ thành `completed` khi attempt đạt `graded`, ngoại trừ task legacy hoặc hoạt động thực hành có chính sách bằng chứng riêng.

### 3.4. Mật độ lịch học

Trang giới hạn của phụ huynh bổ sung `số phiên tối đa/ngày`, `số unit mới tối đa của cùng môn/ngày` và `khoảng nghỉ tối thiểu`; Worker kiểm tra lại, không tin riêng UI. Mặc định sản phẩm:

- tối đa 3 phiên chính/ngày;
- tối đa 1 unit mới của cùng môn/ngày; review ngắn là ngoại lệ có nhãn riêng;
- không có hai phiên cùng môn liên tiếp;
- nghỉ ít nhất 10 phút giữa hai phiên;
- vẫn tuân thủ tổng phút/ngày, giờ trường, giờ ngủ và khung rảnh hiện có.

Khi mục tiêu không thể xếp trong giới hạn, planner trả kế hoạch một phần cùng lý do `INSUFFICIENT_STUDY_CAPACITY` và gợi ý phụ huynh điều chỉnh. Không dồn bốn phiên cùng môn vào một tối để cố lấp chỉ tiêu.

## 4. Mô hình nội dung học

### 4.1. Topic và Learning Unit

`curriculum_topics` tiếp tục là bản đồ chương trình rộng. Không dùng một Topic rộng làm nguyên một bài. Thêm `learning_units` để chia Topic thành đơn vị có thể học trong 15–30 phút.

Ví dụ Topic `Phản ứng và phương trình hóa học` được chia thành:

1. Dấu hiệu của phản ứng hóa học.
2. Chất phản ứng và sản phẩm.
3. Viết sơ đồ phản ứng.
4. Lập phương trình hóa học cơ bản.
5. Cân bằng và vận dụng.

### 4.2. Contract của một version nội dung

Mỗi version phải có:

- Metadata: lớp, môn, Topic, độ khó, thời lượng, ngôn ngữ, schema version.
- Mục tiêu đo được và kiến thức tiên quyết.
- Kiến thức lõi/định nghĩa/công thức/safety note có nguồn.
- Các block: `explanation`, `worked_example`, `flashcards`, `concept_map`, `guided_practice`, `independent_practice`, `summary`.
- Câu khởi động và exit ticket.
- Các hiểu nhầm thường gặp và remediation tương ứng.
- Answer key/rubric tách khỏi payload gửi cho học sinh.
- Nguồn, người duyệt, ngày duyệt, content hash và prompt/model version nếu có AI tham gia.

Nội dung hiển thị có thể lưu JSON để linh hoạt, nhưng metadata, question, answer, version và trạng thái xuất bản phải tách rõ để truy vấn và bảo mật.

### 4.3. Template theo nhóm môn

| Nhóm | Môn | Hoạt động chính | Cách đánh giá |
|---|---|---|---|
| A — đáp án xác định | Toán, Tiếng Anh, Tin học, phần định lượng KHTN | số học, điền từ, sắp xếp, ghép cặp, trắc nghiệm, đọc hiểu | backend chấm xác định |
| B — hỗn hợp | Ngữ văn, Lịch sử và Địa lí, GDCD, Công nghệ, phần giải thích KHTN | chọn bằng chứng, giải thích ngắn, phân tích tình huống | đáp án/rubric chuẩn; AI phản hồi có giới hạn |
| C — hoạt động/sản phẩm | Nghệ thuật, Thể chất, Trải nghiệm hướng nghiệp | checklist, phản tư, sản phẩm/tệp hoặc xác nhận hoạt động | completion evidence; không suy diễn điểm học lực |

Không dùng một template câu hỏi chung cho mọi môn.

## 5. Vai trò Gemini

### 5.1. Chế độ Authoring — tạo bản nháp trước khi xuất bản

Đầu vào chỉ gồm dữ liệu chuẩn đã chọn:

- lớp, môn, Topic và Learning Unit;
- mục tiêu, kiến thức lõi, công thức/safety note và nguồn;
- template môn, thời lượng, mức khó và loại câu hỏi được phép.

Gemini tạo JSON gồm cách giải thích, ví dụ, flashcard, bài luyện, feedback mẫu và hiểu nhầm thường gặp. Pipeline:

```text
Canonical pack
  → Gemini draft
  → JSON/schema validation
  → kiểm tra ID/phạm vi/độ dài/ngôn ngữ
  → answer/rubric validator
  → kiểm tra trùng lặp và safety
  → trạng thái draft/needs_review
  → người phụ trách approve hoặc changes_requested
  → published version
```

Gemini không ghi trực tiếp nội dung `published`. Tạo lại draft không được ghi đè version đang dùng. Mọi chỉnh sửa sau duyệt tạo version mới; publisher có thể thu hồi một release có lỗi nhưng attempt cũ vẫn giữ snapshot để đối soát.

### 5.2. Chế độ Runtime Tutor — hỗ trợ trong phiên

Tutor chỉ nhận context của unit hiện tại, rubric được phép, câu trả lời của chính attempt, lớp và các tín hiệu số cần thiết. Không gửi tên/email/lịch đầy đủ hoặc ghi chú tự do từ phiên khác.

Tutor được phép:

- giải thích dễ hơn;
- cho ví dụ khác cùng mục tiêu;
- đưa gợi ý theo ba cấp, không đưa đáp án ngay cấp đầu;
- chỉ ra bước sai và hỏi câu dẫn dắt;
- tạo bài luyện tương tự trong loại đã được whitelist;
- tóm tắt lỗi và đề xuất phần ôn.

Sau phiên, Gemini có thể tạo bản tóm tắt có cấu trúc từ score/evidence để phụ huynh dễ đọc. Bản tóm tắt phải dẫn lại objective và số liệu nguồn, gắn nhãn AI và không được tạo thêm điểm hoặc kết luận ngoài evidence.

Tutor không được phép:

- thay đổi đáp án chuẩn/rubric/mục tiêu;
- tự đánh dấu task hoàn thành;
- tự ghi mastery;
- trả lời ngoài unit hoặc đóng vai tư vấn sức khỏe/tâm lý;
- tạo hướng dẫn thí nghiệm nguy hiểm ngoài safety note đã duyệt;
- tiết lộ answer key trước khi câu được nộp.

### 5.3. Chấm bài và feedback

- Câu có đáp án xác định được chấm bằng code/answer key.
- Câu tự luận ngắn dùng rubric có các tiêu chí cụ thể. Gemini trả `criterion_scores`, bằng chứng trích từ câu trả lời, feedback và confidence.
- Điểm AI confidence thấp hoặc output lệch schema chuyển `needs_review` hoặc chỉ dùng làm feedback; không cập nhật mastery như kết quả chắc chắn.
- Mọi AI output lưu model, prompt version, input hash, output hash, latency và trạng thái; không lưu key.

### 5.4. Chi phí, độ trễ và fallback

- Nội dung nền được tạo trước, version hóa và cache; không sinh lại toàn bài mỗi lần mở.
- Một session load không phụ thuộc Gemini live. Tutor là thao tác tùy chọn; lỗi Tutor không làm mất bài.
- Cache theo `unit_version + action + sanitized context hash` cho giải thích chung; không cache câu trả lời riêng giữa học sinh.
- Dùng quota theo phụ huynh/học sinh/ngày và theo attempt; trả thông báo rõ khi hết lượt.
- Mặc định tối đa ba lượt hỗ trợ live mỗi attempt, cấu hình được theo môi trường; thêm timeout, circuit breaker và kill switch riêng cho Authoring/Tutor.
- Fallback gồm giải thích đã xuất bản, hint tĩnh, worked example và feedback theo answer key.

Backend công bố trạng thái an toàn `disabled|misconfigured|ready|degraded` cho từng khả năng Authoring/Tutor, không trả key. `ready` yêu cầu SDK, key và model hợp lệ về cấu hình; smoke live riêng mới chứng minh gọi provider thành công. Test mock xác nhận logic/fallback nhưng không được ghi là Gemini live đã hoạt động.

## 6. D1 và migration

Migration mới bắt đầu từ `0031`; không sửa migration cũ đã áp dụng.

### 6.1. `0031_learning_content_d1.sql`

- `learning_units`: Topic, code, title, objective, prerequisite summary, duration, difficulty, order, active flag.
- `learning_unit_versions`: unit, version, schema version, content JSON, source manifest, origin (`human|gemini_draft|mixed`), prompt/model version, content hash, status (`draft|in_review|published|retired`), reviewer và timestamps; lần duyệt không đạt lưu review decision `rejected` cùng lý do thay vì tự xuất bản.
- `question_items`: unit version, objective key, type, prompt/presentation JSON, weight, difficulty, required flag, order.
- `question_templates`: template tham số đã duyệt, generator/scorer version và constraint; không thực thi code hoặc `eval` lấy từ AI.
- `question_answer_keys`: question, answer/rubric JSON, scorer version; chỉ endpoint nội bộ đọc.
- `content_reviews`: version/hash, reviewer, decision (`approved|changes_requested|rejected`), checklist, ghi chú và timestamps. Quyết định chỉ hợp lệ với đúng content hash.
- `learning_media`: version, loại asset, storage key/local fixture, checksum, MIME, kích thước, nguồn và license. Binary production đặt ở R2; D1 chỉ lưu metadata.
- Index theo Topic/status/version; unique unit code và `(unit_id, version)`.

### 6.2. `0032_learning_attempts_d1.sql`

- Thêm vào task: `learning_unit_id`, `learning_unit_version_id`, `completion_policy`, `content_snapshot_hash`.
- `learning_attempts`: task/student/version, state, attempt number, started/submitted/graded, active seconds, score, confidence, idempotency, scorer version.
- `attempt_item_instances`: bộ câu hỏi công khai và grading payload đã được server sinh cho attempt từ template đã duyệt. Thứ tự/tham số có thể khác giữa các attempt nhưng phải cố định khi resume cùng attempt.
- `learning_responses`: attempt/question, response JSON, attempt sequence, correct/score, hint count, feedback code và timestamps.
- `attempt_checkpoints`: bước hiện tại và draft JSON để autosave; giới hạn kích thước.
- `learning_activity_events`: chỉ lưu event cần thiết như mở block, xin hint, nộp câu; không ghi keystroke hoặc lịch sử giám sát.
- Unique một attempt `in_progress` trên task và idempotency key; FK ownership đầy đủ.

### 6.3. `0033_mastery_evidence_d1.sql`

- `mastery_events`: append-only, student/topic/unit/attempt, loại evidence, score, weight, occurred_at, algorithm version và source.
- `student_unit_progress`: trạng thái unit, best/latest score, attempts, last studied, next review, provisional/confirmed mastery.
- Mở rộng `student_topic_progress` bằng mastery source/version và trạng thái confidence nếu cần; dữ liệu v1 giữ nguyên và được ghi nhãn legacy.
- `student_misconceptions`: misconception code, lần xuất hiện, lần gần nhất, trạng thái active/resolved.

### 6.4. `0034_ai_learning_d1.sql`

- `ai_artifacts`: purpose, unit/version/attempt optional, model, prompt version, hashes, status, latency, token usage nếu SDK trả, error category, expiry/cache fields.
- `tutor_threads` và `tutor_messages`: chỉ context của phiên, role, sanitized text, safety status và timestamps.
- Quota riêng cho authoring và runtime Tutor; không dùng chung quota enrichment planner hiện tại.

### 6.5. Tương thích dữ liệu cũ

- Task cũ không có unit giữ `completion_policy='legacy_self_report'` và vẫn đọc được.
- Task mới chỉ dùng `assessment_required` khi có unit published; planner không trộn unit draft.
- Endpoint hoàn thành cũ phải trả `409 session_evidence_required` đối với task `assessment_required`; client mở Study Player thay vì gửi số phút/confidence để hoàn thành.
- Kết quả confidence-v1 giữ lịch sử, UI ghi rõ là tự đánh giá. Mastery v2 chỉ bắt đầu khi có evidence mới; không tự chuyển đổi số cũ thành điểm kiểm tra.
- Archive/restore/export phải bao gồm các bảng mới; schema readiness yêu cầu đủ migration.

## 7. API và transaction

### 7.1. API học sinh

```text
GET  /api/v1/study-tasks/{task_id}/learning-session
POST /api/v1/study-tasks/{task_id}/attempts
GET  /api/v1/learning-attempts/{attempt_id}
PUT  /api/v1/learning-attempts/{attempt_id}/checkpoint
POST /api/v1/learning-attempts/{attempt_id}/responses
POST /api/v1/learning-attempts/{attempt_id}/questions/{question_id}/hint
POST /api/v1/learning-attempts/{attempt_id}/submit
GET  /api/v1/learning-attempts/{attempt_id}/result
POST /api/v1/learning-attempts/{attempt_id}/tutor
```

`learning-session` trả nội dung hiển thị và question prompt, tuyệt đối không trả answer key/rubric bí mật. `submit` thực hiện trong transaction: khóa state bằng điều kiện hiện tại → chấm → ghi evidence → cập nhật progress → chuyển attempt/task → ghi lịch ôn. Retry cùng event trả kết quả cũ.

Heartbeat, bước đang học và autosave chỉ ghi vào bảng attempt/checkpoint. Không cập nhật liên tục vào `study_tasks`, vì trigger `planner_revision` hiện tại sẽ tạo revision giả và có thể gây xung đột với thao tác dời/tái tạo kế hoạch.

### 7.2. API authoring/nội bộ

Giai đoạn đầu dùng script quản trị có kiểm soát thay vì mở trang admin công khai:

```text
scripts/generate_learning_drafts.py
scripts/validate_learning_content.py
scripts/export_learning_review.py
scripts/publish_learning_content.py
```

Mọi lệnh publish cần review record hợp lệ, content hash không đổi và database local/target được chỉ định rõ. Sau khi workflow ổn định mới xây admin UI có role riêng.

### 7.3. Worker command

Thêm module Worker theo domain: `learning-content`, `learning-attempts`, `learning-scoring`, `learning-progress`, `ai-tutor`. FastAPI giữ orchestration/Gemini; Worker giữ ownership, answer key, transaction và D1 writes. Không cho frontend gọi Worker trực tiếp.

## 8. Scoring và Mastery v2

### 8.1. Chấm điểm

- Mỗi câu gắn một `objective_key` và weight.
- Backend chuẩn hóa câu trả lời trước khi so sánh; hỗ trợ tolerance cho số, tập đáp án tương đương và thứ tự khi phù hợp.
- Mỗi objective có score riêng; tổng điểm không che mất một mục tiêu bị hổng.
- Hint làm giảm độ mạnh của evidence chứ không biến câu đúng thành sai hoàn toàn.
- Không cộng điểm vì để tab mở lâu. Active time chỉ dùng để mô tả và phát hiện dữ liệu bất thường.

### 8.2. Công thức khởi đầu

Thuật toán `evidence-v2` được version hóa và cấu hình tập trung:

```text
session_signal =
  0.85 × assessment_score
  + 0.10 × required_activity_completion
  + 0.05 × calibrated_confidence

new_mastery = 0.60 × previous_mastery + 0.40 × session_signal
```

Nếu chưa có mastery trước đó, lấy `session_signal` nhưng gắn trạng thái `provisional`. Bài ôn trễ dùng trọng số evidence cao hơn:

```text
confirmed_mastery = 0.40 × provisional_mastery + 0.60 × delayed_review_score
```

Đây là heuristic sản phẩm, chưa phải kết luận sư phạm. Test phải khóa version; thay trọng số cần version mới và không viết lại lịch sử.

### 8.3. Lịch ôn khởi đầu

| Kết quả evidence | Ôn tiếp theo |
|---|---:|
| dưới 50 | 1 ngày |
| 50–69 | 2 ngày |
| 70–84 | 4 ngày |
| 85–94 | 7 ngày |
| 95–100 | 14 ngày |

Một lần ôn trễ đạt yêu cầu có thể kéo dài tới 14/30 ngày. Sai theo một objective chỉ tạo review cho objective/unit liên quan, không bắt học lại toàn môn.

## 9. Giảm hành vi bấm cho xong

- Không có nút hoàn thành trực tiếp trên task `assessment_required`.
- Bắt buộc nộp các activity required và exit ticket.
- Answer key ở server; response API chỉ trả feedback sau khi nộp theo chính sách câu hỏi.
- Random hóa thứ tự và tham số từ template đã kiểm tra; không để Gemini tùy ý đổi logic đáp án.
- Giới hạn số lần thử và ghi rõ attempt; cho phép học lại nhưng giữ lịch sử.
- Câu hỏi ôn trễ dùng biến thể khác để xác nhận khả năng nhớ.
- Ghi số hint và pattern trả lời cực nhanh như tín hiệu chất lượng; không tự gắn nhãn gian lận.
- Parent thấy evidence và mức chắc chắn, không chỉ phần trăm hoàn thành.

## 10. Frontend cần xây

### 10.1. Trang Phiên học

- Bỏ bố cục bảng rộng như hiện tại; dùng nhóm theo ngày và card gọn trên desktop/mobile.
- Đầu trang có `Phiên tiếp theo` nổi bật với một CTA.
- Card chỉ hiện môn, mục tiêu, giờ, thời lượng, trạng thái học và kết quả gần nhất.
- Gợi ý AI dài không mở inline trong toàn bộ danh sách; chuyển vào Study Player.
- Bộ lọc/tìm kiếm/Pomodoro giữ lại nhưng Pomodoro được tích hợp vào phiên đang học.
- `Bỏ qua` nằm trong menu phụ, yêu cầu lý do và luôn hiển thị rằng bỏ qua không làm tăng tiến độ/mastery.

### 10.2. Study Player

Các component chính:

- `StudyPlayerPage`
- `SessionOverview`
- `LearningBlockRenderer`
- `WorkedExampleBlock`
- `FlashcardActivity`
- `QuestionRenderer` theo type
- `HintPanel`
- `TutorPanel`
- `SessionProgressRail`
- `ExitTicket`
- `SessionResultPage`

Study Player dùng focus layout không sidebar ứng dụng. Desktop dùng rail bước, nội dung chính và panel phụ; mobile dùng một cột, thanh bước cố định và Tutor dạng drawer/bottom sheet. Có keyboard navigation, focus state, aria-live cho feedback, màu không phải tín hiệu duy nhất, vùng chạm tối thiểu 44px và không cuộn ngang ở 360px.

Autosave sau mỗi câu và khi chuyển bước. Reload/đổi thiết bị phải resume đúng version và bước; hai tab hiển thị cảnh báo xung đột. Mạng lỗi giữ hàng đợi đồng bộ, auth hết hạn cho đăng nhập lại mà không xóa bản nháp, submit retry dùng cùng idempotency key.

### 10.3. Báo cáo phụ huynh

Thay/đổi nhãn:

- `Tỷ lệ tham gia`.
- `Phiên đã nộp đủ`.
- `Điểm exit ticket`.
- `Mastery tạm thời/đã xác nhận`.
- `Mục tiêu còn yếu`.
- `Số lần dùng gợi ý`.
- `Chủ đề cần ôn`.

Không dùng số phút hoặc số lần bấm hoàn thành làm bằng chứng hiểu bài.

## 11. Lộ trình triển khai

Mỗi phase chỉ đóng khi code, migration, test, tài liệu và bằng chứng local cùng hoàn thành.

### Phase L0 — Chốt contract và bảo toàn MVP — **hoàn thành kỹ thuật local**

- [x] Chốt content schema v1, question types v1, attempt state machine và completion policy.
- [x] Ghi API contract và error codes trước khi xây UI.
- [x] Chốt mapping task legacy/new và chiến lược rollback migration.
- [x] Tạo feature flag `LEARNING_ENGINE_ENABLED`; khi tắt, luồng hiện tại vẫn chạy.
- [x] Chụp baseline backup/hash D1 và luồng E2E hiện tại.

**Gate:** contract được review; migration chưa làm thay đổi hành vi production/local hiện tại.

### Phase L1 — Content foundation và 10 unit Toán lớp 6 — **nền tảng hoàn thành; preview phủ đủ catalog**

- [x] Migration `0031`; model/schema/API nội bộ đọc content published.
- [x] JSON schema và validator answer/rubric/source/safety.
- [x] Công cụ draft → review → publish; không cho publish content hash đã đổi sau review.
- [x] Chia 2–3 Topic Toán lớp 6 thành ít nhất 10 Learning Unit hoàn chỉnh.
- [x] Tạo ngân hàng câu hỏi v1: single choice, multi choice, numeric, short fill, ordering.
- [x] Kiểm tra API học sinh không bao giờ trả answer key.

**Gate:** 10 unit đọc được từ D1, validator sạch, có source/review record và không phụ thuộc Gemini khi mở.

### Phase L2 — Study Player và attempt transaction — **hoàn thành kỹ thuật local**

- [x] Migration `0032`; routes/session/attempt/checkpoint/response/submit/result.
- [x] Xây Study Player responsive và renderer cho content/question types v1.
- [x] Autosave/reload/resume; retry idempotent; một attempt active/task.
- [x] Task mới hoàn thành qua submit; task legacy giữ UI cũ có nhãn.
- [x] Trang task mới theo card và `Phiên tiếp theo`.
- [x] Test mất mạng sau submit, hai tab, refresh và mobile.
- [x] Kiểm tra 360/390px, bàn phím, focus và auth hết hạn giữa phiên; screen-reader audit thủ công vẫn còn mở.

**Gate:** một học sinh hoàn thành trọn 10 unit mẫu, không thể hoàn thành task mới bằng request tự khai cũ.

### Phase L3 — Scoring, evidence, Mastery v2 và adaptive planner — **hoàn thành kỹ thuật local**

- [x] Migration `0033`; scorer từng question type và objective score.
- [x] Evidence append-only, misconception tracking, mastery provisional/confirmed.
- [x] Planner ưu tiên objective yếu, review due và unit prerequisite; không chỉ Topic mastery tổng.
- [x] Thêm giới hạn phiên/ngày, unit mới cùng môn/ngày và khoảng nghỉ vào snapshot/config; Worker kiểm tra khi ghi.
- [x] Nếu thiếu sức chứa, trả kế hoạch một phần cùng conflict có thể hành động; không lặp cùng bài để đủ số phiên.
- [x] Sinh phiên delayed review với biến thể câu hỏi.
- [x] Báo cáo phân biệt participation/completion/assessment/mastery.
- [x] Giữ confidence-v1 như legacy, không trộn âm thầm với evidence-v2.

**Gate:** đáp án đúng/sai làm thay đổi kế hoạch sau theo test xác định; skip/thời gian mở trang không tăng mastery.

### Phase L4 — Gemini Authoring và Runtime Tutor — **hoàn thành kỹ thuật; live provider đã từng qua**

- [x] Migration `0034`; prompt/schema version, audit, quota và cache.
- [x] Authoring pipeline tạo draft theo canonical pack; output sai luôn bị chặn/fallback.
- [x] Tutor có ba cấp hint, giải thích lỗi, ví dụ khác và giới hạn theo unit.
- [x] Không gửi PII, answer key chưa được phép hoặc context ngoài phiên.
- [x] AI rubric trả structured criteria/confidence; confidence thấp không ảnh hưởng mastery.
- [x] UI hiển thị `Nội dung đã duyệt`, `Hỗ trợ bởi AI`, `Đánh giá AI` đúng chỗ.
- [x] Diagnostics hiển thị trạng thái SDK/key/model/provider đã rút gọn; không lộ secret và không đánh đồng mock với live.
- [x] Live smoke, timeout, quota, 400/404/429/5xx, malformed output và fallback đã được kiểm tra trong smoke/test; không có Gemini request trong lượt hồi quy ngày 10/10.

**Gate:** tắt Gemini vẫn hoàn thành phiên; bật Gemini cho feedback hữu ích nhưng không thể đổi điểm chuẩn, task, lịch hoặc mastery trực tiếp.

### Phase L5 — Mở rộng nội dung theo nhóm môn — **local v2 có đủ Topic/receipt; chưa thẩm định chuyên môn độc lập**

Thực hiện theo thứ tự để tái sử dụng renderer/scorer:

1. **Nhóm A:** Toán → Tiếng Anh → Tin học → Khoa học tự nhiên.
2. **Nhóm B:** Lịch sử và Địa lí → GDCD → Công nghệ → Ngữ văn.
3. **Nhóm C:** Nghệ thuật → Giáo dục thể chất → Trải nghiệm hướng nghiệp.

Với mỗi môn:

- [x] Chốt template môn và loại evidence được phép cho 11 môn/hoạt động hiện có.
- [x] Tạo draft cho tất cả 449 Topic trong phạm vi; preview hiện có 456 unit, gồm 392 bài Gemini draft tạo trong batch và 11 draft đã có trước đó.
- [x] Validator và kiểm tra trùng/lệch lớp/nhánh/nguồn có sẵn; phải chạy trên mọi pack mới.
- [x] Chủ dự án đã duyệt đúng hash cho cả 456 unit theo chỉ đạo duyệt tất cả ngày 10/10/2026; 403 receipt mới có ghi rõ blanket owner sign-off.
- [ ] Trước khi triển khai như chương trình học chính thức, cần giáo viên/chuyên gia độc lập xác nhận nội dung; owner approval không thay bước này.
- [x] E2E có unit cơ bản, flow học, review/assessment và fallback; tiếp tục chạy lại sau khi bổ sung nhóm nội dung mới.
- [x] Planner chỉ xếp unit đã published; Topic thiếu bài được báo rõ, không sinh task học giả.

Một unit chỉ được đưa vào coverage khi có nguồn/license, mục tiêu đo được, lesson tĩnh, ít nhất hai dạng luyện tập, ngân hàng exit ticket, answer/rubric, kiểm tra lứa tuổi/an toàn/bản quyền, review đúng content hash và preview mobile. Tất cả scorer xác định phải có test cho đáp án đúng, sai và biên.

**Gate cuối:** 100% Topic trong phạm vi phát hành có unit published hoặc được loại khỏi phạm vi bằng quyết định rõ ràng. Giáo dục địa phương vẫn khóa đến khi có tỉnh/nguồn; Ngoại ngữ 2/Tiếng dân tộc tiếp tục ngoài phạm vi đã chốt.

### Phase L6 — Báo cáo, nội dung vận hành và polish — **đã thêm review/analytics; screen reader thủ công chưa xác minh**

- [x] Dashboard học sinh ưu tiên phiên tiếp theo, review due và mục tiêu yếu.
- [x] Báo cáo phụ huynh theo objective/evidence; giải thích độ chắc chắn của mastery.
- [x] Lịch sử attempt và học lại; không cho phụ huynh sửa câu trả lời của con.
- [x] CLI nội dung hỗ trợ draft/review/publish/retire/coverage với audit và hash receipts.
- [x] Empty/loading/error/offline states, dark/light, responsive, keyboard và các kiểm tra accessibility tự động hiện có.
- [ ] Screen-reader audit thủ công với assistive technology và các luồng chính.
- [x] Analytics vận hành tổng hợp không PII cho start/submit/review/dropoff, hint usage, Tutor success/fallback/latency và lỗi nội dung; truy vấn được phân quyền và hiển thị trong báo cáo bằng chứng, có nhãn phạm vi thời gian.

**Gate:** người dùng không cần đọc mã nội bộ; mọi số liệu có nguồn và nhãn rõ.

### Phase L7 — Nghiệm thu local và khóa release — **xem biên bản 17/10; giữ cổng screen reader thủ công**

- [x] Fresh install toàn bộ migration; upgrade từ snapshot hiện tại; backup/restore/hash/FK trên D1 local tạm.
- [x] Python/Worker/frontend unit và integration đầy đủ.
- [x] E2E phụ huynh → kế hoạch → student Study Player → result → parent report; review trễ có kiểm tra riêng.
- [x] E2E Chromium/Firefox/WebKit, desktop/mobile, hai theme và keyboard cơ bản.
- [x] Kiểm tra quyền chéo, answer leakage, event replay, concurrent submit, quota và prompt injection.
- [x] Load test quy mô local cho session/read/submit và D1 batch đã có bằng chứng trước đó.
- [x] Cập nhật README, API, database, architecture, planner, local guide và acceptance record.
- [x] Tạo bài cho toàn bộ 449 Topic; 456 unit có receipt owner-approved khớp hash cho local release.
- [ ] Nếu sản phẩm dùng chính thức tại trường, hoàn tất review độc lập của giáo viên/chuyên gia và nghiệm thu sư phạm; blanket owner approval hiện tại chỉ cho phép release theo quyết định chủ dự án.
- [x] Chạy Docker Compose container thật: build/migration/seed/readiness, recreate giữ hash dữ liệu và 572 HTTP/load checks; xem biên bản 17/10.
- [ ] Hoàn tất screen-reader audit thủ công và ghi kết quả.
- [x] Thêm analytics vận hành tổng hợp không PII cho học tập và Gemini, cùng regression về quyền và nguồn dữ liệu.

**Gate:** toàn bộ chức năng local trong tài liệu này đạt; phần deploy remote vẫn nằm ở cổng staging/production riêng.

## 12. Kiểm thử bắt buộc

### Backend/Worker

- Ownership của content, task, attempt và result.
- Không trả answer/rubric bí mật trước submit.
- Scorer cho từng question type, số thập phân/tolerance/Unicode và response lỗi.
- Idempotency: start, autosave, answer, submit, grade và Tutor request.
- Hai submit đồng thời chỉ tạo một mastery event.
- Content đổi version trong lúc attempt vẫn giữ snapshot cũ.
- Archive/reschedule/regenerate không phá attempt đang học.
- Gemini không đổi fixed fields; malformed/timeout/quota fallback.

### Frontend/E2E

- Bắt đầu, resume, hoàn thành, học lại, review trễ.
- Validation required activity và exit ticket.
- Mất mạng trước/sau submit và retry.
- Không thấy đáp án trong network payload ban đầu.
- Tutor hint theo cấp, hết quota và fallback.
- Parent nhìn đúng report sau mỗi loại kết quả.
- Legacy task vẫn đọc/hoàn thành theo chính sách cũ có nhãn.

### Nội dung

- JSON schema, source, objective coverage, answer/rubric completeness.
- Không trùng question ID, unit code hoặc thứ tự.
- Độ khó/lớp/nhánh đúng catalog.
- Safety rules cho KHTN/Thể chất và nội dung phù hợp lứa tuổi.
- Snapshot test chỉ dùng để phát hiện thay đổi; quyết định chất lượng vẫn cần review thật.

## 13. Bảo mật, riêng tư và vận hành

- Prompt runtime chỉ chứa unit context và dữ liệu attempt tối thiểu; không gửi tên/email/số điện thoại.
- Tutor input/output giới hạn độ dài, escape khi render và kiểm tra prompt injection.
- Answer key chỉ ở Worker/backend; log không chứa đáp án của cả ngân hàng hoặc token reset/auth.
- Rate limit theo user/attempt/IP HMAC; quota AI tách authoring/runtime.
- Content và prompt có version/hash để tái hiện sự cố.
- Có kill switch cho Tutor và Authoring riêng; Learning Engine vẫn chạy bằng content published.
- Không dùng nội dung từ sách giáo khoa có bản quyền theo cách sao chép dài; viết nội dung riêng dựa trên mục tiêu chương trình và nguồn được phép.

## 14. File/module dự kiến

```text
backend/app/api/v1/learning.py
backend/app/api/v1/learning_content.py
backend/app/schemas/learning.py
backend/app/services/learning/content_service.py
backend/app/services/learning/attempt_service.py
backend/app/services/learning/scoring.py
backend/app/services/learning/mastery.py
backend/app/services/learning/tutor.py

cloudflare/d1-adapter/src/learning-content.js
cloudflare/d1-adapter/src/learning-attempts.js
cloudflare/d1-adapter/src/learning-progress.js
cloudflare/d1-adapter/src/ai-tutor.js

frontend/src/pages/student/StudyPlayerPage.tsx
frontend/src/pages/student/SessionResultPage.tsx
frontend/src/features/learning/api/
frontend/src/features/learning/components/
frontend/src/features/learning/store/

scripts/generate_learning_drafts.py
scripts/validate_learning_content.py
scripts/export_learning_review.py
scripts/publish_learning_content.py
```

Không đưa module mới vào ORM SQLite legacy. D1 migration và API schema tiếp tục là nguồn chân lý.

## 15. Thứ tự code ngay khi bắt đầu

1. Chốt JSON schema của Learning Unit, question types và attempt state machine.
2. Viết migration `0031` và content validator.
3. Tạo thủ công 2 unit chuẩn Toán 6 để làm golden sample.
4. Viết pipeline Gemini tạo thêm 8 draft theo đúng golden sample; review trước publish.
5. Viết endpoint `learning-session` bảo đảm không lộ answer key.
6. Viết migration `0032`, start/checkpoint/respond/submit transaction.
7. Xây Study Player cho 5 loại câu hỏi đầu tiên.
8. Viết scorer/evidence/mastery v2 và kết nối planner.
9. Thêm Tutor theo unit sau khi luồng không-AI chạy hoàn chỉnh.
10. Mở rộng nội dung theo bảng nhóm môn, sau mỗi môn chạy gate riêng.

Không bắt đầu bằng việc cho Gemini sinh hàng loạt 449 Topic. Golden sample, schema, validator, Study Player và evidence phải ổn trước; nếu không, dự án sẽ tạo nhiều nội dung khó kiểm soát nhưng vẫn chưa có trải nghiệm học hoàn chỉnh.

## 16. Phần chưa nằm trong kế hoạch local này

- Deploy staging/production, tài nguyên D1 remote và domain.
- Lớp học/giáo viên quản lý nhiều học sinh theo trường.
- Điểm chính thức, sổ liên lạc điện tử hoặc tích hợp LMS.
- Video call, giám sát camera, proctoring hoặc nhận diện gian lận tự động.
- Thanh toán, marketplace, social và nội dung THPT/đại học.

Những phần này chỉ mở sau khi Learning Engine, nội dung và bằng chứng học tập ở local đã đạt gate L7.
