-- Source mapping and data corrections; does not delete progress or tasks.
WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('18bfeae4-a203-569a-9670-6717bd08884f', 'TT32, môn Âm nhạc, mục V, lớp 6; PDF trang 21', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: hát và thể hiện', 'Hát đúng giai điệu, lời ca và thể hiện sắc thái của bài hát phù hợp.'),
    ('cc3dd5b9-b289-506e-8267-0c0f5f1d1dbe', 'TT32, môn Âm nhạc, mục V, lớp 6; PDF trang 21–23', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: nghe, đọc và nhạc cụ', 'Nhận biết tiết tấu, giai điệu; đọc mẫu nhạc và thực hành nhạc cụ theo hướng dẫn.'),
    ('43fe78a2-719d-5836-9a9a-7dce2be14b5c', 'TT32, môn Âm nhạc, mục V, lớp 6; PDF trang 23–24', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: thường thức và sáng tạo', 'Nêu cảm nhận về tác phẩm, tác giả và tạo mẫu tiết tấu đơn giản.'),
    ('d6e8f60d-791f-5f39-8ff2-f085eab2a953', 'TT32, môn Mĩ thuật, mục V, lớp 6; PDF trang 25–26', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: tạo hình', 'Quan sát, sử dụng yếu tố tạo hình và tạo sản phẩm hai hoặc ba chiều theo chủ đề.'),
    ('e9782663-dafb-5fab-b213-4a6dcdd0b7a6', 'TT32, môn Mĩ thuật, mục V, lớp 6; PDF trang 26–27', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: ứng dụng và đánh giá', 'Tạo sản phẩm mĩ thuật ứng dụng, trưng bày và nhận xét ý tưởng, vật liệu.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('0b7ef1f6-ad21-58ef-9be5-300c0a772aa9', 'TT32, môn Âm nhạc, mục V, lớp 7; PDF trang 24', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: hát và biểu diễn', 'Hát đúng, phối hợp biểu diễn và nhận xét sắc thái bài hát.'),
    ('1ec1a65b-c3fa-5911-9608-662a06cbca22', 'TT32, môn Âm nhạc, mục V, lớp 7; PDF trang 24–26', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: nghe, đọc và nhạc cụ', 'Đọc nhạc, nhận biết yếu tố âm nhạc và thực hành mẫu tiết tấu phù hợp.'),
    ('33825eb3-c467-5baa-88fc-4a451e64b1f3', 'TT32, môn Âm nhạc, mục V, lớp 7; PDF trang 26', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: văn hóa và sáng tạo', 'Liên hệ âm nhạc với văn hóa và thử sáng tạo một cách thể hiện ngắn.'),
    ('c3df8d2b-0e94-55d1-af1d-13e282755c89', 'TT32, môn Mĩ thuật, mục V, lớp 7; PDF trang 28–29', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: tạo hình', 'Kết hợp đường nét, hình, màu, chất liệu để thể hiện ý tưởng tạo hình.'),
    ('bf6cb163-e868-56b7-85f5-a8e9b3552ade', 'TT32, môn Mĩ thuật, mục V, lớp 7; PDF trang 29–30', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: ứng dụng và thảo luận', 'Thiết kế sản phẩm ứng dụng và phân tích hiệu quả thẩm mĩ, công năng.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('97d0c0af-f5cd-5af0-b807-f29ce36b6a32', 'TT32, môn Âm nhạc, mục V, lớp 8; PDF trang 27', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: hát và biểu diễn', 'Thể hiện bài hát, phối hợp nhóm và tự điều chỉnh cách biểu diễn.'),
    ('3addd682-7b28-5ff2-951a-f9284997ba4f', 'TT32, môn Âm nhạc, mục V, lớp 8; PDF trang 27–28', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: nghe, đọc và nhạc cụ', 'Nhận biết cấu trúc, tiết tấu và thể hiện mẫu nhạc hoặc nhạc cụ phù hợp.'),
    ('384b4414-0622-5271-a963-d09319ef2e11', 'TT32, môn Âm nhạc, mục V, lớp 8; PDF trang 28–29', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: thường thức và sáng tạo', 'Phân tích cảm nhận tác phẩm và đề xuất ý tưởng âm nhạc ngắn.'),
    ('f89701f3-790a-545f-86e4-4310bdd47b04', 'TT32, môn Mĩ thuật, mục V, lớp 8; PDF trang 30–33', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: tạo hình và ứng dụng', 'Sáng tạo sản phẩm tạo hình hoặc ứng dụng, giải thích lựa chọn vật liệu và bố cục.'),
    ('d206b009-c0fe-56dc-ade0-ce188afccc34', 'TT32, môn Mĩ thuật, mục V, lớp 8; PDF trang 33–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: nghề nghiệp và đánh giá', 'Tìm hiểu nghề liên quan mĩ thuật và đánh giá sản phẩm theo tiêu chí.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('e74a59b8-09fe-565b-be7f-44e47dbcd3f7', 'TT32, môn Âm nhạc, mục V, lớp 9; PDF trang 29–30', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: hát và biểu diễn', 'Biểu diễn bài hát với cách thể hiện phù hợp, nhận xét kết quả cá nhân và nhóm.'),
    ('b81be1a8-768f-519c-b92a-97e5800efb16', 'TT32, môn Âm nhạc, mục V, lớp 9; PDF trang 30–31', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: nghe, đọc và nhạc cụ', 'Đọc, thực hành và so sánh yếu tố âm nhạc qua các mẫu nhạc.'),
    ('90b92deb-0c3d-5700-96ec-85beef64a9e0', 'TT32, môn Âm nhạc, mục V, lớp 9; PDF trang 31–32', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf', 'Âm nhạc: văn hóa và sáng tạo', 'Liên hệ tác phẩm với bối cảnh văn hóa và tạo phương án thể hiện âm nhạc.'),
    ('d7f0bb87-29c9-5f22-affe-c6da8a3e5b9c', 'TT32, môn Mĩ thuật, mục V, lớp 9; PDF trang 34–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: tạo hình và ứng dụng', 'Phát triển ý tưởng, hoàn thiện sản phẩm tạo hình hoặc ứng dụng theo mục tiêu.'),
    ('d1fbabc0-f1e7-55a8-a1f8-4dc89651a8d9', 'TT32, môn Mĩ thuật, mục V, lớp 9; PDF trang 36–37', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf', 'Mĩ thuật: nghề nghiệp và trình bày', 'Tìm hiểu hướng nghề mĩ thuật, trưng bày và bảo vệ lựa chọn sáng tạo.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('43495606-0000-5000-8000-000000000001', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 28', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Truyền thống gia đình và dòng họ', 'Nêu một số truyền thống của gia đình, dòng họ và đề xuất việc làm phù hợp để giữ gìn, phát huy.'),
    ('43495606-0000-5000-8000-000000000002', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 28', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Yêu thương con người', 'Nhận biết biểu hiện của tình yêu thương, giải thích giá trị của nó và thực hiện việc làm quan tâm người khác.'),
    ('43495606-0000-5000-8000-000000000003', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 28–29', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Siêng năng và kiên trì', 'Phân biệt biểu hiện siêng năng, kiên trì với thói quen dễ bỏ cuộc và áp dụng trong học tập, sinh hoạt.'),
    ('43495606-0000-5000-8000-000000000004', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 29', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tôn trọng sự thật', 'Nhận diện lời nói, hành vi tôn trọng sự thật và chọn cách ứng xử trung thực trong tình huống gần gũi.'),
    ('43495606-0000-5000-8000-000000000005', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 29', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tự lập trong học tập và đời sống', 'Đánh giá khả năng tự lập và thực hiện nhiệm vụ phù hợp mà không dựa dẫm vào người khác.'),
    ('43495606-0000-5000-8000-000000000006', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 29', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tự nhận thức bản thân', 'Nhận diện điểm mạnh, điểm yếu, giá trị của bản thân và lập kế hoạch phát huy hoặc cải thiện.'),
    ('43495606-0000-5000-8000-000000000007', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 29–30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Ứng phó tình huống nguy hiểm', 'Nhận biết nguy cơ đối với trẻ em và thực hành cách ứng phó, tìm hỗ trợ để giữ an toàn.'),
    ('43495606-0000-5000-8000-000000000008', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tiết kiệm tiền, thời gian và tài nguyên', 'Giải thích ý nghĩa tiết kiệm và chọn việc làm giảm lãng phí tiền, đồ dùng, thời gian, điện và nước.'),
    ('43495606-0000-5000-8000-000000000009', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Công dân Việt Nam và quyền, nghĩa vụ cơ bản', 'Nhận biết căn cứ xác định công dân Việt Nam và nêu ví dụ thực hiện quyền, nghĩa vụ phù hợp lứa tuổi.'),
    ('43495606-0000-5000-8000-000000000010', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 6; PDF trang 30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quyền và bổn phận của trẻ em', 'Nêu các quyền cơ bản, phân biệt hành vi bảo vệ hay xâm phạm quyền trẻ em và thực hiện bổn phận của mình.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('43495607-0000-5000-8000-000000000001', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 31', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Truyền thống quê hương', 'Nêu giá trị một số truyền thống của quê hương và chọn việc làm phù hợp để giữ gìn, phát huy.'),
    ('43495607-0000-5000-8000-000000000002', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 31', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quan tâm, cảm thông và chia sẻ', 'Nhận biết nhu cầu của người khác và thể hiện sự quan tâm, cảm thông bằng lời nói, việc làm phù hợp.'),
    ('43495607-0000-5000-8000-000000000003', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 31', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Học tập tự giác và tích cực', 'Đánh giá biểu hiện học tập tự giác, tích cực và lập cách cải thiện thói quen học của bản thân.'),
    ('43495607-0000-5000-8000-000000000004', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 31–32', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Giữ chữ tín', 'Phân biệt hành vi giữ và không giữ chữ tín, giải thích ý nghĩa của việc thực hiện lời hứa.'),
    ('43495607-0000-5000-8000-000000000005', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 32', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Bảo tồn di sản văn hóa', 'Nhận biết loại di sản, trách nhiệm của học sinh và việc làm phù hợp để bảo vệ di sản văn hóa.'),
    ('43495607-0000-5000-8000-000000000006', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 32', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Ứng phó với căng thẳng', 'Nhận diện dấu hiệu, nguyên nhân căng thẳng và thực hành cách ứng phó tích cực, tìm hỗ trợ khi cần.'),
    ('43495607-0000-5000-8000-000000000007', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 32–33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Phòng chống bạo lực học đường', 'Nhận biết biểu hiện bạo lực học đường và chọn cách ứng phó, báo người có trách nhiệm để bảo vệ bản thân, bạn bè.'),
    ('43495607-0000-5000-8000-000000000008', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quản lí tiền cá nhân', 'Nêu nguyên tắc quản lí tiền hiệu quả và lập cách sử dụng khoản tiền cá nhân phù hợp.'),
    ('43495607-0000-5000-8000-000000000009', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Phòng chống tệ nạn xã hội', 'Nhận biết hậu quả của tệ nạn xã hội và lựa chọn hành vi phòng tránh phù hợp với lứa tuổi.'),
    ('43495607-0000-5000-8000-000000000010', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 7; PDF trang 33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quyền và nghĩa vụ trong gia đình', 'Nêu vai trò của gia đình, nhận biết quyền và nghĩa vụ thành viên và thực hiện trách nhiệm của bản thân.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('43495608-0000-5000-8000-000000000001', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 34', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Truyền thống dân tộc Việt Nam', 'Nêu giá trị của một số truyền thống dân tộc và thực hiện việc làm phù hợp để giữ gìn, phát huy.'),
    ('43495608-0000-5000-8000-000000000002', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 34', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tôn trọng sự đa dạng văn hóa', 'Nhận biết sự đa dạng của các dân tộc, nền văn hóa và lựa chọn cách ứng xử tôn trọng, không kì thị.'),
    ('43495608-0000-5000-8000-000000000003', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 34', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Lao động cần cù và sáng tạo', 'Nhận diện biểu hiện cần cù, sáng tạo và vận dụng vào nhiệm vụ học tập, lao động phù hợp.'),
    ('43495608-0000-5000-8000-000000000004', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Bảo vệ lẽ phải', 'Phân biệt hành vi đúng, sai trong tình huống gần gũi và chọn cách lên tiếng bảo vệ lẽ phải phù hợp.'),
    ('43495608-0000-5000-8000-000000000005', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Bảo vệ môi trường và tài nguyên', 'Giải thích trách nhiệm bảo vệ môi trường, tài nguyên và đề xuất việc làm thiết thực trong đời sống.'),
    ('43495608-0000-5000-8000-000000000006', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Xác định mục tiêu cá nhân', 'Phân biệt các loại mục tiêu và lập kế hoạch hành động cụ thể để đạt một mục tiêu của bản thân.'),
    ('43495608-0000-5000-8000-000000000007', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 35–36', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Phòng chống bạo lực gia đình', 'Nhận diện hành vi bạo lực gia đình và xác định cách phòng tránh, tìm hỗ trợ an toàn.'),
    ('43495608-0000-5000-8000-000000000008', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 36', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Lập kế hoạch chi tiêu', 'Xây dựng kế hoạch chi tiêu đơn giản và giải thích cách cân đối nhu cầu với nguồn tiền.'),
    ('43495608-0000-5000-8000-000000000009', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 36', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Phòng ngừa tai nạn vũ khí, cháy nổ và chất độc hại', 'Nhận biết nguy cơ, hậu quả và cách phòng ngừa tai nạn liên quan vũ khí, cháy nổ, chất độc hại.'),
    ('43495608-0000-5000-8000-000000000010', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 8; PDF trang 36–37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quyền và nghĩa vụ lao động', 'Nêu ý nghĩa lao động, quyền và nghĩa vụ cơ bản của người lao động, lưu ý quy định với người chưa thành niên.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('43495609-0000-5000-8000-000000000001', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Sống có lí tưởng', 'Giải thích ý nghĩa sống có lí tưởng và xác định hướng học tập, rèn luyện phù hợp với bản thân.'),
    ('43495609-0000-5000-8000-000000000002', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Khoan dung', 'Nhận biết giá trị của khoan dung và chọn cách ứng xử tôn trọng trong tình huống bất đồng.'),
    ('43495609-0000-5000-8000-000000000003', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tham gia hoạt động cộng đồng', 'Nêu trách nhiệm của học sinh và lựa chọn hoạt động cộng đồng phù hợp để tham gia tích cực.'),
    ('43495609-0000-5000-8000-000000000004', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 38', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Khách quan và công bằng', 'Nhận diện thiên vị, thiếu công bằng và đưa ra đánh giá dựa trên thông tin, tiêu chí rõ ràng.'),
    ('43495609-0000-5000-8000-000000000005', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 38', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Bảo vệ hòa bình', 'Giải thích ý nghĩa hòa bình và lựa chọn việc làm phù hợp để góp phần bảo vệ hòa bình.'),
    ('43495609-0000-5000-8000-000000000006', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 38', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quản lí thời gian hiệu quả', 'Lập cách ưu tiên công việc và sử dụng thời gian hợp lí trong học tập, sinh hoạt.'),
    ('43495609-0000-5000-8000-000000000007', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 38', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Thích ứng với thay đổi', 'Nhận diện thay đổi có thể xảy ra và đề xuất cách điều chỉnh, tìm hỗ trợ khi cần.'),
    ('43495609-0000-5000-8000-000000000008', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 38–39', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Tiêu dùng thông minh', 'So sánh thông tin sản phẩm, quảng cáo, độ an toàn và phương thức thanh toán để lựa chọn tiêu dùng phù hợp.'),
    ('43495609-0000-5000-8000-000000000009', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 39', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Vi phạm pháp luật và trách nhiệm pháp lí', 'Phân biệt loại vi phạm, trách nhiệm pháp lí và đánh giá hành vi trong một số tình huống gần gũi.'),
    ('43495609-0000-5000-8000-000000000010', 'TT32, môn CIVIC_EDUCATION, mục V, lớp 9; PDF trang 39', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/4_ctgiao_duc_cong_dan_18201918.pdf', 'Quyền tự do kinh doanh và nghĩa vụ đóng thuế', 'Nêu quy định cơ bản về quyền kinh doanh, nghĩa vụ đóng thuế và trách nhiệm công dân khi thực hiện.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('44a6c739-b7d9-55cc-a3c6-8a0436e96bba', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 6; PDF trang 23', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Khám phá và chăm sóc bản thân', 'Nhận biết sở thích, khả năng; tổ chức góc học tập và thích nghi môi trường THCS.'),
    ('814e56a6-a09f-520e-b833-662aa57124b7', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 6; PDF trang 23–24', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Gia đình và trường học', 'Thực hiện việc chăm sóc người thân, xây dựng quan hệ với bạn, thầy cô.'),
    ('ecadd267-5f09-5ddc-b976-f546c06c3334', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 6; PDF trang 24', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Cộng đồng và hoạt động thiện nguyện', 'Lập kế hoạch việc làm giúp cộng đồng, ứng xử văn hóa ở nơi công cộng.'),
    ('a3a42033-11f9-5451-8203-8cdce6d21be9', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 6; PDF trang 24', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Thiên nhiên và bảo vệ môi trường', 'Quan sát cảnh quan, xác định việc làm phù hợp để bảo vệ môi trường.'),
    ('22200547-32d1-5f63-8141-8efbe503f082', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 6; PDF trang 24–25', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Tìm hiểu nghề nghiệp', 'Mô tả công việc, điều kiện an toàn và sở thích của bản thân với một số nghề.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('fd624d3a-bdbd-5d69-9d3d-a150c47899e8', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 7; PDF trang 25', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Điểm mạnh, cảm xúc và sự kiên trì', 'Tự đánh giá điểm mạnh, hạn chế và luyện cách kiểm soát cảm xúc, vượt khó.'),
    ('f52dece8-f0e9-5e33-af3c-bd65ec18919e', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 7; PDF trang 26', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Hợp tác trong gia đình, nhà trường', 'Lắng nghe, hợp tác và lập kế hoạch công việc phù hợp ở nhà, trường.'),
    ('3d92d0d5-927e-5c27-aca7-9620eed85877', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 7; PDF trang 26', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Văn hóa cộng đồng', 'Ứng xử tôn trọng khác biệt và tham gia hoạt động thiện nguyện.'),
    ('e2af2f7b-7dac-51f7-872c-453506571e8d', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 7; PDF trang 27', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Cảnh quan và môi trường', 'Tạo sản phẩm sau tham quan và truyền thông bảo vệ môi trường.'),
    ('8c13a59f-afa6-5b4f-a9e0-7b52baa5887e', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 7; PDF trang 27', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Nghề ở địa phương', 'Tìm hiểu công việc, dụng cụ và phẩm chất cần có của nghề ở địa phương.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('0aaa708f-237d-5647-b812-7562c6439a5c', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 8; PDF trang 28', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Tính cách, trách nhiệm và tự chủ', 'Nhận diện tính cách, điều chỉnh cảm xúc và thực hiện cam kết cá nhân.'),
    ('6e52d928-93b0-50b8-8095-d65ee86a971c', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 8; PDF trang 28–29', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Gia đình, bạn bè và trường học', 'Xây dựng tình bạn, nhận biết bắt nạt và tham gia công việc gia đình, nhà trường.'),
    ('43cacd05-a17e-580c-b1c5-de9a5a82e700', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 8; PDF trang 29', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Thiện nguyện và cộng đồng', 'Lập, thực hiện và đánh giá một hoạt động đóng góp cộng đồng.'),
    ('caf6ab97-1910-5d49-b3a1-54a70abac4bd', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 8; PDF trang 29', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Cảnh quan và phòng tránh thiên tai', 'Giới thiệu cảnh quan và xây dựng thông điệp giảm rủi ro thiên tai.'),
    ('e3b51c2a-cd42-5e57-8863-952903846abb', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 8; PDF trang 30', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Nghề nghiệp và kế hoạch học tập', 'So sánh yêu cầu nghề với năng lực, sở thích và lập kế hoạch học tập hướng nghiệp.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('8b8cbf5e-0636-5bc0-a59c-7cc3d961ecb0', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 9; PDF trang 30–31', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Thích nghi và quản lí bản thân', 'Ứng phó căng thẳng, tự tạo động lực và lập ngân sách cá nhân phù hợp.'),
    ('7fdf8e4e-6840-5c50-b87e-e5ccf102f429', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 9; PDF trang 31', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Gia đình và quan hệ học đường', 'Giải quyết bất đồng, tôn trọng khác biệt và góp phần phòng chống bắt nạt.'),
    ('b9404dad-6915-5114-b751-aee008ad8a61', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 9; PDF trang 31–32', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Cộng đồng và truyền thông', 'Lập kế hoạch truyền thông về vấn đề học đường và tham gia hoạt động cộng đồng.'),
    ('9f199657-8942-5328-8f0d-1396172cc4fc', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 9; PDF trang 32', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Bảo tồn cảnh quan, bảo vệ môi trường', 'Thiết kế sản phẩm giới thiệu cảnh quan và đề xuất việc làm bảo vệ môi trường.'),
    ('93a566aa-0999-539b-b34a-6696b9796278', 'TT32, môn EXPERIENTIAL_GUIDANCE, mục V, lớp 9; PDF trang 32–33', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf', 'Định hướng sau THCS', 'Đối chiếu hứng thú, năng lực với lựa chọn học tập, nghề nghiệp sau THCS.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('138f07c1-335c-5f24-9cac-a0b8dd65017d', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 6; PDF trang 32–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: trường học, bạn bè và gia đình', 'Nghe, nói, đọc, viết về trường học, bạn bè và gia đình bằng câu đơn giản.'),
    ('f1a55005-651e-5588-a442-d0c98e900b42', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 6; PDF trang 32–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: cộng đồng và lễ hội', 'Tìm ý chính và trao đổi thông tin đơn giản về cộng đồng, lễ hội.'),
    ('44cf3a8a-2422-5c0a-af0b-7dbf5fc55c28', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 6; PDF trang 32–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: thành phố và thế giới', 'Đọc thông tin ngắn, hỏi đáp về địa điểm và thành phố trên thế giới.'),
    ('1c1afc93-425b-5d14-b4ea-f1bfd5b574a0', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 6; PDF trang 32–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: tương lai và môi trường sống', 'Diễn đạt dự định, ý tưởng đơn giản về ngôi nhà và cuộc sống tương lai.'),
    ('b36e87f4-4b55-5f66-b7d6-00314db54ae4', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 6; PDF trang 32–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 6', 'Luyện âm, trọng âm, từ theo chủ điểm và cấu trúc câu phù hợp trình độ lớp 6.'),
    ('40f53f57-f98a-5516-b314-7e7eedbb99cd', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 6; PDF trang 33–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: viết đoạn và giao tiếp ngắn', 'Viết đoạn ngắn, tham gia hội thoại và tự sửa lỗi cơ bản theo phản hồi.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('97b9296d-83fe-530e-a343-39033aaf1301', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 34–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: sở thích và sức khỏe', 'Nghe, nói, đọc, viết về sở thích, thói quen và chăm sóc sức khỏe.'),
    ('5adc0a9b-07df-5507-b9ae-bc9c63c060c8', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 34–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: dịch vụ cộng đồng và nghệ thuật', 'Trao đổi thông tin, cảm nhận về việc cộng đồng và hoạt động nghệ thuật.'),
    ('882a0b96-5259-53fa-b9c2-b15fb920b7f9', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 34–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: thực phẩm và giáo dục', 'Đọc thông tin, trình bày lựa chọn về thực phẩm và học tập.'),
    ('40598ddb-11de-5f9f-95a5-71e12c306e3f', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 34–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: quốc gia, lễ hội và giao thông', 'So sánh thông tin đơn giản về quốc gia nói tiếng Anh, lễ hội và giao thông tương lai.'),
    ('f975dd1c-01eb-5dc9-bd61-661d1361a0b8', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 34–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 7', 'Luyện phát âm, từ theo chủ điểm và cấu trúc giao tiếp phù hợp trình độ lớp 7.'),
    ('9ab1a210-7d03-515b-ae8d-dbe90b9b5a05', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 35–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: hội thoại và viết thông tin', 'Nghe ý chính, tham gia hội thoại và viết văn bản ngắn theo tình huống quen thuộc.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('bce15f58-aec8-5e42-9bff-79202d4c61de', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 36–38', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: tuổi thiếu niên và thời gian rảnh', 'Trao đổi ý kiến, đọc và viết về sinh hoạt, sở thích của tuổi thiếu niên.'),
    ('40f0df78-2002-5825-92f2-3fab79cb6db6', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 36–38', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: cuộc sống nông thôn và phong tục', 'So sánh thông tin về đời sống, phong tục và tập quán.'),
    ('683e4f2d-bbf1-5c2c-906c-dd1d693f6f23', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 36–38', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: các dân tộc Việt Nam', 'Tìm ý chính và giới thiệu nét văn hóa bằng tiếng Anh phù hợp trình độ.'),
    ('6dbd205f-f427-5857-b47d-d7214f83bd8a', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 36–38', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: thiên tai và môi trường', 'Nghe, đọc thông tin và trình bày cách ứng phó trong tình huống quen thuộc.'),
    ('c668bde3-8f2b-5c17-b567-a3d5892371b2', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 36–38', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 8', 'Luyện trọng âm, ngữ điệu, từ vựng và câu ghép, câu phức cơ bản.'),
    ('3c5850d1-17bb-5917-9e1c-40fd69c4a19c', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 37–38', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: thảo luận và viết đoạn', 'Trình bày ý kiến, viết đoạn có liên kết và tự chỉnh sửa theo phản hồi.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('02b9bddf-ced7-5572-9b42-d2448bdb4626', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 9; PDF trang 38–40', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: môi trường và cuộc sống đô thị', 'Nghe, đọc và trao đổi ý kiến về môi trường sống, đô thị.'),
    ('f7a777f3-5323-5f8a-8720-2d687d884dba', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 9; PDF trang 38–40', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: Việt Nam xưa và nay', 'So sánh thông tin về cuộc sống trong quá khứ và hiện tại.'),
    ('7fab921a-17e9-5527-85c0-232a80e3c630', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 9; PDF trang 38–40', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: lối sống lành mạnh và du lịch', 'Trình bày ý kiến, đọc hiểu thông tin về sức khỏe, thiên nhiên, du lịch.'),
    ('86c940f3-4d4f-5187-b3af-d5cf86408559', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 9; PDF trang 38–40', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: nghề nghiệp và thế giới', 'Trao đổi dự định nghề nghiệp và vai trò tiếng Anh trong giao tiếp quốc tế.'),
    ('8ffa85dd-1c3c-5676-bc3b-4b20e5b2a489', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 9; PDF trang 38–40', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 9', 'Củng cố phát âm, từ theo chủ điểm và cấu trúc câu phù hợp trình độ lớp 9.'),
    ('632a7376-daac-5651-ac09-327a035d315e', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 9; PDF trang 39–41', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'Tiếng Anh: nghe hiểu, nói và viết thông tin', 'Tóm tắt ý chính từ hội thoại, thông báo; viết văn bản ngắn có liên kết.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('9fabd1f9-c7bf-546a-92be-154855c93457', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 15–16; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Lịch sử và tư liệu lịch sử', 'Phân biệt tư liệu lịch sử, xếp sự kiện theo thời gian và giải thích ích lợi của học lịch sử.'),
    ('4b5441e1-7b86-5414-8b5d-07ba96ebe258', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 16–17; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Nguồn gốc loài người và xã hội nguyên thủy', 'Trình bày quá trình xuất hiện loài người, đời sống nguyên thủy và sự chuyển biến sang xã hội có giai cấp.'),
    ('9038eea8-ae64-500e-8cba-fc9fe4cf5314', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 17–18; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Các nền văn minh cổ đại', 'Xác định trên bản đồ và nêu đặc trưng, thành tựu tiêu biểu của các nền văn minh cổ đại.'),
    ('53920d9c-b9b3-592e-9b30-14c06fdf7a45', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 18; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Đông Nam Á từ đầu Công nguyên đến thế kỉ X', 'Mô tả sự hình thành các vương quốc và sự giao lưu kinh tế, văn hóa ở Đông Nam Á.'),
    ('23ae6a6d-d018-5038-927a-7818b4c2ff78', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 18–19; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Văn Lang, Âu Lạc', 'Trình bày sự thành lập, tổ chức nhà nước và đời sống cư dân Văn Lang, Âu Lạc.'),
    ('0e965671-f8b4-5dfd-9108-37e79b46c8e3', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 19–20; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam thời Bắc thuộc và giành độc lập', 'Trình bày biến đổi xã hội, các cuộc đấu tranh tiêu biểu và ý nghĩa chiến thắng Bạch Đằng năm 938.'),
    ('beada5fc-6b3e-5659-b225-748564c2bfd3', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 20; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Champa và Phù Nam', 'Mô tả sự hình thành, phát triển và thành tựu văn hóa của Champa, Phù Nam.'),
    ('766f3843-3133-5559-8db8-c4811837206a', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 10–12; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Bản đồ, Trái Đất và chuyển động', 'Sử dụng kinh vĩ tuyến, tọa độ, tỉ lệ bản đồ và giải thích hệ quả chuyển động của Trái Đất.'),
    ('b251b682-3b28-5535-8daf-fcaa1298aa1b', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 12–14; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Địa hình, khí hậu và nước trên Trái Đất', 'Nhận biết địa hình, khí hậu, vòng tuần hoàn nước và đọc biểu đồ nhiệt độ, lượng mưa đơn giản.'),
    ('9bdd2631-ab08-5de4-99bb-3ef7f7ca3a5c', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 6; PDF trang 14–15; đối chiếu TT17/2025 Phụ lục II, PDF trang 8–9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Đất, sinh vật và quan hệ con người với thiên nhiên', 'Mô tả phân bố đất, sinh vật và đề xuất việc làm bảo vệ môi trường tự nhiên.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('3b81e82e-7a98-5a07-bf86-384540ef00d0', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 20–21; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Châu Âu', 'Đọc bản đồ để trình bày tự nhiên, dân cư, kinh tế và vấn đề môi trường ở châu Âu.'),
    ('b3bb6bcb-a0c4-512d-993e-77f2d889ef47', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 21–22; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Châu Á', 'Phân tích đặc điểm tự nhiên, dân cư, kinh tế và cách khai thác thiên nhiên ở châu Á.'),
    ('f6c7cdd8-609c-5e0b-ba53-73975b46106a', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 22; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Châu Phi', 'Trình bày đặc điểm tự nhiên, dân cư và các vấn đề xã hội, môi trường của châu Phi.'),
    ('6ff16c9c-8abd-5654-bc5d-ba6f80059a41', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 22–24; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Châu Mỹ, châu Đại Dương và châu Nam Cực', 'So sánh nét chính về tự nhiên, dân cư và khai thác thiên nhiên của các châu lục.'),
    ('34bef717-6f0b-587d-9606-ceea2a59828b', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 24–25; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Châu Âu thời trung đại và các cuộc phát kiến địa lí', 'Giải thích biến đổi xã hội Tây Âu thời trung đại và hệ quả của các cuộc phát kiến địa lí.'),
    ('1c4945a0-1415-5aca-8317-f4951be42442', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 25–26; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Trung Quốc, Ấn Độ và Đông Nam Á thời trung đại', 'Trình bày các triều đại, vương quốc và thành tựu văn hóa tiêu biểu trong khu vực.'),
    ('6616c90c-9b45-570c-ac01-fd4e6e704926', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 27; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam từ thế kỉ X đến đầu thế kỉ XIII', 'Mô tả công cuộc xây dựng đất nước và bảo vệ độc lập thời Ngô, Đinh, Tiền Lê và Lý.'),
    ('26f463b3-ca92-5a5e-9452-4cdac3707dc8', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 27–28; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam thời Trần và Hồ', 'Phân tích tổ chức đất nước, kháng chiến chống ngoại xâm và chuyển biến cuối thời Trần.'),
    ('9063dd81-0f87-5d0c-ada4-4ef5ef19b216', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 28–29; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Khởi nghĩa Lam Sơn và nhà Lê sơ', 'Nêu diễn biến chính của khởi nghĩa Lam Sơn và thành tựu chính trị, kinh tế, văn hóa thời Lê sơ.'),
    ('9843c770-ac49-579a-b2d9-c5602b57c89b', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 7; PDF trang 29, mục V.3 trang 50–51; đối chiếu TT17/2025 Phụ lục II, PDF trang 9', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Đô thị và giao lưu lịch sử, địa lí', 'Liên hệ sự hình thành đô thị với thương mại, dân cư và không gian địa lí.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('c504059a-0136-5c88-b7a8-27fd48d9be56', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 30–31; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Vị trí và địa hình Việt Nam', 'Trình bày vị trí, phạm vi lãnh thổ Việt Nam và các tỉnh, thành phố; giải thích đặc điểm, phân hóa địa hình.'),
    ('4e374099-6f87-5016-81b7-124d92f91f68', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 31–32; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Khí hậu và thủy văn Việt Nam', 'Đọc biểu đồ khí hậu, phân tích khí hậu, sông ngòi và tác động của biến đổi khí hậu tới tự nhiên Việt Nam.'),
    ('7bbab46f-5fdc-5b28-a7a8-4709c59b4852', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 32–33; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Đất, sinh vật và biển đảo Việt Nam', 'Trình bày đặc điểm tài nguyên đất, sinh vật, biển đảo và nhu cầu bảo tồn.'),
    ('297006f4-f114-5f25-8bff-51d96d617db1', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 33; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Cách mạng tư sản và cách mạng công nghiệp', 'So sánh các cuộc cách mạng tư sản tiêu biểu và tác động của cách mạng công nghiệp.'),
    ('3d58e850-77b5-5949-8ccd-5fc5c2c5d363', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 34; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Đông Nam Á dưới tác động của chủ nghĩa thực dân', 'Mô tả quá trình xâm lược và đấu tranh chống thực dân ở Đông Nam Á.'),
    ('b68e939b-69bb-55ad-b6c5-20320fc14d6b', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 34–35; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam thế kỉ XVI đến XVIII', 'Trình bày xung đột, khai phá vùng đất phía Nam, kinh tế, văn hóa và vai trò Nguyễn Huệ–Quang Trung.'),
    ('4e0c0571-883e-5680-a303-9b2e73fd5350', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 37–38; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam thế kỉ XIX', 'Nêu cải cách, tình hình đất nước và quá trình xâm lược, kháng chiến chống Pháp.'),
    ('88eddbf0-3919-5b85-a34d-15b54a023503', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 35–38; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Thế giới và Việt Nam đầu thế kỉ XX', 'Liên hệ biến đổi xã hội, phong trào giải phóng và những sự kiện chính đầu thế kỉ XX.'),
    ('2dd649b7-9aca-546a-aeaf-00d07eeea2ab', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 38; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Văn minh châu thổ sông Hồng, sông Cửu Long', 'Giải thích quan hệ giữa môi trường châu thổ và lịch sử khai khẩn, thích ứng của cư dân.'),
    ('5724d65c-33f8-574f-9300-d26c404c8ab4', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 8; PDF trang 38; đối chiếu TT17/2025 Phụ lục II, PDF trang 9–10', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Chủ quyền Việt Nam ở Biển Đông trong lịch sử', 'Sử dụng tư liệu để trình bày quá trình xác lập, thực thi chủ quyền biển đảo.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('72b541e2-faaf-5ed6-bbfc-4aaafb79d989', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 39; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Dân cư và lao động Việt Nam', 'Đọc dữ liệu dân số, phân bố dân cư; trình bày nguồn lao động, sử dụng lao động và hướng giải quyết việc làm.'),
    ('ed19582d-df7f-5d88-8b10-6d6b4b2fe7ab', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 39–40; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Nông, lâm, thủy sản Việt Nam', 'Phân tích một nhân tố ảnh hưởng, sự phát triển và phân bố nông, lâm, thủy sản; tìm hiểu mô hình sản xuất hiệu quả.'),
    ('cee291ee-90d2-5478-929f-7a2c9982cb48', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 40–41; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Công nghiệp và dịch vụ Việt Nam', 'Xác định hình thức tổ chức lãnh thổ công nghiệp, tuyến giao thông và trình bày phát triển bưu chính viễn thông.'),
    ('73641b44-fe36-59a4-96a3-09c9893f528b', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 41–44; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Các vùng kinh tế - xã hội Việt Nam', 'Dùng bản đồ, số liệu hiện hành để so sánh thế mạnh và thách thức của các vùng sau điều chỉnh hành chính.'),
    ('317e024a-f4f8-5bae-a95b-4b64e622af52', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 50–51; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Đô thị hóa và phát triển bền vững', 'Phân tích đô thị hóa, chênh lệch vùng và lựa chọn giải pháp phát triển bền vững.'),
    ('8dac1dd3-62f1-5975-ad12-166a7a5455c8', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 45–46; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Thế giới từ năm 1918 đến năm 1945', 'Tóm tắt những chuyển biến và sự kiện lớn của thế giới giữa hai cuộc chiến tranh.'),
    ('3d9369db-e02e-5d01-89e8-5ac6f7ba4c2b', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 46–47; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam từ năm 1918 đến năm 1945', 'Trình bày các phong trào yêu nước và quá trình dẫn đến Cách mạng tháng Tám.'),
    ('5124886f-6885-5fc6-b71d-6ee50504d94a', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 47–48, 50; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Thế giới từ năm 1945 đến nay', 'Phân tích những thay đổi chính của quan hệ quốc tế, khu vực và đời sống thế giới.'),
    ('0fb719d6-0ddb-5536-b7a2-d1a8832dea7d', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 48–50; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Việt Nam từ năm 1945 đến nay', 'Xếp và giải thích các giai đoạn kháng chiến, thống nhất, đổi mới và hội nhập.'),
    ('3ea7533b-46b8-53ae-bdc1-7c2751f30b9a', 'TT32, môn HISTORY_GEOGRAPHY, mục V, lớp 9; PDF trang 45, 51–52; đối chiếu TT17/2025 Phụ lục II, PDF trang 10–14', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf', 'Biển đảo và chủ quyền Việt Nam hiện nay', 'Liên hệ tư liệu lịch sử, bản đồ và quy định hiện hành khi tìm hiểu biển đảo Việt Nam.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('494e4606-0000-5000-8000-000000000001', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 29', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Thông tin, dữ liệu và xử lí thông tin', 'Phân biệt thông tin, dữ liệu và vật mang tin; mô tả các bước xử lí thông tin với ví dụ gần gũi.'),
    ('494e4606-0000-5000-8000-000000000002', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 29', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Biểu diễn và lưu trữ dữ liệu', 'Giải thích cách biểu diễn thông tin bằng bit, nhận biết đơn vị dung lượng và khả năng của thiết bị lưu trữ.'),
    ('494e4606-0000-5000-8000-000000000003', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 29–30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Mạng máy tính và Internet', 'Nêu lợi ích, thành phần cơ bản của mạng máy tính và những đặc điểm chính của Internet.'),
    ('494e4606-0000-5000-8000-000000000004', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Web, tìm kiếm và thư điện tử', 'Dùng trình duyệt và từ khóa để tìm thông tin phù hợp; thực hiện thao tác cơ bản với thư điện tử.'),
    ('494e4606-0000-5000-8000-000000000005', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 30', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'An toàn khi tham gia Internet', 'Nhận diện nguy cơ, thông điệp lừa đảo và thực hành bảo vệ thông tin, tài khoản cá nhân với sự hỗ trợ phù hợp.'),
    ('494e4606-0000-5000-8000-000000000006', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 31', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Soạn thảo văn bản cơ bản', 'Định dạng và trình bày văn bản, dùng tìm kiếm, thay thế và bảng để tạo tài liệu phục vụ học tập.'),
    ('494e4606-0000-5000-8000-000000000007', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 31', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Sơ đồ tư duy', 'Sắp xếp ý tưởng hợp lí và tạo sơ đồ tư duy đơn giản bằng phần mềm để học tập hoặc trao đổi thông tin.'),
    ('494e4606-0000-5000-8000-000000000008', 'TT32, môn INFORMATICS, mục V, lớp 6; PDF trang 31', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Thuật toán và biểu diễn thuật toán', 'Mô tả thuật toán đơn giản bằng các bước hoặc sơ đồ khối với cấu trúc tuần tự, rẽ nhánh và lặp.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('494e4607-0000-5000-8000-000000000001', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 32', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Thiết bị vào và thiết bị ra', 'Nhận biết chức năng của thiết bị vào, ra và sử dụng đúng cách các thiết bị thông dụng.'),
    ('494e4607-0000-5000-8000-000000000002', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 32', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Hệ điều hành, tệp và bảo vệ dữ liệu', 'Phân biệt hệ điều hành với ứng dụng, quản lí tệp và thư mục, nêu cách sao lưu và phòng tránh mất dữ liệu.'),
    ('494e4607-0000-5000-8000-000000000003', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 32', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Mạng xã hội và trao đổi thông tin', 'Nhận biết chức năng của mạng xã hội, kênh trao đổi thông tin và hậu quả của việc sử dụng thông tin sai mục đích.'),
    ('494e4607-0000-5000-8000-000000000004', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Ứng xử văn hóa trong môi trường số', 'Giao tiếp lịch sự, nhận diện thông tin xấu hoặc bắt nạt trực tuyến và tìm sự hỗ trợ của người lớn khi cần.'),
    ('494e4607-0000-5000-8000-000000000005', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Bảng tính điện tử cơ bản', 'Tạo bảng tính, dùng địa chỉ ô, công thức và một số hàm đơn giản để giải quyết công việc gần gũi.'),
    ('494e4607-0000-5000-8000-000000000006', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 33', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Trình chiếu cơ bản', 'Tạo bài trình chiếu có cấu trúc, hình ảnh và hiệu ứng phù hợp với nội dung báo cáo.'),
    ('494e4607-0000-5000-8000-000000000007', 'TT32, môn INFORMATICS, mục V, lớp 7; PDF trang 34', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Thuật toán sắp xếp và tìm kiếm', 'Mô phỏng bằng tay một vài thuật toán sắp xếp, tìm kiếm trên tập dữ liệu nhỏ và nêu ý nghĩa của việc chia bài toán.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('494e4608-0000-5000-8000-000000000001', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 34', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Lịch sử phát triển máy tính', 'Trình bày những nét chính của quá trình phát triển máy tính và ví dụ về tác động đối với xã hội.'),
    ('494e4608-0000-5000-8000-000000000002', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 34–35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Thông tin số và nguồn đáng tin cậy', 'Nhận biết đặc điểm của thông tin số, tìm kiếm và lựa chọn nguồn thông tin đáng tin cậy.'),
    ('494e4608-0000-5000-8000-000000000003', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Thông tin trong giải quyết vấn đề', 'Tìm thông tin theo nhiệm vụ và đánh giá ích lợi của thông tin thu được khi giải quyết vấn đề.'),
    ('494e4608-0000-5000-8000-000000000004', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Đạo đức và bản quyền sản phẩm số', 'Nhận diện hành vi thiếu văn hóa hoặc vi phạm bản quyền và tạo sản phẩm số phù hợp quy định.'),
    ('494e4608-0000-5000-8000-000000000005', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 35', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Xử lí và trực quan hóa dữ liệu bằng bảng tính', 'Dùng địa chỉ tương đối, tuyệt đối, công thức, sắp xếp, lọc và biểu đồ để xử lí dữ liệu thực tế.'),
    ('494e4608-0000-5000-8000-000000000006', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 36', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Lập trình trực quan', 'Tạo và sửa lỗi chương trình trực quan có cấu trúc tuần tự, rẽ nhánh, lặp, biến và biểu thức.'),
    ('494e4608-0000-5000-8000-000000000007', 'TT32, môn INFORMATICS, mục V, lớp 8; PDF trang 36', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Tin học và ngành nghề', 'Tìm hiểu các nghề thuộc lĩnh vực tin học hoặc ứng dụng tin học và nhận thức về bình đẳng giới trong nghề.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('494e4609-0000-5000-8000-000000000001', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Vai trò của máy tính trong đời sống', 'Nêu ứng dụng của máy tính trong các lĩnh vực và giải thích tác động của công nghệ thông tin đối với giáo dục, xã hội.'),
    ('494e4609-0000-5000-8000-000000000002', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Đánh giá chất lượng thông tin', 'Đánh giá tính mới, chính xác, đầy đủ và khả năng sử dụng của thông tin khi giải quyết vấn đề.'),
    ('494e4609-0000-5000-8000-000000000003', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 37', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Pháp lí và đạo đức khi dùng Internet', 'Nhận diện tác động tiêu cực và một số vấn đề pháp lí, đạo đức khi sở hữu, sử dụng hoặc trao đổi thông tin số.'),
    ('494e4609-0000-5000-8000-000000000004', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 38', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Phần mềm mô phỏng và khám phá tri thức', 'Khai thác phần mềm mô phỏng để tìm hiểu hiện tượng, thu nhận kiến thức và hỗ trợ giải quyết vấn đề.'),
    ('494e4609-0000-5000-8000-000000000005', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 38', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Trình bày thông tin để hợp tác', 'Dùng sơ đồ tư duy và bài trình chiếu có hình ảnh, biểu đồ hoặc video phù hợp để trao đổi thông tin.'),
    ('494e4609-0000-5000-8000-000000000006', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 38–39', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Giải bài toán bằng máy tính', 'Chia bài toán thành các bước, mô tả thuật toán và chỉ ra phần có thể giao cho máy tính thực hiện.'),
    ('494e4609-0000-5000-8000-000000000007', 'TT32, môn INFORMATICS, mục V, lớp 9; PDF trang 39', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', 'Định hướng nghề nghiệp tin học', 'Tìm hiểu công việc và sản phẩm của các nhóm nghề tin học, so sánh hướng ứng dụng với khoa học máy tính.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('4c495406-0000-5000-8000-000000000001', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 40–41', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Truyện truyền thuyết, cổ tích và đồng thoại', 'Nhận ra cốt truyện, nhân vật, lời kể và chủ đề trong truyện, rồi tóm tắt bằng lời của mình.'),
    ('4c495406-0000-5000-8000-000000000002', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 41', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Thơ lục bát và biểu đạt cảm xúc', 'Nhận biết tiếng, dòng, vần và nhịp của thơ lục bát, đồng thời giải thích tác dụng của hình ảnh và biện pháp tu từ.'),
    ('4c495406-0000-5000-8000-000000000003', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 41', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Hồi kí, du kí và nhân vật', 'Nhận biết cách ghi chép, người kể chuyện trong hồi kí hoặc du kí và so sánh đặc điểm nhân vật giữa các văn bản.'),
    ('4c495406-0000-5000-8000-000000000004', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 41–42', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc hiểu văn bản nghị luận', 'Xác định ý kiến, lí lẽ và bằng chứng, sau đó tóm tắt ý chính và liên hệ vấn đề với bản thân.'),
    ('4c495406-0000-5000-8000-000000000005', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 42–43', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc hiểu văn bản thông tin', 'Tìm thông tin chính, nhận biết cách trình bày theo thời gian hoặc nhân quả và vai trò của nhan đề, số liệu, hình ảnh.'),
    ('4c495406-0000-5000-8000-000000000006', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 40–42', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Từ ngữ, câu và biện pháp tu từ', 'Phân biệt các kiểu từ, nhận biết thành phần câu và giải thích tác dụng của ẩn dụ, hoán dụ khi đọc hoặc viết.'),
    ('4c495406-0000-5000-8000-000000000007', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 43', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết bài kể chuyện và tả cảnh', 'Lập dàn ý, viết rồi chỉnh sửa bài kể trải nghiệm hoặc truyện dân gian và bài tả cảnh sinh hoạt.'),
    ('4c495406-0000-5000-8000-000000000008', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 43–44', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết ý kiến, thuật lại sự kiện và biên bản', 'Viết ý kiến có lí lẽ, thuật lại sự kiện và ghi biên bản với thông tin cần thiết, đúng mục đích.'),
    ('4c495406-0000-5000-8000-000000000009', 'TT32, môn LITERATURE, mục V, lớp 6; PDF trang 44', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Kể chuyện, lắng nghe và thảo luận nhóm', 'Kể lại trải nghiệm hoặc truyện đã đọc, tóm tắt điều nghe được và trao đổi trong nhóm bằng câu hỏi phù hợp.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('4c495407-0000-5000-8000-000000000001', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 45', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Truyện ngụ ngôn và khoa học viễn tưởng', 'Nhận biết tình huống, nhân vật, người kể chuyện và thông điệp trong truyện ngụ ngôn hoặc khoa học viễn tưởng.'),
    ('4c495407-0000-5000-8000-000000000002', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 45–46', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Thơ bốn, năm chữ và tục ngữ', 'Phân tích vần, nhịp, hình ảnh thơ và nhận ra đặc điểm hình thức, ý nghĩa của tục ngữ.'),
    ('4c495407-0000-5000-8000-000000000003', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 45', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Tùy bút và tản văn', 'Nhận biết cái tôi, chất trữ tình và ngôn ngữ của tùy bút hoặc tản văn, rồi nêu cảm nhận có căn cứ.'),
    ('4c495407-0000-5000-8000-000000000004', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 46–47', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc văn bản nghị luận và thông tin', 'Xác định ý kiến, lí lẽ, bằng chứng và thông tin chính, đồng thời giải thích vai trò của cước chú, tài liệu tham khảo.'),
    ('4c495407-0000-5000-8000-000000000005', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 45–47', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Từ ngữ và liên kết văn bản', 'Vận dụng nghĩa từ theo ngữ cảnh, thuật ngữ, trạng ngữ và phép liên kết để diễn đạt rõ ràng, mạch lạc.'),
    ('4c495407-0000-5000-8000-000000000006', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 48', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết sự việc lịch sử và bài biểu cảm', 'Viết bài kể sự việc gắn với nhân vật hoặc sự kiện lịch sử và bài biểu cảm có chi tiết, cảm xúc phù hợp.'),
    ('4c495407-0000-5000-8000-000000000007', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 48', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết nghị luận và phân tích nhân vật', 'Trình bày quan điểm về một vấn đề đời sống bằng lí lẽ, bằng chứng và phân tích đặc điểm nhân vật trong tác phẩm.'),
    ('4c495407-0000-5000-8000-000000000008', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 48', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Thuyết minh quy tắc và viết tường trình', 'Giải thích một quy tắc hoặc luật lệ cho người đọc và lập văn bản tường trình rõ sự việc, đúng quy cách.'),
    ('4c495407-0000-5000-8000-000000000009', 'TT32, môn LITERATURE, mục V, lớp 7; PDF trang 49', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Trình bày, lắng nghe và thảo luận', 'Trình bày ý kiến có lí lẽ, tóm tắt ý người khác và trao đổi tôn trọng khi có quan điểm khác nhau.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('4c495408-0000-5000-8000-000000000001', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 49–50', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Truyện cười, truyện lịch sử và hài kịch', 'Phân tích cốt truyện, nhân vật, bối cảnh và yếu tố gây cười hoặc xung đột trong các kiểu văn bản.'),
    ('4c495408-0000-5000-8000-000000000002', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 50–52', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Thơ trào phúng và thơ Đường luật', 'Nhận biết thủ pháp trào phúng, bố cục, vần, nhịp và một số yếu tố thi luật của thơ đã học.'),
    ('4c495408-0000-5000-8000-000000000003', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 51', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc lập luận trong văn bản nghị luận', 'Phân tích quan hệ giữa luận đề, luận điểm, lí lẽ và bằng chứng, phân biệt ý kiến với thông tin có thể kiểm chứng.'),
    ('4c495408-0000-5000-8000-000000000004', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 52', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc văn bản thông tin và giới thiệu sách', 'Phân tích thông tin chính, cách sắp xếp dữ kiện và hiệu quả của hình ảnh, số liệu trong văn bản giải thích hoặc giới thiệu.'),
    ('4c495408-0000-5000-8000-000000000005', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 49–51', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Từ ngữ, kiểu câu và nghĩa hàm ẩn', 'Nhận biết sắc thái từ ngữ, từ tượng hình, kiểu câu, nghĩa hàm ẩn và vận dụng để diễn đạt đúng ngữ cảnh.'),
    ('4c495408-0000-5000-8000-000000000006', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 53', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết chuyến đi và cảm nhận thơ', 'Kể lại một chuyến đi hoặc hoạt động xã hội có yếu tố miêu tả, biểu cảm và viết cảm nghĩ về bài thơ đã đọc.'),
    ('4c495408-0000-5000-8000-000000000007', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 53', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết nghị luận xã hội và phân tích tác phẩm', 'Nêu quan điểm về vấn đề đời sống bằng bằng chứng thuyết phục và phân tích chủ đề, hình thức nghệ thuật của tác phẩm.'),
    ('4c495408-0000-5000-8000-000000000008', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 53', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết thuyết minh và kiến nghị', 'Giải thích hiện tượng tự nhiên hoặc giới thiệu sách một cách mạch lạc, rồi thực hành viết kiến nghị về vấn đề đời sống.'),
    ('4c495408-0000-5000-8000-000000000009', 'TT32, môn LITERATURE, mục V, lớp 8; PDF trang 53–54', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Thuyết trình, tóm tắt và thảo luận', 'Trình bày ý kiến trước nhóm, nghe và tóm tắt nội dung, trao đổi về vấn đề phù hợp lứa tuổi.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('4c495409-0000-5000-8000-000000000001', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 54–55', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Truyện truyền kì, trinh thám và truyện thơ Nôm', 'Phân tích nhân vật, cốt truyện, người kể chuyện và chi tiết đặc trưng của các kiểu truyện đã học.'),
    ('4c495409-0000-5000-8000-000000000002', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 55', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Thơ song thất lục bát và thơ tám chữ', 'Nhận biết vần, nhịp, kết cấu và hình ảnh của các thể thơ, rồi liên hệ hình thức với cảm hứng bài thơ.'),
    ('4c495409-0000-5000-8000-000000000003', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 55', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc kịch bản bi kịch', 'Nhận biết xung đột, hành động, nhân vật và lời thoại, giải thích vai trò của chúng trong kịch bản.'),
    ('4c495409-0000-5000-8000-000000000004', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 56', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc nghị luận và đánh giá sức thuyết phục', 'Phân tích luận điểm, lí lẽ, bằng chứng, nhận xét cách trình bày khách quan hay chủ quan và mức độ thuyết phục.'),
    ('4c495409-0000-5000-8000-000000000005', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 57', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Đọc văn bản thông tin, phỏng vấn và quảng cáo', 'Xác định thông tin chính và cách trình bày trong bài giới thiệu di tích, bài phỏng vấn hoặc quảng cáo.'),
    ('4c495409-0000-5000-8000-000000000006', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 54–56', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Điển cố, câu ghép và biện pháp tu từ', 'Giải thích một số điển cố, chọn cấu trúc câu phù hợp và nhận xét tác dụng của phép tu từ, cách dẫn lời.'),
    ('4c495409-0000-5000-8000-000000000007', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 58', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết truyện sáng tạo và cảm nghĩ thơ', 'Viết truyện kể có bối cảnh, nhân vật, chi tiết sáng tạo và ghi cảm nghĩ về một bài thơ tám chữ.'),
    ('4c495409-0000-5000-8000-000000000008', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 58', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết nghị luận và phân tích tác phẩm', 'Đề xuất giải pháp cho vấn đề cần giải quyết bằng lí lẽ thuyết phục và phân tích chủ đề, nghệ thuật của tác phẩm.'),
    ('4c495409-0000-5000-8000-000000000009', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 58', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Viết thuyết minh di tích và tờ rơi', 'Giới thiệu danh lam hoặc di tích bằng thông tin, hình ảnh phù hợp và viết tờ rơi có mục đích rõ ràng.'),
    ('4c495409-0000-5000-8000-000000000010', 'TT32, môn LITERATURE, mục V, lớp 9; PDF trang 59', 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/2_ctngu_van_18201918.pdf', 'Trình bày, phản biện và phỏng vấn', 'Trình bày ý kiến về vấn đề thời sự, nhận xét lí lẽ khi nghe và thực hiện phỏng vấn ngắn có chuẩn bị.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('6ba62d51-ae03-5301-b8c3-018687bef817', 'TT32, môn MATH, mục V, lớp 6; PDF trang 47', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Số tự nhiên, tập hợp và phép tính', 'Sử dụng tập hợp số tự nhiên, biểu diễn và so sánh số; thực hiện phép tính, lũy thừa và vận dụng vào tình huống thực tế.'),
    ('e534773f-83b1-502d-92fb-cb2abe3fd49d', 'TT32, môn MATH, mục V, lớp 6; PDF trang 47–48', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Tính chia hết, số nguyên tố và ước bội', 'Nhận biết quan hệ chia hết, số nguyên tố; tìm ước chung lớn nhất, bội chung nhỏ nhất và vận dụng để giải bài toán.'),
    ('043fb584-bb6b-5594-a2a4-d9d92d917b80', 'TT32, môn MATH, mục V, lớp 6; PDF trang 48–49', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Số nguyên và phép tính', 'Biểu diễn, so sánh số nguyên và thực hiện phép tính để mô hình hóa các tình huống có giá trị âm, dương.'),
    ('ac74beb6-fbb0-5f12-9983-5cef1f32e60e', 'TT32, môn MATH, mục V, lớp 6; PDF trang 49', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Phân số và phép tính', 'Nhận biết phân số bằng nhau, rút gọn và thực hiện phép tính phân số trong bài tập và tình huống đơn giản.'),
    ('b3275e9c-83b2-5fac-9ef7-8b8e8cc1b16d', 'TT32, môn MATH, mục V, lớp 6; PDF trang 49–50', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Số thập phân, tỉ số và phần trăm', 'Tính toán với số thập phân, làm tròn, xác định tỉ số và phần trăm để giải quyết tình huống thực tế.'),
    ('dffdcab9-f7f0-54dd-b460-6f7c56dab90f', 'TT32, môn MATH, mục V, lớp 6; PDF trang 50–51', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hình phẳng quen thuộc và tính đối xứng', 'Nhận dạng và mô tả một số hình phẳng, yếu tố cơ bản, chu vi, diện tích và trục hoặc tâm đối xứng.'),
    ('0c2d2af3-03c6-5d6e-8219-8653b09e50c0', 'TT32, môn MATH, mục V, lớp 6; PDF trang 52', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Điểm, đường thẳng, đoạn thẳng và góc', 'Mô tả quan hệ điểm–đường thẳng, tia, đoạn thẳng và góc; đo hoặc dựng hình bằng dụng cụ học tập.'),
    ('fd572c7e-bdf5-5734-b6fd-5506501b64e0', 'TT32, môn MATH, mục V, lớp 6; PDF trang 54–55', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Thực hành hình phẳng và đo lường', 'Vận dụng tính đối xứng, quan hệ thẳng hàng và đo đạc diện tích các hình đã học trong tình huống thực tế.'),
    ('1be5343e-8c98-5a4d-99a8-63567ced8970', 'TT32, môn MATH, mục V, lớp 6; PDF trang 52–54', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Dữ liệu và xác suất cơ bản', 'Thu thập, phân loại, biểu diễn và đọc dữ liệu bằng bảng hoặc biểu đồ; làm quen với khả năng xảy ra của sự kiện.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('be6c16f3-2122-50e9-95db-60f12d883cd4', 'TT32, môn MATH, mục V, lớp 7; PDF trang 55–56', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Số hữu tỉ và phép tính', 'Biểu diễn, so sánh số hữu tỉ và thực hiện các phép tính, lũy thừa để giải bài toán đơn giản.'),
    ('369c5899-78b5-59cd-b947-3a71c67f86cf', 'TT32, môn MATH, mục V, lớp 7; PDF trang 56–57', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Số thực và căn bậc hai số học', 'Nhận biết số vô tỉ, số thực, căn bậc hai số học; ước lượng, làm tròn và biểu diễn số trên trục số.'),
    ('83d741fb-5855-5794-aaf4-1f8c07f7462b', 'TT32, môn MATH, mục V, lớp 7; PDF trang 57', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Tỉ lệ thức và đại lượng tỉ lệ', 'Vận dụng tỉ lệ thức, dãy tỉ số bằng nhau và quan hệ tỉ lệ thuận hoặc nghịch vào bài toán.'),
    ('2628f066-5f84-543b-9e4e-7378a783d0d7', 'TT32, môn MATH, mục V, lớp 7; PDF trang 57–58', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Biểu thức đại số và đa thức một biến', 'Tính giá trị, thu gọn và thực hiện các phép toán cơ bản với đa thức một biến.'),
    ('ef612ff9-3397-5e83-a19a-45db159c707b', 'TT32, môn MATH, mục V, lớp 7; PDF trang 58–59', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Góc, đường thẳng song song và chứng minh', 'Nhận biết quan hệ góc, dấu hiệu hai đường thẳng song song và trình bày chứng minh hình học cơ bản.'),
    ('1e23e5e6-c310-5f03-a857-a8d8383db082', 'TT32, môn MATH, mục V, lớp 7; PDF trang 59–60', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Tam giác và các trường hợp bằng nhau', 'Vận dụng tổng góc tam giác, quan hệ cạnh–góc và các trường hợp bằng nhau để suy luận về tam giác.'),
    ('2fe8ae82-cfc7-5a64-b7cd-9224e1b1fba6', 'TT32, môn MATH, mục V, lớp 7; PDF trang 58', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hình khối và lăng trụ đứng', 'Mô tả hình hộp chữ nhật, hình lập phương và lăng trụ đứng; tính diện tích xung quanh, thể tích.'),
    ('ead36251-17e6-5d74-9b69-ba92d0fb3d41', 'TT32, môn MATH, mục V, lớp 7; PDF trang 60–62', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Thống kê và xác suất thực nghiệm', 'Thu thập và biểu diễn dữ liệu bằng bảng, biểu đồ phù hợp; mô tả khả năng xảy ra của biến cố đơn giản.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('c05311e9-7672-5df0-850b-d8979b34452d', 'TT32, môn MATH, mục V, lớp 8; PDF trang 63', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Đa thức nhiều biến và phép toán', 'Thu gọn đơn thức, đa thức và thực hiện các phép toán cơ bản với đa thức nhiều biến.'),
    ('c66a8742-ed48-5676-bceb-d9e6dde0e5fe', 'TT32, môn MATH, mục V, lớp 8; PDF trang 63–64', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hằng đẳng thức và phân tích đa thức', 'Nhận biết, vận dụng hằng đẳng thức để khai triển và phân tích đa thức thành nhân tử.'),
    ('9d7f9b8e-653e-5de8-b732-9b23fb9ba8f5', 'TT32, môn MATH, mục V, lớp 8; PDF trang 64', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Phân thức đại số', 'Xác định điều kiện, rút gọn và thực hiện các phép toán cơ bản với phân thức đại số.'),
    ('71c15ad4-0ba8-51ca-940a-cdce0005696b', 'TT32, môn MATH, mục V, lớp 8; PDF trang 64–65', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hàm số bậc nhất và đồ thị', 'Lập bảng giá trị, vẽ và đọc đồ thị hàm số bậc nhất; liên hệ hệ số góc với vị trí hai đường thẳng.'),
    ('7ae7fb63-f1cd-5a69-83b7-90f37a741d7b', 'TT32, môn MATH, mục V, lớp 8; PDF trang 65', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Phương trình bậc nhất một ẩn', 'Giải phương trình bậc nhất một ẩn và thiết lập phương trình để giải bài toán thực tiễn.'),
    ('acb9e467-3988-578b-bde2-81ea40e0c40e', 'TT32, môn MATH, mục V, lớp 8; PDF trang 65–66', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Định lí Pythagore và tứ giác', 'Vận dụng định lí Pythagore, tính chất và dấu hiệu nhận biết các tứ giác để giải bài tập.'),
    ('a8c2960c-da0f-5533-8a2d-4cb7b1b370cd', 'TT32, môn MATH, mục V, lớp 8; PDF trang 66–67', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Định lí Thales và tam giác đồng dạng', 'Vận dụng định lí Thales và tính chất tam giác đồng dạng để tính độ dài hoặc giải bài toán đo đạc.'),
    ('6af8701a-2a2f-5783-9823-b7a5058b6f68', 'TT32, môn MATH, mục V, lớp 8; PDF trang 65', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hình chóp và đo lường không gian', 'Mô tả hình chóp đều, tính diện tích xung quanh và thể tích trong tình huống phù hợp.'),
    ('ebe550c9-07da-5ae6-a1e5-b52b16487491', 'TT32, môn MATH, mục V, lớp 8; PDF trang 68–69', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Thống kê và xác suất', 'Thu thập, phân loại, biểu diễn và phân tích dữ liệu; mô tả xác suất bằng tỉ số ở ví dụ đơn giản.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('6778dbb7-87f4-5866-b457-5c40d7ca4d2e', 'TT32, môn MATH, mục V, lớp 9; PDF trang 70–71', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Căn bậc hai, căn bậc ba và căn thức', 'Tính toán và biến đổi một số biểu thức chứa căn bậc hai hoặc căn bậc ba trong trường hợp cơ bản.'),
    ('451838fa-61fb-5c5d-b565-722400fe6c7e', 'TT32, môn MATH, mục V, lớp 9; PDF trang 71', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hàm số bậc hai và đồ thị', 'Lập bảng giá trị, vẽ đồ thị hàm số y=ax² và nhận biết trục đối xứng, ứng dụng đơn giản.'),
    ('4fe3d8a0-6ab3-5a68-9236-bb3c1fa7346a', 'TT32, môn MATH, mục V, lớp 9; PDF trang 71–72', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hệ phương trình bậc nhất hai ẩn', 'Giải hệ phương trình bậc nhất hai ẩn và mô hình hóa bài toán thực tế bằng hệ phương trình.'),
    ('9ae02917-ccd8-55b0-a1a4-77e96d6efba1', 'TT32, môn MATH, mục V, lớp 9; PDF trang 72', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Phương trình bậc hai và định lí Viète', 'Giải phương trình bậc hai một ẩn và vận dụng định lí Viète vào bài toán phù hợp.'),
    ('041bcb74-1eba-59e5-95da-b7e9a9b3e64e', 'TT32, môn MATH, mục V, lớp 9; PDF trang 72–73', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Bất đẳng thức và bất phương trình bậc nhất', 'Nhận biết quan hệ thứ tự trên số thực và giải bất phương trình bậc nhất một ẩn.'),
    ('f0783d51-d58e-5e25-a72f-1c87ecd3eb82', 'TT32, môn MATH, mục V, lớp 9; PDF trang 74', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Tỉ số lượng giác trong tam giác vuông', 'Tính tỉ số lượng giác của góc nhọn và vận dụng hệ thức cạnh–góc để giải bài toán đo đạc.'),
    ('4f82db8f-71dd-57c8-a133-0f0888500dab', 'TT32, môn MATH, mục V, lớp 9; PDF trang 74–75', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Đường tròn và các yếu tố liên quan', 'Vận dụng quan hệ góc, tiếp tuyến, tứ giác nội tiếp và độ dài cung hoặc diện tích hình quạt.'),
    ('39db77fd-5957-5f07-8635-e88045f7dc42', 'TT32, môn MATH, mục V, lớp 9; PDF trang 73', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Hình trụ, hình nón và hình cầu', 'Mô tả hình trụ, hình nón, hình cầu; tính diện tích và thể tích trong bài toán thực tế.'),
    ('c1cd4fbd-de57-5741-98ce-7c42cd2861a7', 'TT32, môn MATH, mục V, lớp 9; PDF trang 76–77', 'https://fileth.hcm.shieldix.app/Data/hcmedu/ththuankieu/2022_12/3ctgdpt-2018-mon-toan_2012202293631.pdf', 'Thống kê và xác suất', 'Phân tích dữ liệu thống kê và tính xác suất trong mô hình hữu hạn đơn giản.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('5379e875-251c-545f-8026-e04f2c4612a8', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 6; PDF trang 13–14', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Dinh dưỡng và an toàn tập luyện', 'Nhận biết yếu tố dinh dưỡng ảnh hưởng đến tập luyện, phát triển thể chất; thực hiện vận động theo hướng dẫn.'),
    ('c8ed2740-27d3-58e6-9bfc-6fa14828524b', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 6; PDF trang 13–14', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li ngắn và trung bình', 'Mô tả động tác cơ bản, tập theo hướng dẫn và theo dõi sự tiến bộ an toàn.'),
    ('fecae8e6-1a1c-538d-badc-810d6cceea89', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 6; PDF trang 14', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Ném bóng và phối hợp vận động', 'Nhận biết kĩ thuật ném bóng, phối hợp tay chân và quy tắc an toàn.'),
    ('16f6b352-589b-5ebd-aa4a-bbcbae0b6abd', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 6; PDF trang 14', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Bài thể dục liên hoàn', 'Ghi nhớ thứ tự động tác và luyện tập đúng nhịp theo điều kiện thể lực.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('6aec3429-3227-5e30-9b48-886b9d84267e', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 7; PDF trang 15–16', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Môi trường tự nhiên và tập luyện', 'Lựa chọn và sử dụng yếu tố môi trường tự nhiên có lợi cho sức khỏe trong tập luyện theo hướng dẫn.'),
    ('e06bb0dd-d200-5dad-b0b0-fa7d69734ddd', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 7; PDF trang 15', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li ngắn và phát triển sức nhanh', 'Nhận biết kĩ thuật chạy, thực hành an toàn và đánh giá tiến bộ cá nhân.'),
    ('e1cfe277-925f-5621-a462-ebf01f25ba9f', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 7; PDF trang 15', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li trung bình và sức bền', 'Lựa chọn nhịp vận động phù hợp và giải thích cách phòng quá sức.'),
    ('4004b5d7-d41d-5cce-a9a7-b57c9b731e3c', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 7; PDF trang 15–16', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Nhảy xa kiểu ngồi và bài thể dục liên hoàn', 'Thực hiện các giai đoạn nhảy xa kiểu ngồi và bài thể dục liên hoàn theo hướng dẫn.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('c2974776-1ad0-5357-b571-cc3a385d8a90', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 8; PDF trang 16–17', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Dinh dưỡng phù hợp khi tập luyện', 'Lựa chọn chế độ dinh dưỡng phù hợp bản thân khi tập luyện; điều chỉnh vận động theo hướng dẫn.'),
    ('e595358b-1a21-5716-9152-ddfedad2fb54', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 8; PDF trang 16–17', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li ngắn và sức nhanh', 'Phân tích các giai đoạn chạy và điều chỉnh kĩ thuật theo phản hồi.'),
    ('de99c34b-618d-5a27-96fa-f27b58170f1a', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 8; PDF trang 16–17', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li trung bình và sức bền', 'Lập nhịp chạy, theo dõi khả năng gắng sức và hồi phục.'),
    ('23c30916-c27c-5b6e-9a3e-d25546313a7c', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 8; PDF trang 16–17', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Nhảy cao kiểu bước qua và thể dục nhịp điệu', 'Thực hiện động tác nhảy cao kiểu bước qua và bài thể dục nhịp điệu theo hướng dẫn.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('578b3d82-9168-5bd1-857f-34de3a0dd751', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 9; PDF trang 18', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Yếu tố tự nhiên, dinh dưỡng và rèn luyện', 'Sử dụng yếu tố tự nhiên và dinh dưỡng để rèn luyện sức khỏe, phát triển thể lực theo hướng dẫn.'),
    ('62e875a7-a314-5a5c-ba23-4c04fe39e1c7', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 9; PDF trang 18', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li ngắn và sức nhanh', 'Ôn, điều chỉnh kĩ thuật chạy và so sánh tiến bộ theo mục tiêu cá nhân.'),
    ('bd1a2259-c1a6-5d46-a4b2-787961af5f74', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 9; PDF trang 18', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Chạy cự li trung bình và sức bền', 'Vận dụng chiến lược phân phối sức, hồi phục và tập luyện an toàn.'),
    ('c8f51b38-29a9-553e-8ce7-ce6225f38552', 'TT32, môn PHYSICAL_EDUCATION, mục V, lớp 9; PDF trang 18', 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', 'Nhảy cao kiểu nằm nghiêng và thể dục nhịp điệu', 'Thực hiện các giai đoạn nhảy cao kiểu nằm nghiêng và bài thể dục nhịp điệu theo hướng dẫn.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('53434906-0000-5000-8000-000000000001', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 22–23', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Tìm hiểu khoa học tự nhiên và an toàn thực hành', 'Phân biệt các lĩnh vực khoa học tự nhiên, sử dụng một số dụng cụ quan sát và tuân thủ quy tắc an toàn khi thực hành.'),
    ('53434906-0000-5000-8000-000000000002', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 23', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Các thể của chất và sự chuyển thể', 'Mô tả đặc điểm chất rắn, lỏng, khí và giải thích các hiện tượng nóng chảy, đông đặc, bay hơi, ngưng tụ, sôi.'),
    ('53434906-0000-5000-8000-000000000003', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 23–24', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Oxygen và không khí', 'Nêu vai trò của oxygen, thành phần cơ bản của không khí và một số biện pháp giữ không khí sạch.'),
    ('53434906-0000-5000-8000-000000000004', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 24', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Vật liệu, nhiên liệu và thực phẩm', 'So sánh tính chất của vật liệu, nhiên liệu, nguyên liệu và thực phẩm thông dụng để đề xuất cách sử dụng an toàn, tiết kiệm.'),
    ('53434906-0000-5000-8000-000000000005', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 25', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Hỗn hợp, dung dịch và tách chất', 'Phân biệt chất tinh khiết, hỗn hợp, dung dịch và chọn cách lọc, cô cạn hoặc chiết để tách chất phù hợp.'),
    ('53434906-0000-5000-8000-000000000006', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 25–26', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Tế bào và tổ chức cơ thể sống', 'Mô tả thành phần cơ bản của tế bào và mối quan hệ từ tế bào đến mô, cơ quan, hệ cơ quan, cơ thể.'),
    ('53434906-0000-5000-8000-000000000007', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 26–30', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Đa dạng sinh vật và phân loại', 'Nhận biết các nhóm sinh vật, sử dụng khóa lưỡng phân đơn giản và giải thích ý nghĩa bảo vệ đa dạng sinh học.'),
    ('53434906-0000-5000-8000-000000000008', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 30', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Đo chiều dài, khối lượng, thời gian và nhiệt độ', 'Chọn dụng cụ, đơn vị và thao tác đo phù hợp; ước lượng và ghi kết quả đo trong tình huống đơn giản.'),
    ('53434906-0000-5000-8000-000000000009', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 31', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Lực, ma sát và trọng lượng', 'Biểu diễn lực, nhận biết lực tiếp xúc và không tiếp xúc, giải thích tác dụng của ma sát và phân biệt khối lượng với trọng lượng.'),
    ('53434906-0000-5000-8000-000000000010', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 31–33', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Các dạng và sự chuyển hóa năng lượng', 'Nhận biết dạng năng lượng, sự truyền và chuyển hóa năng lượng; đề xuất cách tiết kiệm và sử dụng nguồn tái tạo.'),
    ('53434906-0000-5000-8000-000000000011', 'TT32, môn SCIENCE, mục V, lớp 6; PDF trang 33', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Trái Đất, Mặt Trăng và hệ Mặt Trời', 'Dùng mô hình để mô tả chuyển động nhìn thấy của Mặt Trời, các pha Mặt Trăng và cấu trúc sơ lược hệ Mặt Trời.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('53434907-0000-5000-8000-000000000001', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 33–34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Phương pháp tìm hiểu tự nhiên', 'Quan sát, phân loại, đo, dự báo và trình bày kết quả tìm hiểu bằng báo cáo hoặc thuyết trình ngắn.'),
    ('53434907-0000-5000-8000-000000000002', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 34', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Nguyên tử, nguyên tố và bảng tuần hoàn', 'Mô tả mô hình nguyên tử, kí hiệu nguyên tố và đọc thông tin cơ bản từ ô, nhóm, chu kì của bảng tuần hoàn.'),
    ('53434907-0000-5000-8000-000000000003', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 34–35', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Phân tử, liên kết và công thức hóa học', 'Phân biệt đơn chất, hợp chất, mô tả liên kết đơn giản và lập công thức hóa học dựa trên hóa trị.'),
    ('53434907-0000-5000-8000-000000000004', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 35', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Tốc độ và đồ thị chuyển động', 'Tính tốc độ từ quãng đường, thời gian; đọc hoặc vẽ đồ thị quãng đường–thời gian trong tình huống đơn giản.'),
    ('53434907-0000-5000-8000-000000000005', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 35–36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Âm thanh và sóng âm', 'Mô tả sự truyền âm, liên hệ độ to với biên độ, độ cao với tần số và đề xuất cách hạn chế tiếng ồn.'),
    ('53434907-0000-5000-8000-000000000006', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 36', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Ánh sáng và gương phẳng', 'Biểu diễn tia sáng, vùng tối, phản xạ ánh sáng và dựng ảnh đơn giản của vật qua gương phẳng.'),
    ('53434907-0000-5000-8000-000000000007', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 36–37', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Nam châm và từ trường', 'Nhận biết cực nam châm, từ trường Trái Đất và mô tả ứng dụng đơn giản của nam châm điện.'),
    ('53434907-0000-5000-8000-000000000008', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 37–40', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Quang hợp, hô hấp và trao đổi chất', 'Giải thích vai trò của quang hợp, hô hấp tế bào và mô tả sự trao đổi nước, chất dinh dưỡng ở sinh vật.'),
    ('53434907-0000-5000-8000-000000000009', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 40–41', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Cảm ứng, sinh trưởng và phát triển', 'Nhận biết phản ứng của sinh vật trước kích thích, các giai đoạn sinh trưởng và yếu tố môi trường ảnh hưởng.'),
    ('53434907-0000-5000-8000-000000000010', 'TT32, môn SCIENCE, mục V, lớp 7; PDF trang 41–42', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Sinh sản và cơ thể sinh vật thống nhất', 'Phân biệt sinh sản vô tính, hữu tính và giải thích mối liên hệ giữa các hoạt động sống trong cơ thể.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('53434908-0000-5000-8000-000000000001', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 43', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'An toàn hóa chất và thiết bị điện', 'Nhận biết một số dụng cụ, hóa chất, thiết bị điện và thực hiện quy tắc sử dụng an toàn khi học Khoa học tự nhiên.'),
    ('53434908-0000-5000-8000-000000000002', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 43–44', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Phản ứng và phương trình hóa học', 'Phân biệt biến đổi vật lí, hóa học; mô tả phản ứng, vận dụng bảo toàn khối lượng và lập phương trình hóa học đơn giản.'),
    ('53434908-0000-5000-8000-000000000003', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 44–45', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Mol, tính theo phương trình và dung dịch', 'Chuyển đổi mol, khối lượng, thể tích khí; tính lượng chất theo phương trình và nồng độ dung dịch trong bài tập phù hợp.'),
    ('53434908-0000-5000-8000-000000000004', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 45–46', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Tốc độ phản ứng, acid, base và muối', 'Nhận biết yếu tố ảnh hưởng tốc độ phản ứng, phân biệt acid, base, oxide, muối và dùng pH trong ví dụ gần gũi.'),
    ('53434908-0000-5000-8000-000000000005', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 47', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Khối lượng riêng, áp suất và lực đẩy', 'Tính khối lượng riêng, áp suất; giải thích hiện tượng nổi chìm và ứng dụng thay đổi áp suất trong đời sống.'),
    ('53434908-0000-5000-8000-000000000006', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 47–48', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Đòn bẩy và tác dụng làm quay của lực', 'Mô tả moment lực và vận dụng nguyên lí đòn bẩy để giải thích dụng cụ hoặc hoạt động thường gặp.'),
    ('53434908-0000-5000-8000-000000000007', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 48–49', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Dòng điện và mạch điện đơn giản', 'Nhận biết nguồn điện, vật dẫn điện, tác dụng của dòng điện; vẽ, lắp mạch đơn giản và đo cường độ, hiệu điện thế.'),
    ('53434908-0000-5000-8000-000000000008', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 49', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Nhiệt năng và sự truyền nhiệt', 'Mô tả dẫn nhiệt, đối lưu, bức xạ và sự nở vì nhiệt để giải thích hiện tượng gần gũi.'),
    ('53434908-0000-5000-8000-000000000009', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 50–52', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Hệ vận động, dinh dưỡng và tiêu hóa', 'Liên hệ cấu tạo với chức năng của hệ vận động và tiêu hóa; đề xuất thói quen vận động, ăn uống phù hợp.'),
    ('53434908-0000-5000-8000-000000000010', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 52–54', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Hô hấp, tuần hoàn và bài tiết ở người', 'Mô tả vai trò của các hệ hô hấp, tuần hoàn, bài tiết và một số cách bảo vệ sức khỏe.'),
    ('53434908-0000-5000-8000-000000000011', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 54–57', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Điều hòa cơ thể và sức khỏe sinh sản', 'Nhận biết vai trò của giác quan, thần kinh, nội tiết, da và các biện pháp bảo vệ sức khỏe sinh sản vị thành niên.'),
    ('53434908-0000-5000-8000-000000000012', 'TT32, môn SCIENCE, mục V, lớp 8; PDF trang 57–59', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Hệ sinh thái và bảo vệ môi trường', 'Phân biệt quần thể, quần xã, hệ sinh thái; mô tả chuỗi thức ăn và biện pháp hạn chế ô nhiễm, duy trì cân bằng tự nhiên.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('53434909-0000-5000-8000-000000000001', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 59–60', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Cơ năng, công và công suất', 'Tính động năng, thế năng, công và công suất trong trường hợp đơn giản; giải thích sự chuyển hóa cơ năng.'),
    ('53434909-0000-5000-8000-000000000002', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 60–61', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Khúc xạ, lăng kính và thấu kính', 'Mô tả khúc xạ, tán sắc, phản xạ toàn phần và dựng ảnh đơn giản qua thấu kính.'),
    ('53434909-0000-5000-8000-000000000003', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 61–62', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Điện trở, định luật Ohm và mạch điện', 'Vận dụng định luật Ohm, tính điện trở tương đương và phân tích mạch nối tiếp, song song đơn giản.'),
    ('53434909-0000-5000-8000-000000000004', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 62–63', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Cảm ứng điện từ và nguồn năng lượng', 'Mô tả hiện tượng cảm ứng điện từ, nguyên tắc tạo dòng xoay chiều và so sánh nguồn năng lượng hóa thạch, tái tạo.'),
    ('53434909-0000-5000-8000-000000000005', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 63–64', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Kim loại, hợp kim và khai thác tài nguyên', 'So sánh tính chất kim loại, ý nghĩa dãy hoạt động hóa học và cách sử dụng tài nguyên, hợp kim bền vững.'),
    ('53434909-0000-5000-8000-000000000006', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 66–67', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Hydrocarbon và nhiên liệu', 'Nhận biết hợp chất hữu cơ, alkane, alkene và liên hệ phản ứng, ứng dụng với việc dùng nhiên liệu an toàn.'),
    ('53434909-0000-5000-8000-000000000007', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 67–68', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Ethylic alcohol và acetic acid', 'Mô tả cấu tạo, tính chất, ứng dụng cơ bản của ethanol và acetic acid qua phương trình hoặc hiện tượng phù hợp.'),
    ('53434909-0000-5000-8000-000000000008', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 69–71', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Lipid, carbohydrate, protein và polymer', 'Nhận biết vai trò, tính chất cơ bản của các nhóm chất sinh học và vật liệu polymer trong đời sống.'),
    ('53434909-0000-5000-8000-000000000009', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 71', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Các quy luật di truyền Mendel', 'Dùng sơ đồ lai đơn giản để giải thích phân li, phân li độc lập và phân biệt kiểu gene với kiểu hình.'),
    ('53434909-0000-5000-8000-000000000010', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 72–73', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'DNA, RNA và từ gene đến tính trạng', 'Mô tả cấu trúc, chức năng của DNA, RNA và mối liên hệ gene–protein–tính trạng.'),
    ('53434909-0000-5000-8000-000000000011', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 73–74', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Nhiễm sắc thể và phân bào', 'Phân biệt nguyên phân, giảm phân, nhiễm sắc thể thường và giới tính; nêu vai trò trong di truyền.'),
    ('53434909-0000-5000-8000-000000000012', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 74–75', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Di truyền ở người và công nghệ di truyền', 'Nhận biết bệnh, tật di truyền và một số ứng dụng công nghệ di truyền cùng vấn đề đạo đức liên quan.'),
    ('53434909-0000-5000-8000-000000000013', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 75–76', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'Chọn lọc và tiến hóa', 'Phân biệt chọn lọc nhân tạo, tự nhiên và trình bày khái quát quá trình phát triển của sinh giới.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('b9f4c0d9-b875-5faf-a2e1-10beeb0e541b', 'TT32, môn TECHNOLOGY, mục V, lớp 6; PDF trang 17', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Nhà ở và sử dụng năng lượng', 'Nhận biết nhà ở, vật liệu, nhà thông minh và chọn cách dùng năng lượng tiết kiệm.'),
    ('ba442e71-5704-5fe1-b713-b92d87459d7f', 'TT32, môn TECHNOLOGY, mục V, lớp 6; PDF trang 17', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Dinh dưỡng và bảo quản thực phẩm', 'Phân loại thực phẩm, lựa chọn cách bảo quản và xây dựng bữa ăn phù hợp.'),
    ('beba51cc-29a2-5d59-8e09-ef5af60d9632', 'TT32, môn TECHNOLOGY, mục V, lớp 6; PDF trang 17', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Chế biến thực phẩm an toàn', 'Trình bày quy trình và thực hiện món ăn đơn giản không dùng nhiệt, bảo đảm vệ sinh.'),
    ('37b6049e-5884-5a0c-9e20-8042c25ddcb0', 'TT32, môn TECHNOLOGY, mục V, lớp 6; PDF trang 17', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Trang phục và thời trang', 'Chọn, sử dụng và bảo quản trang phục phù hợp nhu cầu, điều kiện gia đình.'),
    ('c9cb2193-def8-577f-ab83-688fb842fb70', 'TT32, môn TECHNOLOGY, mục V, lớp 6; PDF trang 18', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Đồ dùng điện trong gia đình', 'Mô tả công dụng, nguyên lí cơ bản và cách dùng đồ điện an toàn, tiết kiệm.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('9555bbe3-10e8-572b-8c0e-5f4cc4ef1297', 'TT32, môn TECHNOLOGY, mục V, lớp 7; PDF trang 18', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Trồng trọt và nghề trồng trọt', 'Nêu vai trò, phương thức trồng trọt và đặc điểm một số nghề liên quan.'),
    ('193c898d-f156-51c5-a5c7-53a3b9ff8dc8', 'TT32, môn TECHNOLOGY, mục V, lớp 7; PDF trang 18–19', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Quy trình trồng, chăm sóc cây', 'Lập kế hoạch, ước tính chi phí và thực hiện bước trồng, chăm sóc cây phù hợp.'),
    ('78c75ad9-dd4a-5125-94a6-c36ee9fbf02d', 'TT32, môn TECHNOLOGY, mục V, lớp 7; PDF trang 19', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Trồng và bảo vệ rừng', 'Phân biệt loại rừng, trình bày quy trình trồng, chăm sóc và bảo vệ rừng.'),
    ('d8e18744-69a8-5320-9d86-08e1c0b7e3eb', 'TT32, môn TECHNOLOGY, mục V, lớp 7; PDF trang 19', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Chăn nuôi và chăm sóc vật nuôi', 'Nêu vai trò, phương thức nuôi, chăm sóc, phòng bệnh và lập chi phí cơ bản.'),
    ('05e23117-5048-5177-9165-47d582d30dfd', 'TT32, môn TECHNOLOGY, mục V, lớp 7; PDF trang 19–20', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Nuôi thủy sản và bảo vệ nguồn lợi', 'Mô tả quy trình nuôi thủy sản, quan sát môi trường nước và bảo vệ nguồn lợi.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('6cbb162e-b900-5c0a-9e76-137c2f0bedfa', 'TT32, môn TECHNOLOGY, mục V, lớp 8; PDF trang 20', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Bản vẽ kĩ thuật', 'Vẽ, đọc hình chiếu và bản vẽ chi tiết, bản vẽ nhà đơn giản theo quy ước.'),
    ('b09d0cb8-2e54-5235-a5f0-d00b1c391a47', 'TT32, môn TECHNOLOGY, mục V, lớp 8; PDF trang 20–21', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Vật liệu và cơ cấu cơ khí', 'Nhận biết vật liệu, giải thích cơ cấu truyền, biến đổi chuyển động và thực hành gia công an toàn.'),
    ('4937e341-da55-5058-8a4a-91bd457668ed', 'TT32, môn TECHNOLOGY, mục V, lớp 8; PDF trang 21', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'An toàn điện', 'Xác định nguy cơ tai nạn điện và trình bày cách phòng tránh, sơ cứu cơ bản.'),
    ('7abf6006-4cc2-5cc8-a189-da8da2a5a292', 'TT32, môn TECHNOLOGY, mục V, lớp 8; PDF trang 21', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Mạch điện và điều khiển', 'Nhận biết thành phần mạch điện, vẽ sơ đồ khối và lắp mạch đơn giản theo hướng dẫn an toàn.'),
    ('7b952848-ae9c-5637-834b-636038533b26', 'TT32, môn TECHNOLOGY, mục V, lớp 8; PDF trang 21', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Thiết kế kĩ thuật', 'Mô tả quy trình thiết kế và phác thảo một sản phẩm đơn giản theo nhu cầu.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

WITH reviewed(id, reference, url, title, objective) AS (VALUES
    ('3205bf80-e260-544c-ae6b-f693e7ac4d1b', 'TT32, môn TECHNOLOGY, mục V, lớp 9; PDF trang 22', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Nghề nghiệp kĩ thuật, công nghệ', 'Trình bày vai trò, đặc điểm và yêu cầu chung của một số nghề kĩ thuật, công nghệ.'),
    ('4ab617a5-ae50-554f-9c37-7b6c8a3c789e', 'TT32, môn TECHNOLOGY, mục V, lớp 9; PDF trang 22', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Các hướng học tập sau THCS', 'Tìm hiểu hệ thống giáo dục và các hướng học tập, nghề nghiệp sau THCS.'),
    ('3d3f5936-f415-5521-b457-4967878e9931', 'TT32, môn TECHNOLOGY, mục V, lớp 9; PDF trang 22', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Thị trường lao động kĩ thuật, công nghệ', 'Tìm nguồn tin hiện hành về việc làm, yêu cầu năng lực và cơ hội nghề nghiệp.'),
    ('86901ec7-d425-5fe7-ac01-c6502a6cc09b', 'TT32, môn TECHNOLOGY, mục V, lớp 9; PDF trang 22', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'Lựa chọn nghề phù hợp', 'Đối chiếu sở thích, năng lực, hoàn cảnh với yêu cầu nghề và phác thảo kế hoạch lựa chọn.')
)
UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '2026-10-04'
WHERE id IN (SELECT id FROM reviewed);

UPDATE curriculum_topics SET curriculum_version = 'GDPT 2018 - TT 32/2018/TT-BGDĐT; sửa đổi TT 17/2025/TT-BGDĐT'
WHERE subject_id IN (SELECT id FROM subjects WHERE code = 'HISTORY_GEOGRAPHY');
UPDATE curriculum_variants SET source_url = 'https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf', source_reference =
  'TT32, Tin học, lớp ' || (SELECT grade FROM subjects s WHERE s.id = curriculum_variants.subject_id) ||
  ', chủ đề E; PDF trang ' || CASE WHEN subject_id IN (SELECT id FROM subjects WHERE grade=8) THEN '35–36' ELSE '38' END
WHERE subject_id IN (SELECT id FROM subjects WHERE code='INFORMATICS');
UPDATE curriculum_topics SET source_url = (SELECT source_url FROM curriculum_variants v WHERE v.id=curriculum_variant_id),
  source_reference = (SELECT source_reference FROM curriculum_variants v WHERE v.id=curriculum_variant_id)
WHERE curriculum_variant_id IN (SELECT v.id FROM curriculum_variants v JOIN subjects s ON s.id=v.subject_id WHERE s.code='INFORMATICS');

INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status, source_reference, source_reviewed_on)
SELECT 'f387b43e-8521-597e-bc7c-53b6954edc3c', 9, id, 'Phi kim và sự khác biệt với kim loại', 'Nêu tính chất, ứng dụng cơ bản của phi kim và so sánh với kim loại qua ví dụ phù hợp.', 120, 14,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'verified', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 64', '2026-10-04'
FROM subjects WHERE code = 'SCIENCE' AND grade = 9
  AND NOT EXISTS (SELECT 1 FROM curriculum_topics WHERE id = 'f387b43e-8521-597e-bc7c-53b6954edc3c');
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status, source_reference, source_reviewed_on)
SELECT 'b7e272c6-80a9-5526-a9fb-c6ef53a82090', 9, id, 'Vỏ Trái Đất, tài nguyên và chu trình carbon', 'Mô tả tài nguyên vỏ Trái Đất, đá vôi, công nghiệp silicate, chu trình carbon và ý nghĩa tiết kiệm tài nguyên.', 180, 15,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf', 'verified', 'TT32, môn SCIENCE, mục V, lớp 9; PDF trang 65', '2026-10-04'
FROM subjects WHERE code = 'SCIENCE' AND grade = 9
  AND NOT EXISTS (SELECT 1 FROM curriculum_topics WHERE id = 'b7e272c6-80a9-5526-a9fb-c6ef53a82090');
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status, source_reference, source_reviewed_on)
SELECT '0f93bf26-30f7-5aa4-8fff-c4fc2880f7bc', 7, id, 'Tiếng Anh: các nguồn năng lượng', 'Nghe, đọc và trao đổi thông tin đơn giản về nguồn năng lượng và cách sử dụng phù hợp.', 120, 7,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'verified', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 7; PDF trang 34–36', '2026-10-04'
FROM subjects WHERE code = 'FOREIGN_LANGUAGE_1' AND grade = 7
  AND NOT EXISTS (SELECT 1 FROM curriculum_topics WHERE id = '0f93bf26-30f7-5aa4-8fff-c4fc2880f7bc');
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status, source_reference, source_reviewed_on)
SELECT '2d2deea0-1756-5422-96fb-b4558e3af6f1', 8, id, 'Tiếng Anh: khoa học, công nghệ và hành tinh', 'Trao đổi ý kiến, đọc và viết thông tin ngắn về khoa học, công nghệ và sự sống trên hành tinh khác.', 150, 7,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', 'https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf', 'verified', 'TT32, môn FOREIGN_LANGUAGE_1, mục V, lớp 8; PDF trang 36–38', '2026-10-04'
FROM subjects WHERE code = 'FOREIGN_LANGUAGE_1' AND grade = 8
  AND NOT EXISTS (SELECT 1 FROM curriculum_topics WHERE id = '2d2deea0-1756-5422-96fb-b4558e3af6f1');
