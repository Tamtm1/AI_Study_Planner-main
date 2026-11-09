-- Reviewed broad learning units for EXPERIENTIAL_GUIDANCE, grades 6–9; paraphrased from the MoET subject program.
-- Primary program: https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf
-- Minutes and order are planner estimates; semester is intentionally unset.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes, source_url) AS (
  VALUES
    ('44a6c739-b7d9-55cc-a3c6-8a0436e96bba', 6, 1, 'Khám phá và chăm sóc bản thân', 'Nhận biết sở thích, khả năng; tổ chức góc học tập và thích nghi môi trường THCS.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('814e56a6-a09f-520e-b833-662aa57124b7', 6, 2, 'Gia đình và trường học', 'Thực hiện việc chăm sóc người thân, xây dựng quan hệ với bạn, thầy cô.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('ecadd267-5f09-5ddc-b976-f546c06c3334', 6, 3, 'Cộng đồng và hoạt động thiện nguyện', 'Lập kế hoạch việc làm giúp cộng đồng, ứng xử văn hóa ở nơi công cộng.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('a3a42033-11f9-5451-8203-8cdce6d21be9', 6, 4, 'Thiên nhiên và bảo vệ môi trường', 'Quan sát cảnh quan, xác định việc làm phù hợp để bảo vệ môi trường.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('22200547-32d1-5f63-8141-8efbe503f082', 6, 5, 'Tìm hiểu nghề nghiệp', 'Mô tả công việc, điều kiện an toàn và sở thích của bản thân với một số nghề.', 90, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('fd624d3a-bdbd-5d69-9d3d-a150c47899e8', 7, 1, 'Điểm mạnh, cảm xúc và sự kiên trì', 'Tự đánh giá điểm mạnh, hạn chế và luyện cách kiểm soát cảm xúc, vượt khó.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('f52dece8-f0e9-5e33-af3c-bd65ec18919e', 7, 2, 'Hợp tác trong gia đình, nhà trường', 'Lắng nghe, hợp tác và lập kế hoạch công việc phù hợp ở nhà, trường.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('3d92d0d5-927e-5c27-aca7-9620eed85877', 7, 3, 'Văn hóa cộng đồng', 'Ứng xử tôn trọng khác biệt và tham gia hoạt động thiện nguyện.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('e2af2f7b-7dac-51f7-872c-453506571e8d', 7, 4, 'Cảnh quan và môi trường', 'Tạo sản phẩm sau tham quan và truyền thông bảo vệ môi trường.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('8c13a59f-afa6-5b4f-a9e0-7b52baa5887e', 7, 5, 'Nghề ở địa phương', 'Tìm hiểu công việc, dụng cụ và phẩm chất cần có của nghề ở địa phương.', 90, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('0aaa708f-237d-5647-b812-7562c6439a5c', 8, 1, 'Tính cách, trách nhiệm và tự chủ', 'Nhận diện tính cách, điều chỉnh cảm xúc và thực hiện cam kết cá nhân.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('6e52d928-93b0-50b8-8095-d65ee86a971c', 8, 2, 'Gia đình, bạn bè và trường học', 'Xây dựng tình bạn, nhận biết bắt nạt và tham gia công việc gia đình, nhà trường.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('43cacd05-a17e-580c-b1c5-de9a5a82e700', 8, 3, 'Thiện nguyện và cộng đồng', 'Lập, thực hiện và đánh giá một hoạt động đóng góp cộng đồng.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('caf6ab97-1910-5d49-b3a1-54a70abac4bd', 8, 4, 'Cảnh quan và phòng tránh thiên tai', 'Giới thiệu cảnh quan và xây dựng thông điệp giảm rủi ro thiên tai.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('e3b51c2a-cd42-5e57-8863-952903846abb', 8, 5, 'Nghề nghiệp và kế hoạch học tập', 'So sánh yêu cầu nghề với năng lực, sở thích và lập kế hoạch học tập hướng nghiệp.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('8b8cbf5e-0636-5bc0-a59c-7cc3d961ecb0', 9, 1, 'Thích nghi và quản lí bản thân', 'Ứng phó căng thẳng, tự tạo động lực và lập ngân sách cá nhân phù hợp.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('7fdf8e4e-6840-5c50-b87e-e5ccf102f429', 9, 2, 'Gia đình và quan hệ học đường', 'Giải quyết bất đồng, tôn trọng khác biệt và góp phần phòng chống bắt nạt.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('b9404dad-6915-5114-b751-aee008ad8a61', 9, 3, 'Cộng đồng và truyền thông', 'Lập kế hoạch truyền thông về vấn đề học đường và tham gia hoạt động cộng đồng.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('9f199657-8942-5328-8f0d-1396172cc4fc', 9, 4, 'Bảo tồn cảnh quan, bảo vệ môi trường', 'Thiết kế sản phẩm giới thiệu cảnh quan và đề xuất việc làm bảo vệ môi trường.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf'),
    ('93a566aa-0999-539b-b34a-6696b9796278', 9, 5, 'Định hướng sau THCS', 'Đối chiếu hứng thú, năng lực với lựa chọn học tập, nghề nghiệp sau THCS.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf')
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', seed.source_url, 'verified'
FROM seed JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'EXPERIENTIAL_GUIDANCE'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
