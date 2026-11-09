-- Reviewed broad learning units for ARTS, grades 6–9; paraphrased from the MoET subject program.
-- Primary program: https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf and https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf
-- Minutes and order are planner estimates; semester is intentionally unset.
-- School-selected sports, art materials and technology modules are not prescribed by this seed.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes, source_url) AS (
  VALUES
    ('18bfeae4-a203-569a-9670-6717bd08884f', 6, 1, 'Âm nhạc: hát và thể hiện', 'Hát đúng giai điệu, lời ca và thể hiện sắc thái của bài hát phù hợp.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('cc3dd5b9-b289-506e-8267-0c0f5f1d1dbe', 6, 2, 'Âm nhạc: nghe, đọc và nhạc cụ', 'Nhận biết tiết tấu, giai điệu; đọc mẫu nhạc và thực hành nhạc cụ theo hướng dẫn.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('43fe78a2-719d-5836-9a9a-7dce2be14b5c', 6, 3, 'Âm nhạc: thường thức và sáng tạo', 'Nêu cảm nhận về tác phẩm, tác giả và tạo mẫu tiết tấu đơn giản.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('d6e8f60d-791f-5f39-8ff2-f085eab2a953', 6, 4, 'Mĩ thuật: tạo hình', 'Quan sát, sử dụng yếu tố tạo hình và tạo sản phẩm hai hoặc ba chiều theo chủ đề.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('e9782663-dafb-5fab-b213-4a6dcdd0b7a6', 6, 5, 'Mĩ thuật: ứng dụng và đánh giá', 'Tạo sản phẩm mĩ thuật ứng dụng, trưng bày và nhận xét ý tưởng, vật liệu.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('0b7ef1f6-ad21-58ef-9be5-300c0a772aa9', 7, 1, 'Âm nhạc: hát và biểu diễn', 'Hát đúng, phối hợp biểu diễn và nhận xét sắc thái bài hát.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('1ec1a65b-c3fa-5911-9608-662a06cbca22', 7, 2, 'Âm nhạc: nghe, đọc và nhạc cụ', 'Đọc nhạc, nhận biết yếu tố âm nhạc và thực hành mẫu tiết tấu phù hợp.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('33825eb3-c467-5baa-88fc-4a451e64b1f3', 7, 3, 'Âm nhạc: văn hóa và sáng tạo', 'Liên hệ âm nhạc với văn hóa và thử sáng tạo một cách thể hiện ngắn.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('c3df8d2b-0e94-55d1-af1d-13e282755c89', 7, 4, 'Mĩ thuật: tạo hình', 'Kết hợp đường nét, hình, màu, chất liệu để thể hiện ý tưởng tạo hình.', 150, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('bf6cb163-e868-56b7-85f5-a8e9b3552ade', 7, 5, 'Mĩ thuật: ứng dụng và thảo luận', 'Thiết kế sản phẩm ứng dụng và phân tích hiệu quả thẩm mĩ, công năng.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('97d0c0af-f5cd-5af0-b807-f29ce36b6a32', 8, 1, 'Âm nhạc: hát và biểu diễn', 'Thể hiện bài hát, phối hợp nhóm và tự điều chỉnh cách biểu diễn.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('3addd682-7b28-5ff2-951a-f9284997ba4f', 8, 2, 'Âm nhạc: nghe, đọc và nhạc cụ', 'Nhận biết cấu trúc, tiết tấu và thể hiện mẫu nhạc hoặc nhạc cụ phù hợp.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('384b4414-0622-5271-a963-d09319ef2e11', 8, 3, 'Âm nhạc: thường thức và sáng tạo', 'Phân tích cảm nhận tác phẩm và đề xuất ý tưởng âm nhạc ngắn.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('f89701f3-790a-545f-86e4-4310bdd47b04', 8, 4, 'Mĩ thuật: tạo hình và ứng dụng', 'Sáng tạo sản phẩm tạo hình hoặc ứng dụng, giải thích lựa chọn vật liệu và bố cục.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('d206b009-c0fe-56dc-ade0-ce188afccc34', 8, 5, 'Mĩ thuật: nghề nghiệp và đánh giá', 'Tìm hiểu nghề liên quan mĩ thuật và đánh giá sản phẩm theo tiêu chí.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('e74a59b8-09fe-565b-be7f-44e47dbcd3f7', 9, 1, 'Âm nhạc: hát và biểu diễn', 'Biểu diễn bài hát với cách thể hiện phù hợp, nhận xét kết quả cá nhân và nhóm.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('b81be1a8-768f-519c-b92a-97e5800efb16', 9, 2, 'Âm nhạc: nghe, đọc và nhạc cụ', 'Đọc, thực hành và so sánh yếu tố âm nhạc qua các mẫu nhạc.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('90b92deb-0c3d-5700-96ec-85beef64a9e0', 9, 3, 'Âm nhạc: văn hóa và sáng tạo', 'Liên hệ tác phẩm với bối cảnh văn hóa và tạo phương án thể hiện âm nhạc.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf'),
    ('d7f0bb87-29c9-5f22-affe-c6da8a3e5b9c', 9, 4, 'Mĩ thuật: tạo hình và ứng dụng', 'Phát triển ý tưởng, hoàn thiện sản phẩm tạo hình hoặc ứng dụng theo mục tiêu.', 180, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf'),
    ('d1fbabc0-f1e7-55a8-a1f8-4dc89651a8d9', 9, 5, 'Mĩ thuật: nghề nghiệp và trình bày', 'Tìm hiểu hướng nghề mĩ thuật, trưng bày và bảo vệ lựa chọn sáng tạo.', 120, 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf')
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', seed.source_url, 'verified'
FROM seed JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'ARTS'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
