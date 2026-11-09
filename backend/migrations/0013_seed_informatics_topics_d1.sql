-- Core Informatics topics for grades 6–9, paraphrased from the subject program issued with TT 32/2018/TT-BGDĐT.
-- Source: https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf
-- Grade 8/9 elective branches are omitted until a student can select the branch taught by their school.
-- Topics are broad planner goals. Minutes and order are estimates, not official teaching periods or sequence.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes) AS (
  VALUES
    ('494e4606-0000-5000-8000-000000000001', 6, 1, 'Thông tin, dữ liệu và xử lí thông tin', 'Phân biệt thông tin, dữ liệu và vật mang tin; mô tả các bước xử lí thông tin với ví dụ gần gũi.', 120),
    ('494e4606-0000-5000-8000-000000000002', 6, 2, 'Biểu diễn và lưu trữ dữ liệu', 'Giải thích cách biểu diễn thông tin bằng bit, nhận biết đơn vị dung lượng và khả năng của thiết bị lưu trữ.', 120),
    ('494e4606-0000-5000-8000-000000000003', 6, 3, 'Mạng máy tính và Internet', 'Nêu lợi ích, thành phần cơ bản của mạng máy tính và những đặc điểm chính của Internet.', 120),
    ('494e4606-0000-5000-8000-000000000004', 6, 4, 'Web, tìm kiếm và thư điện tử', 'Dùng trình duyệt và từ khóa để tìm thông tin phù hợp; thực hiện thao tác cơ bản với thư điện tử.', 150),
    ('494e4606-0000-5000-8000-000000000005', 6, 5, 'An toàn khi tham gia Internet', 'Nhận diện nguy cơ, thông điệp lừa đảo và thực hành bảo vệ thông tin, tài khoản cá nhân với sự hỗ trợ phù hợp.', 120),
    ('494e4606-0000-5000-8000-000000000006', 6, 6, 'Soạn thảo văn bản cơ bản', 'Định dạng và trình bày văn bản, dùng tìm kiếm, thay thế và bảng để tạo tài liệu phục vụ học tập.', 180),
    ('494e4606-0000-5000-8000-000000000007', 6, 7, 'Sơ đồ tư duy', 'Sắp xếp ý tưởng hợp lí và tạo sơ đồ tư duy đơn giản bằng phần mềm để học tập hoặc trao đổi thông tin.', 120),
    ('494e4606-0000-5000-8000-000000000008', 6, 8, 'Thuật toán và biểu diễn thuật toán', 'Mô tả thuật toán đơn giản bằng các bước hoặc sơ đồ khối với cấu trúc tuần tự, rẽ nhánh và lặp.', 150),

    ('494e4607-0000-5000-8000-000000000001', 7, 1, 'Thiết bị vào và thiết bị ra', 'Nhận biết chức năng của thiết bị vào, ra và sử dụng đúng cách các thiết bị thông dụng.', 120),
    ('494e4607-0000-5000-8000-000000000002', 7, 2, 'Hệ điều hành, tệp và bảo vệ dữ liệu', 'Phân biệt hệ điều hành với ứng dụng, quản lí tệp và thư mục, nêu cách sao lưu và phòng tránh mất dữ liệu.', 150),
    ('494e4607-0000-5000-8000-000000000003', 7, 3, 'Mạng xã hội và trao đổi thông tin', 'Nhận biết chức năng của mạng xã hội, kênh trao đổi thông tin và hậu quả của việc sử dụng thông tin sai mục đích.', 120),
    ('494e4607-0000-5000-8000-000000000004', 7, 4, 'Ứng xử văn hóa trong môi trường số', 'Giao tiếp lịch sự, nhận diện thông tin xấu hoặc bắt nạt trực tuyến và tìm sự hỗ trợ của người lớn khi cần.', 120),
    ('494e4607-0000-5000-8000-000000000005', 7, 5, 'Bảng tính điện tử cơ bản', 'Tạo bảng tính, dùng địa chỉ ô, công thức và một số hàm đơn giản để giải quyết công việc gần gũi.', 180),
    ('494e4607-0000-5000-8000-000000000006', 7, 6, 'Trình chiếu cơ bản', 'Tạo bài trình chiếu có cấu trúc, hình ảnh và hiệu ứng phù hợp với nội dung báo cáo.', 150),
    ('494e4607-0000-5000-8000-000000000007', 7, 7, 'Thuật toán sắp xếp và tìm kiếm', 'Mô phỏng bằng tay một vài thuật toán sắp xếp, tìm kiếm trên tập dữ liệu nhỏ và nêu ý nghĩa của việc chia bài toán.', 150),

    ('494e4608-0000-5000-8000-000000000001', 8, 1, 'Lịch sử phát triển máy tính', 'Trình bày những nét chính của quá trình phát triển máy tính và ví dụ về tác động đối với xã hội.', 90),
    ('494e4608-0000-5000-8000-000000000002', 8, 2, 'Thông tin số và nguồn đáng tin cậy', 'Nhận biết đặc điểm của thông tin số, tìm kiếm và lựa chọn nguồn thông tin đáng tin cậy.', 120),
    ('494e4608-0000-5000-8000-000000000003', 8, 3, 'Thông tin trong giải quyết vấn đề', 'Tìm thông tin theo nhiệm vụ và đánh giá ích lợi của thông tin thu được khi giải quyết vấn đề.', 120),
    ('494e4608-0000-5000-8000-000000000004', 8, 4, 'Đạo đức và bản quyền sản phẩm số', 'Nhận diện hành vi thiếu văn hóa hoặc vi phạm bản quyền và tạo sản phẩm số phù hợp quy định.', 120),
    ('494e4608-0000-5000-8000-000000000005', 8, 5, 'Xử lí và trực quan hóa dữ liệu bằng bảng tính', 'Dùng địa chỉ tương đối, tuyệt đối, công thức, sắp xếp, lọc và biểu đồ để xử lí dữ liệu thực tế.', 180),
    ('494e4608-0000-5000-8000-000000000006', 8, 6, 'Lập trình trực quan', 'Tạo và sửa lỗi chương trình trực quan có cấu trúc tuần tự, rẽ nhánh, lặp, biến và biểu thức.', 180),
    ('494e4608-0000-5000-8000-000000000007', 8, 7, 'Tin học và ngành nghề', 'Tìm hiểu các nghề thuộc lĩnh vực tin học hoặc ứng dụng tin học và nhận thức về bình đẳng giới trong nghề.', 90),

    ('494e4609-0000-5000-8000-000000000001', 9, 1, 'Vai trò của máy tính trong đời sống', 'Nêu ứng dụng của máy tính trong các lĩnh vực và giải thích tác động của công nghệ thông tin đối với giáo dục, xã hội.', 120),
    ('494e4609-0000-5000-8000-000000000002', 9, 2, 'Đánh giá chất lượng thông tin', 'Đánh giá tính mới, chính xác, đầy đủ và khả năng sử dụng của thông tin khi giải quyết vấn đề.', 120),
    ('494e4609-0000-5000-8000-000000000003', 9, 3, 'Pháp lí và đạo đức khi dùng Internet', 'Nhận diện tác động tiêu cực và một số vấn đề pháp lí, đạo đức khi sở hữu, sử dụng hoặc trao đổi thông tin số.', 120),
    ('494e4609-0000-5000-8000-000000000004', 9, 4, 'Phần mềm mô phỏng và khám phá tri thức', 'Khai thác phần mềm mô phỏng để tìm hiểu hiện tượng, thu nhận kiến thức và hỗ trợ giải quyết vấn đề.', 120),
    ('494e4609-0000-5000-8000-000000000005', 9, 5, 'Trình bày thông tin để hợp tác', 'Dùng sơ đồ tư duy và bài trình chiếu có hình ảnh, biểu đồ hoặc video phù hợp để trao đổi thông tin.', 150),
    ('494e4609-0000-5000-8000-000000000006', 9, 6, 'Giải bài toán bằng máy tính', 'Chia bài toán thành các bước, mô tả thuật toán và chỉ ra phần có thể giao cho máy tính thực hiện.', 150),
    ('494e4609-0000-5000-8000-000000000007', 9, 7, 'Định hướng nghề nghiệp tin học', 'Tìm hiểu công việc và sản phẩm của các nhóm nghề tin học, so sánh hướng ứng dụng với khoa học máy tính.', 90)
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT',
  'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf',
  'verified'
FROM seed
JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'INFORMATICS'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
