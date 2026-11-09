-- Starter Ngữ văn topics for grades 6–9, paraphrased from the subject program issued with TT 32/2018/TT-BGDĐT.
-- Source: https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf
-- These are broad learning goals, not textbook lessons or a prescribed teaching order.
-- estimated_minutes and order_index are planner estimates/grouping; leave semester unset.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes) AS (
  VALUES
    ('4c495406-0000-5000-8000-000000000001', 6, 1, 'Truyện truyền thuyết, cổ tích và đồng thoại', 'Nhận ra cốt truyện, nhân vật, lời kể và chủ đề trong truyện, rồi tóm tắt bằng lời của mình.', 180),
    ('4c495406-0000-5000-8000-000000000002', 6, 2, 'Thơ lục bát và biểu đạt cảm xúc', 'Nhận biết tiếng, dòng, vần và nhịp của thơ lục bát, đồng thời giải thích tác dụng của hình ảnh và biện pháp tu từ.', 150),
    ('4c495406-0000-5000-8000-000000000003', 6, 3, 'Hồi kí, du kí và nhân vật', 'Nhận biết cách ghi chép, người kể chuyện trong hồi kí hoặc du kí và so sánh đặc điểm nhân vật giữa các văn bản.', 120),
    ('4c495406-0000-5000-8000-000000000004', 6, 4, 'Đọc hiểu văn bản nghị luận', 'Xác định ý kiến, lí lẽ và bằng chứng, sau đó tóm tắt ý chính và liên hệ vấn đề với bản thân.', 150),
    ('4c495406-0000-5000-8000-000000000005', 6, 5, 'Đọc hiểu văn bản thông tin', 'Tìm thông tin chính, nhận biết cách trình bày theo thời gian hoặc nhân quả và vai trò của nhan đề, số liệu, hình ảnh.', 150),
    ('4c495406-0000-5000-8000-000000000006', 6, 6, 'Từ ngữ, câu và biện pháp tu từ', 'Phân biệt các kiểu từ, nhận biết thành phần câu và giải thích tác dụng của ẩn dụ, hoán dụ khi đọc hoặc viết.', 180),
    ('4c495406-0000-5000-8000-000000000007', 6, 7, 'Viết bài kể chuyện và tả cảnh', 'Lập dàn ý, viết rồi chỉnh sửa bài kể trải nghiệm hoặc truyện dân gian và bài tả cảnh sinh hoạt.', 180),
    ('4c495406-0000-5000-8000-000000000008', 6, 8, 'Viết ý kiến, thuật lại sự kiện và biên bản', 'Viết ý kiến có lí lẽ, thuật lại sự kiện và ghi biên bản với thông tin cần thiết, đúng mục đích.', 180),
    ('4c495406-0000-5000-8000-000000000009', 6, 9, 'Kể chuyện, lắng nghe và thảo luận nhóm', 'Kể lại trải nghiệm hoặc truyện đã đọc, tóm tắt điều nghe được và trao đổi trong nhóm bằng câu hỏi phù hợp.', 120),

    ('4c495407-0000-5000-8000-000000000001', 7, 1, 'Truyện ngụ ngôn và khoa học viễn tưởng', 'Nhận biết tình huống, nhân vật, người kể chuyện và thông điệp trong truyện ngụ ngôn hoặc khoa học viễn tưởng.', 180),
    ('4c495407-0000-5000-8000-000000000002', 7, 2, 'Thơ bốn, năm chữ và tục ngữ', 'Phân tích vần, nhịp, hình ảnh thơ và nhận ra đặc điểm hình thức, ý nghĩa của tục ngữ.', 150),
    ('4c495407-0000-5000-8000-000000000003', 7, 3, 'Tùy bút và tản văn', 'Nhận biết cái tôi, chất trữ tình và ngôn ngữ của tùy bút hoặc tản văn, rồi nêu cảm nhận có căn cứ.', 120),
    ('4c495407-0000-5000-8000-000000000004', 7, 4, 'Đọc văn bản nghị luận và thông tin', 'Xác định ý kiến, lí lẽ, bằng chứng và thông tin chính, đồng thời giải thích vai trò của cước chú, tài liệu tham khảo.', 180),
    ('4c495407-0000-5000-8000-000000000005', 7, 5, 'Từ ngữ và liên kết văn bản', 'Vận dụng nghĩa từ theo ngữ cảnh, thuật ngữ, trạng ngữ và phép liên kết để diễn đạt rõ ràng, mạch lạc.', 150),
    ('4c495407-0000-5000-8000-000000000006', 7, 6, 'Viết sự việc lịch sử và bài biểu cảm', 'Viết bài kể sự việc gắn với nhân vật hoặc sự kiện lịch sử và bài biểu cảm có chi tiết, cảm xúc phù hợp.', 180),
    ('4c495407-0000-5000-8000-000000000007', 7, 7, 'Viết nghị luận và phân tích nhân vật', 'Trình bày quan điểm về một vấn đề đời sống bằng lí lẽ, bằng chứng và phân tích đặc điểm nhân vật trong tác phẩm.', 180),
    ('4c495407-0000-5000-8000-000000000008', 7, 8, 'Thuyết minh quy tắc và viết tường trình', 'Giải thích một quy tắc hoặc luật lệ cho người đọc và lập văn bản tường trình rõ sự việc, đúng quy cách.', 150),
    ('4c495407-0000-5000-8000-000000000009', 7, 9, 'Trình bày, lắng nghe và thảo luận', 'Trình bày ý kiến có lí lẽ, tóm tắt ý người khác và trao đổi tôn trọng khi có quan điểm khác nhau.', 120),

    ('4c495408-0000-5000-8000-000000000001', 8, 1, 'Truyện cười, truyện lịch sử và hài kịch', 'Phân tích cốt truyện, nhân vật, bối cảnh và yếu tố gây cười hoặc xung đột trong các kiểu văn bản.', 180),
    ('4c495408-0000-5000-8000-000000000002', 8, 2, 'Thơ trào phúng và thơ Đường luật', 'Nhận biết thủ pháp trào phúng, bố cục, vần, nhịp và một số yếu tố thi luật của thơ đã học.', 180),
    ('4c495408-0000-5000-8000-000000000003', 8, 3, 'Đọc lập luận trong văn bản nghị luận', 'Phân tích quan hệ giữa luận đề, luận điểm, lí lẽ và bằng chứng, phân biệt ý kiến với thông tin có thể kiểm chứng.', 180),
    ('4c495408-0000-5000-8000-000000000004', 8, 4, 'Đọc văn bản thông tin và giới thiệu sách', 'Phân tích thông tin chính, cách sắp xếp dữ kiện và hiệu quả của hình ảnh, số liệu trong văn bản giải thích hoặc giới thiệu.', 150),
    ('4c495408-0000-5000-8000-000000000005', 8, 5, 'Từ ngữ, kiểu câu và nghĩa hàm ẩn', 'Nhận biết sắc thái từ ngữ, từ tượng hình, kiểu câu, nghĩa hàm ẩn và vận dụng để diễn đạt đúng ngữ cảnh.', 180),
    ('4c495408-0000-5000-8000-000000000006', 8, 6, 'Viết chuyến đi và cảm nhận thơ', 'Kể lại một chuyến đi hoặc hoạt động xã hội có yếu tố miêu tả, biểu cảm và viết cảm nghĩ về bài thơ đã đọc.', 150),
    ('4c495408-0000-5000-8000-000000000007', 8, 7, 'Viết nghị luận xã hội và phân tích tác phẩm', 'Nêu quan điểm về vấn đề đời sống bằng bằng chứng thuyết phục và phân tích chủ đề, hình thức nghệ thuật của tác phẩm.', 180),
    ('4c495408-0000-5000-8000-000000000008', 8, 8, 'Viết thuyết minh và kiến nghị', 'Giải thích hiện tượng tự nhiên hoặc giới thiệu sách một cách mạch lạc, rồi thực hành viết kiến nghị về vấn đề đời sống.', 150),
    ('4c495408-0000-5000-8000-000000000009', 8, 9, 'Thuyết trình, tóm tắt và thảo luận', 'Trình bày ý kiến trước nhóm, nghe và tóm tắt nội dung, trao đổi về vấn đề phù hợp lứa tuổi.', 120),

    ('4c495409-0000-5000-8000-000000000001', 9, 1, 'Truyện truyền kì, trinh thám và truyện thơ Nôm', 'Phân tích nhân vật, cốt truyện, người kể chuyện và chi tiết đặc trưng của các kiểu truyện đã học.', 180),
    ('4c495409-0000-5000-8000-000000000002', 9, 2, 'Thơ song thất lục bát và thơ tám chữ', 'Nhận biết vần, nhịp, kết cấu và hình ảnh của các thể thơ, rồi liên hệ hình thức với cảm hứng bài thơ.', 180),
    ('4c495409-0000-5000-8000-000000000003', 9, 3, 'Đọc kịch bản bi kịch', 'Nhận biết xung đột, hành động, nhân vật và lời thoại, giải thích vai trò của chúng trong kịch bản.', 120),
    ('4c495409-0000-5000-8000-000000000004', 9, 4, 'Đọc nghị luận và đánh giá sức thuyết phục', 'Phân tích luận điểm, lí lẽ, bằng chứng, nhận xét cách trình bày khách quan hay chủ quan và mức độ thuyết phục.', 180),
    ('4c495409-0000-5000-8000-000000000005', 9, 5, 'Đọc văn bản thông tin, phỏng vấn và quảng cáo', 'Xác định thông tin chính và cách trình bày trong bài giới thiệu di tích, bài phỏng vấn hoặc quảng cáo.', 150),
    ('4c495409-0000-5000-8000-000000000006', 9, 6, 'Điển cố, câu ghép và biện pháp tu từ', 'Giải thích một số điển cố, chọn cấu trúc câu phù hợp và nhận xét tác dụng của phép tu từ, cách dẫn lời.', 180),
    ('4c495409-0000-5000-8000-000000000007', 9, 7, 'Viết truyện sáng tạo và cảm nghĩ thơ', 'Viết truyện kể có bối cảnh, nhân vật, chi tiết sáng tạo và ghi cảm nghĩ về một bài thơ tám chữ.', 180),
    ('4c495409-0000-5000-8000-000000000008', 9, 8, 'Viết nghị luận và phân tích tác phẩm', 'Đề xuất giải pháp cho vấn đề cần giải quyết bằng lí lẽ thuyết phục và phân tích chủ đề, nghệ thuật của tác phẩm.', 180),
    ('4c495409-0000-5000-8000-000000000009', 9, 9, 'Viết thuyết minh di tích và tờ rơi', 'Giới thiệu danh lam hoặc di tích bằng thông tin, hình ảnh phù hợp và viết tờ rơi có mục đích rõ ràng.', 150),
    ('4c495409-0000-5000-8000-000000000010', 9, 10, 'Trình bày, phản biện và phỏng vấn', 'Trình bày ý kiến về vấn đề thời sự, nhận xét lí lẽ khi nghe và thực hiện phỏng vấn ngắn có chuẩn bị.', 120)
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT',
  'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf',
  'verified'
FROM seed
JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'LITERATURE'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
