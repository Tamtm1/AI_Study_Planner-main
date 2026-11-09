-- Reviewed broad learning units for FOREIGN_LANGUAGE_1, grades 6–9; paraphrased from the MoET subject program.
-- Primary program: https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf
-- Minutes and order are planner estimates; semester is intentionally unset.
-- This subject is explicitly configured as English; another first foreign language requires a separate curriculum.
UPDATE subjects SET name = 'Tiếng Anh (Ngoại ngữ 1)', curriculum_version = 'GDPT 2018 - Tiếng Anh',
  source_url = 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf' WHERE code = 'FOREIGN_LANGUAGE_1' AND grade BETWEEN 6 AND 9;
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes, source_url) AS (
  VALUES
    ('138f07c1-335c-5f24-9cac-a0b8dd65017d', 6, 1, 'Tiếng Anh: trường học, bạn bè và gia đình', 'Nghe, nói, đọc, viết về trường học, bạn bè và gia đình bằng câu đơn giản.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('f1a55005-651e-5588-a442-d0c98e900b42', 6, 2, 'Tiếng Anh: cộng đồng và lễ hội', 'Tìm ý chính và trao đổi thông tin đơn giản về cộng đồng, lễ hội.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('44cf3a8a-2422-5c0a-af0b-7dbf5fc55c28', 6, 3, 'Tiếng Anh: thành phố và thế giới', 'Đọc thông tin ngắn, hỏi đáp về địa điểm và thành phố trên thế giới.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('1c1afc93-425b-5d14-b4ea-f1bfd5b574a0', 6, 4, 'Tiếng Anh: tương lai và môi trường sống', 'Diễn đạt dự định, ý tưởng đơn giản về ngôi nhà và cuộc sống tương lai.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('b36e87f4-4b55-5f66-b7d6-00314db54ae4', 6, 5, 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 6', 'Luyện âm, trọng âm, từ theo chủ điểm và cấu trúc câu phù hợp trình độ lớp 6.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('40f53f57-f98a-5516-b314-7e7eedbb99cd', 6, 6, 'Tiếng Anh: viết đoạn và giao tiếp ngắn', 'Viết đoạn ngắn, tham gia hội thoại và tự sửa lỗi cơ bản theo phản hồi.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('97b9296d-83fe-530e-a343-39033aaf1301', 7, 1, 'Tiếng Anh: sở thích và sức khỏe', 'Nghe, nói, đọc, viết về sở thích, thói quen và chăm sóc sức khỏe.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('5adc0a9b-07df-5507-b9ae-bc9c63c060c8', 7, 2, 'Tiếng Anh: dịch vụ cộng đồng và nghệ thuật', 'Trao đổi thông tin, cảm nhận về việc cộng đồng và hoạt động nghệ thuật.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('882a0b96-5259-53fa-b9c2-b15fb920b7f9', 7, 3, 'Tiếng Anh: thực phẩm và giáo dục', 'Đọc thông tin, trình bày lựa chọn về thực phẩm và học tập.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('40598ddb-11de-5f9f-95a5-71e12c306e3f', 7, 4, 'Tiếng Anh: quốc gia, lễ hội và giao thông', 'So sánh thông tin đơn giản về quốc gia nói tiếng Anh, lễ hội và giao thông tương lai.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('f975dd1c-01eb-5dc9-bd61-661d1361a0b8', 7, 5, 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 7', 'Luyện phát âm, từ theo chủ điểm và cấu trúc giao tiếp phù hợp trình độ lớp 7.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('9ab1a210-7d03-515b-ae8d-dbe90b9b5a05', 7, 6, 'Tiếng Anh: hội thoại và viết thông tin', 'Nghe ý chính, tham gia hội thoại và viết văn bản ngắn theo tình huống quen thuộc.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('bce15f58-aec8-5e42-9bff-79202d4c61de', 8, 1, 'Tiếng Anh: tuổi thiếu niên và thời gian rảnh', 'Trao đổi ý kiến, đọc và viết về sinh hoạt, sở thích của tuổi thiếu niên.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('40f0df78-2002-5825-92f2-3fab79cb6db6', 8, 2, 'Tiếng Anh: cuộc sống nông thôn và phong tục', 'So sánh thông tin về đời sống, phong tục và tập quán.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('683e4f2d-bbf1-5c2c-906c-dd1d693f6f23', 8, 3, 'Tiếng Anh: các dân tộc Việt Nam', 'Tìm ý chính và giới thiệu nét văn hóa bằng tiếng Anh phù hợp trình độ.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('6dbd205f-f427-5857-b47d-d7214f83bd8a', 8, 4, 'Tiếng Anh: thiên tai và môi trường', 'Nghe, đọc thông tin và trình bày cách ứng phó trong tình huống quen thuộc.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('c668bde3-8f2b-5c17-b567-a3d5892371b2', 8, 5, 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 8', 'Luyện trọng âm, ngữ điệu, từ vựng và câu ghép, câu phức cơ bản.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('3c5850d1-17bb-5917-9e1c-40fd69c4a19c', 8, 6, 'Tiếng Anh: thảo luận và viết đoạn', 'Trình bày ý kiến, viết đoạn có liên kết và tự chỉnh sửa theo phản hồi.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('02b9bddf-ced7-5572-9b42-d2448bdb4626', 9, 1, 'Tiếng Anh: môi trường và cuộc sống đô thị', 'Nghe, đọc và trao đổi ý kiến về môi trường sống, đô thị.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('f7a777f3-5323-5f8a-8720-2d687d884dba', 9, 2, 'Tiếng Anh: Việt Nam xưa và nay', 'So sánh thông tin về cuộc sống trong quá khứ và hiện tại.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('7fab921a-17e9-5527-85c0-232a80e3c630', 9, 3, 'Tiếng Anh: lối sống lành mạnh và du lịch', 'Trình bày ý kiến, đọc hiểu thông tin về sức khỏe, thiên nhiên, du lịch.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('86c940f3-4d4f-5187-b3af-d5cf86408559', 9, 4, 'Tiếng Anh: nghề nghiệp và thế giới', 'Trao đổi dự định nghề nghiệp và vai trò tiếng Anh trong giao tiếp quốc tế.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('8ffa85dd-1c3c-5676-bc3b-4b20e5b2a489', 9, 5, 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 9', 'Củng cố phát âm, từ theo chủ điểm và cấu trúc câu phù hợp trình độ lớp 9.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf'),
    ('632a7376-daac-5651-ac09-327a035d315e', 9, 6, 'Tiếng Anh: nghe hiểu, nói và viết thông tin', 'Tóm tắt ý chính từ hội thoại, thông báo; viết văn bản ngắn có liên kết.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf')
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', seed.source_url, 'verified'
FROM seed JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'FOREIGN_LANGUAGE_1'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
