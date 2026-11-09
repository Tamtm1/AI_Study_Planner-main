-- Starter Natural Science topics for grades 6–9, paraphrased from the subject program issued with TT 32/2018/TT-BGDĐT.
-- Source: https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf
-- These broad goals group chemistry, physics, biology and Earth science; they are not textbook lessons.
-- estimated_minutes and order_index are planner estimates/grouping, not official periods or teaching order.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes) AS (
  VALUES
    ('53434906-0000-5000-8000-000000000001', 6, 1, 'Tìm hiểu khoa học tự nhiên và an toàn thực hành', 'Phân biệt các lĩnh vực khoa học tự nhiên, sử dụng một số dụng cụ quan sát và tuân thủ quy tắc an toàn khi thực hành.', 150),
    ('53434906-0000-5000-8000-000000000002', 6, 2, 'Các thể của chất và sự chuyển thể', 'Mô tả đặc điểm chất rắn, lỏng, khí và giải thích các hiện tượng nóng chảy, đông đặc, bay hơi, ngưng tụ, sôi.', 150),
    ('53434906-0000-5000-8000-000000000003', 6, 3, 'Oxygen và không khí', 'Nêu vai trò của oxygen, thành phần cơ bản của không khí và một số biện pháp giữ không khí sạch.', 120),
    ('53434906-0000-5000-8000-000000000004', 6, 4, 'Vật liệu, nhiên liệu và thực phẩm', 'So sánh tính chất của vật liệu, nhiên liệu, nguyên liệu và thực phẩm thông dụng để đề xuất cách sử dụng an toàn, tiết kiệm.', 150),
    ('53434906-0000-5000-8000-000000000005', 6, 5, 'Hỗn hợp, dung dịch và tách chất', 'Phân biệt chất tinh khiết, hỗn hợp, dung dịch và chọn cách lọc, cô cạn hoặc chiết để tách chất phù hợp.', 180),
    ('53434906-0000-5000-8000-000000000006', 6, 6, 'Tế bào và tổ chức cơ thể sống', 'Mô tả thành phần cơ bản của tế bào và mối quan hệ từ tế bào đến mô, cơ quan, hệ cơ quan, cơ thể.', 180),
    ('53434906-0000-5000-8000-000000000007', 6, 7, 'Đa dạng sinh vật và phân loại', 'Nhận biết các nhóm sinh vật, sử dụng khóa lưỡng phân đơn giản và giải thích ý nghĩa bảo vệ đa dạng sinh học.', 180),
    ('53434906-0000-5000-8000-000000000008', 6, 8, 'Đo chiều dài, khối lượng, thời gian và nhiệt độ', 'Chọn dụng cụ, đơn vị và thao tác đo phù hợp; ước lượng và ghi kết quả đo trong tình huống đơn giản.', 150),
    ('53434906-0000-5000-8000-000000000009', 6, 9, 'Lực, ma sát và trọng lượng', 'Biểu diễn lực, nhận biết lực tiếp xúc và không tiếp xúc, giải thích tác dụng của ma sát và phân biệt khối lượng với trọng lượng.', 180),
    ('53434906-0000-5000-8000-000000000010', 6, 10, 'Các dạng và sự chuyển hóa năng lượng', 'Nhận biết dạng năng lượng, sự truyền và chuyển hóa năng lượng; đề xuất cách tiết kiệm và sử dụng nguồn tái tạo.', 150),
    ('53434906-0000-5000-8000-000000000011', 6, 11, 'Trái Đất, Mặt Trăng và hệ Mặt Trời', 'Dùng mô hình để mô tả chuyển động nhìn thấy của Mặt Trời, các pha Mặt Trăng và cấu trúc sơ lược hệ Mặt Trời.', 150),

    ('53434907-0000-5000-8000-000000000001', 7, 1, 'Phương pháp tìm hiểu tự nhiên', 'Quan sát, phân loại, đo, dự báo và trình bày kết quả tìm hiểu bằng báo cáo hoặc thuyết trình ngắn.', 120),
    ('53434907-0000-5000-8000-000000000002', 7, 2, 'Nguyên tử, nguyên tố và bảng tuần hoàn', 'Mô tả mô hình nguyên tử, kí hiệu nguyên tố và đọc thông tin cơ bản từ ô, nhóm, chu kì của bảng tuần hoàn.', 180),
    ('53434907-0000-5000-8000-000000000003', 7, 3, 'Phân tử, liên kết và công thức hóa học', 'Phân biệt đơn chất, hợp chất, mô tả liên kết đơn giản và lập công thức hóa học dựa trên hóa trị.', 180),
    ('53434907-0000-5000-8000-000000000004', 7, 4, 'Tốc độ và đồ thị chuyển động', 'Tính tốc độ từ quãng đường, thời gian; đọc hoặc vẽ đồ thị quãng đường–thời gian trong tình huống đơn giản.', 150),
    ('53434907-0000-5000-8000-000000000005', 7, 5, 'Âm thanh và sóng âm', 'Mô tả sự truyền âm, liên hệ độ to với biên độ, độ cao với tần số và đề xuất cách hạn chế tiếng ồn.', 150),
    ('53434907-0000-5000-8000-000000000006', 7, 6, 'Ánh sáng và gương phẳng', 'Biểu diễn tia sáng, vùng tối, phản xạ ánh sáng và dựng ảnh đơn giản của vật qua gương phẳng.', 150),
    ('53434907-0000-5000-8000-000000000007', 7, 7, 'Nam châm và từ trường', 'Nhận biết cực nam châm, từ trường Trái Đất và mô tả ứng dụng đơn giản của nam châm điện.', 150),
    ('53434907-0000-5000-8000-000000000008', 7, 8, 'Quang hợp, hô hấp và trao đổi chất', 'Giải thích vai trò của quang hợp, hô hấp tế bào và mô tả sự trao đổi nước, chất dinh dưỡng ở sinh vật.', 180),
    ('53434907-0000-5000-8000-000000000009', 7, 9, 'Cảm ứng, sinh trưởng và phát triển', 'Nhận biết phản ứng của sinh vật trước kích thích, các giai đoạn sinh trưởng và yếu tố môi trường ảnh hưởng.', 150),
    ('53434907-0000-5000-8000-000000000010', 7, 10, 'Sinh sản và cơ thể sinh vật thống nhất', 'Phân biệt sinh sản vô tính, hữu tính và giải thích mối liên hệ giữa các hoạt động sống trong cơ thể.', 150),

    ('53434908-0000-5000-8000-000000000001', 8, 1, 'An toàn hóa chất và thiết bị điện', 'Nhận biết một số dụng cụ, hóa chất, thiết bị điện và thực hiện quy tắc sử dụng an toàn khi học Khoa học tự nhiên.', 120),
    ('53434908-0000-5000-8000-000000000002', 8, 2, 'Phản ứng và phương trình hóa học', 'Phân biệt biến đổi vật lí, hóa học; mô tả phản ứng, vận dụng bảo toàn khối lượng và lập phương trình hóa học đơn giản.', 180),
    ('53434908-0000-5000-8000-000000000003', 8, 3, 'Mol, tính theo phương trình và dung dịch', 'Chuyển đổi mol, khối lượng, thể tích khí; tính lượng chất theo phương trình và nồng độ dung dịch trong bài tập phù hợp.', 180),
    ('53434908-0000-5000-8000-000000000004', 8, 4, 'Tốc độ phản ứng, acid, base và muối', 'Nhận biết yếu tố ảnh hưởng tốc độ phản ứng, phân biệt acid, base, oxide, muối và dùng pH trong ví dụ gần gũi.', 180),
    ('53434908-0000-5000-8000-000000000005', 8, 5, 'Khối lượng riêng, áp suất và lực đẩy', 'Tính khối lượng riêng, áp suất; giải thích hiện tượng nổi chìm và ứng dụng thay đổi áp suất trong đời sống.', 180),
    ('53434908-0000-5000-8000-000000000006', 8, 6, 'Đòn bẩy và tác dụng làm quay của lực', 'Mô tả moment lực và vận dụng nguyên lí đòn bẩy để giải thích dụng cụ hoặc hoạt động thường gặp.', 120),
    ('53434908-0000-5000-8000-000000000007', 8, 7, 'Dòng điện và mạch điện đơn giản', 'Nhận biết nguồn điện, vật dẫn điện, tác dụng của dòng điện; vẽ, lắp mạch đơn giản và đo cường độ, hiệu điện thế.', 180),
    ('53434908-0000-5000-8000-000000000008', 8, 8, 'Nhiệt năng và sự truyền nhiệt', 'Mô tả dẫn nhiệt, đối lưu, bức xạ và sự nở vì nhiệt để giải thích hiện tượng gần gũi.', 150),
    ('53434908-0000-5000-8000-000000000009', 8, 9, 'Hệ vận động, dinh dưỡng và tiêu hóa', 'Liên hệ cấu tạo với chức năng của hệ vận động và tiêu hóa; đề xuất thói quen vận động, ăn uống phù hợp.', 180),
    ('53434908-0000-5000-8000-000000000010', 8, 10, 'Hô hấp, tuần hoàn và bài tiết ở người', 'Mô tả vai trò của các hệ hô hấp, tuần hoàn, bài tiết và một số cách bảo vệ sức khỏe.', 180),
    ('53434908-0000-5000-8000-000000000011', 8, 11, 'Điều hòa cơ thể và sức khỏe sinh sản', 'Nhận biết vai trò của giác quan, thần kinh, nội tiết, da và các biện pháp bảo vệ sức khỏe sinh sản vị thành niên.', 180),
    ('53434908-0000-5000-8000-000000000012', 8, 12, 'Hệ sinh thái và bảo vệ môi trường', 'Phân biệt quần thể, quần xã, hệ sinh thái; mô tả chuỗi thức ăn và biện pháp hạn chế ô nhiễm, duy trì cân bằng tự nhiên.', 180),

    ('53434909-0000-5000-8000-000000000001', 9, 1, 'Cơ năng, công và công suất', 'Tính động năng, thế năng, công và công suất trong trường hợp đơn giản; giải thích sự chuyển hóa cơ năng.', 180),
    ('53434909-0000-5000-8000-000000000002', 9, 2, 'Khúc xạ, lăng kính và thấu kính', 'Mô tả khúc xạ, tán sắc, phản xạ toàn phần và dựng ảnh đơn giản qua thấu kính.', 180),
    ('53434909-0000-5000-8000-000000000003', 9, 3, 'Điện trở, định luật Ohm và mạch điện', 'Vận dụng định luật Ohm, tính điện trở tương đương và phân tích mạch nối tiếp, song song đơn giản.', 180),
    ('53434909-0000-5000-8000-000000000004', 9, 4, 'Cảm ứng điện từ và nguồn năng lượng', 'Mô tả hiện tượng cảm ứng điện từ, nguyên tắc tạo dòng xoay chiều và so sánh nguồn năng lượng hóa thạch, tái tạo.', 150),
    ('53434909-0000-5000-8000-000000000005', 9, 5, 'Kim loại, hợp kim và khai thác tài nguyên', 'So sánh tính chất kim loại, ý nghĩa dãy hoạt động hóa học và cách sử dụng tài nguyên, hợp kim bền vững.', 180),
    ('53434909-0000-5000-8000-000000000006', 9, 6, 'Hydrocarbon và nhiên liệu', 'Nhận biết hợp chất hữu cơ, alkane, alkene và liên hệ phản ứng, ứng dụng với việc dùng nhiên liệu an toàn.', 180),
    ('53434909-0000-5000-8000-000000000007', 9, 7, 'Ethylic alcohol và acetic acid', 'Mô tả cấu tạo, tính chất, ứng dụng cơ bản của ethanol và acetic acid qua phương trình hoặc hiện tượng phù hợp.', 150),
    ('53434909-0000-5000-8000-000000000008', 9, 8, 'Lipid, carbohydrate, protein và polymer', 'Nhận biết vai trò, tính chất cơ bản của các nhóm chất sinh học và vật liệu polymer trong đời sống.', 180),
    ('53434909-0000-5000-8000-000000000009', 9, 9, 'Các quy luật di truyền Mendel', 'Dùng sơ đồ lai đơn giản để giải thích phân li, phân li độc lập và phân biệt kiểu gene với kiểu hình.', 180),
    ('53434909-0000-5000-8000-000000000010', 9, 10, 'DNA, RNA và từ gene đến tính trạng', 'Mô tả cấu trúc, chức năng của DNA, RNA và mối liên hệ gene–protein–tính trạng.', 180),
    ('53434909-0000-5000-8000-000000000011', 9, 11, 'Nhiễm sắc thể và phân bào', 'Phân biệt nguyên phân, giảm phân, nhiễm sắc thể thường và giới tính; nêu vai trò trong di truyền.', 180),
    ('53434909-0000-5000-8000-000000000012', 9, 12, 'Di truyền ở người và công nghệ di truyền', 'Nhận biết bệnh, tật di truyền và một số ứng dụng công nghệ di truyền cùng vấn đề đạo đức liên quan.', 150),
    ('53434909-0000-5000-8000-000000000013', 9, 13, 'Chọn lọc và tiến hóa', 'Phân biệt chọn lọc nhân tạo, tự nhiên và trình bày khái quát quá trình phát triển của sinh giới.', 150)
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT',
  'https://filethcs.hcm.shieldix.app/data/hcmedu/thcslamsonq6/2019_3/11_ctkhoa_hoc_tu_nhien_26320197.pdf',
  'verified'
FROM seed
JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'SCIENCE'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
