-- Starter Civic Education topics for grades 6–9, paraphrased from the subject program issued with TT 32/2018/TT-BGDĐT.
-- Source: https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf
-- These are broad learning goals, not textbook lessons or a prescribed teaching order.
-- estimated_minutes and order_index are planner estimates/grouping; leave semester unset.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes) AS (
  VALUES
    ('43495606-0000-5000-8000-000000000001', 6, 1, 'Truyền thống gia đình và dòng họ', 'Nêu một số truyền thống của gia đình, dòng họ và đề xuất việc làm phù hợp để giữ gìn, phát huy.', 120),
    ('43495606-0000-5000-8000-000000000002', 6, 2, 'Yêu thương con người', 'Nhận biết biểu hiện của tình yêu thương, giải thích giá trị của nó và thực hiện việc làm quan tâm người khác.', 120),
    ('43495606-0000-5000-8000-000000000003', 6, 3, 'Siêng năng và kiên trì', 'Phân biệt biểu hiện siêng năng, kiên trì với thói quen dễ bỏ cuộc và áp dụng trong học tập, sinh hoạt.', 120),
    ('43495606-0000-5000-8000-000000000004', 6, 4, 'Tôn trọng sự thật', 'Nhận diện lời nói, hành vi tôn trọng sự thật và chọn cách ứng xử trung thực trong tình huống gần gũi.', 90),
    ('43495606-0000-5000-8000-000000000005', 6, 5, 'Tự lập trong học tập và đời sống', 'Đánh giá khả năng tự lập và thực hiện nhiệm vụ phù hợp mà không dựa dẫm vào người khác.', 120),
    ('43495606-0000-5000-8000-000000000006', 6, 6, 'Tự nhận thức bản thân', 'Nhận diện điểm mạnh, điểm yếu, giá trị của bản thân và lập kế hoạch phát huy hoặc cải thiện.', 120),
    ('43495606-0000-5000-8000-000000000007', 6, 7, 'Ứng phó tình huống nguy hiểm', 'Nhận biết nguy cơ đối với trẻ em và thực hành cách ứng phó, tìm hỗ trợ để giữ an toàn.', 120),
    ('43495606-0000-5000-8000-000000000008', 6, 8, 'Tiết kiệm tiền, thời gian và tài nguyên', 'Giải thích ý nghĩa tiết kiệm và chọn việc làm giảm lãng phí tiền, đồ dùng, thời gian, điện và nước.', 90),
    ('43495606-0000-5000-8000-000000000009', 6, 9, 'Công dân Việt Nam và quyền, nghĩa vụ cơ bản', 'Nhận biết căn cứ xác định công dân Việt Nam và nêu ví dụ thực hiện quyền, nghĩa vụ phù hợp lứa tuổi.', 120),
    ('43495606-0000-5000-8000-000000000010', 6, 10, 'Quyền và bổn phận của trẻ em', 'Nêu các quyền cơ bản, phân biệt hành vi bảo vệ hay xâm phạm quyền trẻ em và thực hiện bổn phận của mình.', 120),

    ('43495607-0000-5000-8000-000000000001', 7, 1, 'Truyền thống quê hương', 'Nêu giá trị một số truyền thống của quê hương và chọn việc làm phù hợp để giữ gìn, phát huy.', 120),
    ('43495607-0000-5000-8000-000000000002', 7, 2, 'Quan tâm, cảm thông và chia sẻ', 'Nhận biết nhu cầu của người khác và thể hiện sự quan tâm, cảm thông bằng lời nói, việc làm phù hợp.', 120),
    ('43495607-0000-5000-8000-000000000003', 7, 3, 'Học tập tự giác và tích cực', 'Đánh giá biểu hiện học tập tự giác, tích cực và lập cách cải thiện thói quen học của bản thân.', 90),
    ('43495607-0000-5000-8000-000000000004', 7, 4, 'Giữ chữ tín', 'Phân biệt hành vi giữ và không giữ chữ tín, giải thích ý nghĩa của việc thực hiện lời hứa.', 90),
    ('43495607-0000-5000-8000-000000000005', 7, 5, 'Bảo tồn di sản văn hóa', 'Nhận biết loại di sản, trách nhiệm của học sinh và việc làm phù hợp để bảo vệ di sản văn hóa.', 120),
    ('43495607-0000-5000-8000-000000000006', 7, 6, 'Ứng phó với căng thẳng', 'Nhận diện dấu hiệu, nguyên nhân căng thẳng và thực hành cách ứng phó tích cực, tìm hỗ trợ khi cần.', 120),
    ('43495607-0000-5000-8000-000000000007', 7, 7, 'Phòng chống bạo lực học đường', 'Nhận biết biểu hiện bạo lực học đường và chọn cách ứng phó, báo người có trách nhiệm để bảo vệ bản thân, bạn bè.', 120),
    ('43495607-0000-5000-8000-000000000008', 7, 8, 'Quản lí tiền cá nhân', 'Nêu nguyên tắc quản lí tiền hiệu quả và lập cách sử dụng khoản tiền cá nhân phù hợp.', 90),
    ('43495607-0000-5000-8000-000000000009', 7, 9, 'Phòng chống tệ nạn xã hội', 'Nhận biết hậu quả của tệ nạn xã hội và lựa chọn hành vi phòng tránh phù hợp với lứa tuổi.', 120),
    ('43495607-0000-5000-8000-000000000010', 7, 10, 'Quyền và nghĩa vụ trong gia đình', 'Nêu vai trò của gia đình, nhận biết quyền và nghĩa vụ thành viên và thực hiện trách nhiệm của bản thân.', 120),

    ('43495608-0000-5000-8000-000000000001', 8, 1, 'Truyền thống dân tộc Việt Nam', 'Nêu giá trị của một số truyền thống dân tộc và thực hiện việc làm phù hợp để giữ gìn, phát huy.', 120),
    ('43495608-0000-5000-8000-000000000002', 8, 2, 'Tôn trọng sự đa dạng văn hóa', 'Nhận biết sự đa dạng của các dân tộc, nền văn hóa và lựa chọn cách ứng xử tôn trọng, không kì thị.', 120),
    ('43495608-0000-5000-8000-000000000003', 8, 3, 'Lao động cần cù và sáng tạo', 'Nhận diện biểu hiện cần cù, sáng tạo và vận dụng vào nhiệm vụ học tập, lao động phù hợp.', 120),
    ('43495608-0000-5000-8000-000000000004', 8, 4, 'Bảo vệ lẽ phải', 'Phân biệt hành vi đúng, sai trong tình huống gần gũi và chọn cách lên tiếng bảo vệ lẽ phải phù hợp.', 90),
    ('43495608-0000-5000-8000-000000000005', 8, 5, 'Bảo vệ môi trường và tài nguyên', 'Giải thích trách nhiệm bảo vệ môi trường, tài nguyên và đề xuất việc làm thiết thực trong đời sống.', 120),
    ('43495608-0000-5000-8000-000000000006', 8, 6, 'Xác định mục tiêu cá nhân', 'Phân biệt các loại mục tiêu và lập kế hoạch hành động cụ thể để đạt một mục tiêu của bản thân.', 120),
    ('43495608-0000-5000-8000-000000000007', 8, 7, 'Phòng chống bạo lực gia đình', 'Nhận diện hành vi bạo lực gia đình và xác định cách phòng tránh, tìm hỗ trợ an toàn.', 120),
    ('43495608-0000-5000-8000-000000000008', 8, 8, 'Lập kế hoạch chi tiêu', 'Xây dựng kế hoạch chi tiêu đơn giản và giải thích cách cân đối nhu cầu với nguồn tiền.', 120),
    ('43495608-0000-5000-8000-000000000009', 8, 9, 'Phòng ngừa tai nạn vũ khí, cháy nổ và chất độc hại', 'Nhận biết nguy cơ, hậu quả và cách phòng ngừa tai nạn liên quan vũ khí, cháy nổ, chất độc hại.', 120),
    ('43495608-0000-5000-8000-000000000010', 8, 10, 'Quyền và nghĩa vụ lao động', 'Nêu ý nghĩa lao động, quyền và nghĩa vụ cơ bản của người lao động, lưu ý quy định với người chưa thành niên.', 120),

    ('43495609-0000-5000-8000-000000000001', 9, 1, 'Sống có lí tưởng', 'Giải thích ý nghĩa sống có lí tưởng và xác định hướng học tập, rèn luyện phù hợp với bản thân.', 120),
    ('43495609-0000-5000-8000-000000000002', 9, 2, 'Khoan dung', 'Nhận biết giá trị của khoan dung và chọn cách ứng xử tôn trọng trong tình huống bất đồng.', 90),
    ('43495609-0000-5000-8000-000000000003', 9, 3, 'Tham gia hoạt động cộng đồng', 'Nêu trách nhiệm của học sinh và lựa chọn hoạt động cộng đồng phù hợp để tham gia tích cực.', 120),
    ('43495609-0000-5000-8000-000000000004', 9, 4, 'Khách quan và công bằng', 'Nhận diện thiên vị, thiếu công bằng và đưa ra đánh giá dựa trên thông tin, tiêu chí rõ ràng.', 90),
    ('43495609-0000-5000-8000-000000000005', 9, 5, 'Bảo vệ hòa bình', 'Giải thích ý nghĩa hòa bình và lựa chọn việc làm phù hợp để góp phần bảo vệ hòa bình.', 120),
    ('43495609-0000-5000-8000-000000000006', 9, 6, 'Quản lí thời gian hiệu quả', 'Lập cách ưu tiên công việc và sử dụng thời gian hợp lí trong học tập, sinh hoạt.', 90),
    ('43495609-0000-5000-8000-000000000007', 9, 7, 'Thích ứng với thay đổi', 'Nhận diện thay đổi có thể xảy ra và đề xuất cách điều chỉnh, tìm hỗ trợ khi cần.', 90),
    ('43495609-0000-5000-8000-000000000008', 9, 8, 'Tiêu dùng thông minh', 'So sánh thông tin sản phẩm, quảng cáo, độ an toàn và phương thức thanh toán để lựa chọn tiêu dùng phù hợp.', 120),
    ('43495609-0000-5000-8000-000000000009', 9, 9, 'Vi phạm pháp luật và trách nhiệm pháp lí', 'Phân biệt loại vi phạm, trách nhiệm pháp lí và đánh giá hành vi trong một số tình huống gần gũi.', 120),
    ('43495609-0000-5000-8000-000000000010', 9, 10, 'Quyền tự do kinh doanh và nghĩa vụ đóng thuế', 'Nêu quy định cơ bản về quyền kinh doanh, nghĩa vụ đóng thuế và trách nhiệm công dân khi thực hiện.', 120)
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT',
  'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf',
  'verified'
FROM seed
JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'CIVIC_EDUCATION'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
