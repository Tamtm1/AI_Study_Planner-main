-- Reviewed broad learning units for TECHNOLOGY, grades 6–9; paraphrased from the MoET subject program.
-- Primary program: https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf
-- Minutes and order are planner estimates; semester is intentionally unset.
-- School-selected sports, art materials and technology modules are not prescribed by this seed.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes, source_url) AS (
  VALUES
    ('b9f4c0d9-b875-5faf-a2e1-10beeb0e541b', 6, 1, 'Nhà ở và sử dụng năng lượng', 'Nhận biết nhà ở, vật liệu, nhà thông minh và chọn cách dùng năng lượng tiết kiệm.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('ba442e71-5704-5fe1-b713-b92d87459d7f', 6, 2, 'Dinh dưỡng và bảo quản thực phẩm', 'Phân loại thực phẩm, lựa chọn cách bảo quản và xây dựng bữa ăn phù hợp.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('beba51cc-29a2-5d59-8e09-ef5af60d9632', 6, 3, 'Chế biến thực phẩm an toàn', 'Trình bày quy trình và thực hiện món ăn đơn giản không dùng nhiệt, bảo đảm vệ sinh.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('37b6049e-5884-5a0c-9e20-8042c25ddcb0', 6, 4, 'Trang phục và thời trang', 'Chọn, sử dụng và bảo quản trang phục phù hợp nhu cầu, điều kiện gia đình.', 120, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('c9cb2193-def8-577f-ab83-688fb842fb70', 6, 5, 'Đồ dùng điện trong gia đình', 'Mô tả công dụng, nguyên lí cơ bản và cách dùng đồ điện an toàn, tiết kiệm.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('9555bbe3-10e8-572b-8c0e-5f4cc4ef1297', 7, 1, 'Trồng trọt và nghề trồng trọt', 'Nêu vai trò, phương thức trồng trọt và đặc điểm một số nghề liên quan.', 120, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('193c898d-f156-51c5-a5c7-53a3b9ff8dc8', 7, 2, 'Quy trình trồng, chăm sóc cây', 'Lập kế hoạch, ước tính chi phí và thực hiện bước trồng, chăm sóc cây phù hợp.', 180, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('78c75ad9-dd4a-5125-94a6-c36ee9fbf02d', 7, 3, 'Trồng và bảo vệ rừng', 'Phân biệt loại rừng, trình bày quy trình trồng, chăm sóc và bảo vệ rừng.', 120, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('d8e18744-69a8-5320-9d86-08e1c0b7e3eb', 7, 4, 'Chăn nuôi và chăm sóc vật nuôi', 'Nêu vai trò, phương thức nuôi, chăm sóc, phòng bệnh và lập chi phí cơ bản.', 180, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('05e23117-5048-5177-9165-47d582d30dfd', 7, 5, 'Nuôi thủy sản và bảo vệ nguồn lợi', 'Mô tả quy trình nuôi thủy sản, quan sát môi trường nước và bảo vệ nguồn lợi.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('6cbb162e-b900-5c0a-9e76-137c2f0bedfa', 8, 1, 'Bản vẽ kĩ thuật', 'Vẽ, đọc hình chiếu và bản vẽ chi tiết, bản vẽ nhà đơn giản theo quy ước.', 180, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('b09d0cb8-2e54-5235-a5f0-d00b1c391a47', 8, 2, 'Vật liệu và cơ cấu cơ khí', 'Nhận biết vật liệu, giải thích cơ cấu truyền, biến đổi chuyển động và thực hành gia công an toàn.', 180, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('4937e341-da55-5058-8a4a-91bd457668ed', 8, 3, 'An toàn điện', 'Xác định nguy cơ tai nạn điện và trình bày cách phòng tránh, sơ cứu cơ bản.', 120, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('7abf6006-4cc2-5cc8-a189-da8da2a5a292', 8, 4, 'Mạch điện và điều khiển', 'Nhận biết thành phần mạch điện, vẽ sơ đồ khối và lắp mạch đơn giản theo hướng dẫn an toàn.', 180, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('7b952848-ae9c-5637-834b-636038533b26', 8, 5, 'Thiết kế kĩ thuật', 'Mô tả quy trình thiết kế và phác thảo một sản phẩm đơn giản theo nhu cầu.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('3205bf80-e260-544c-ae6b-f693e7ac4d1b', 9, 1, 'Nghề nghiệp kĩ thuật, công nghệ', 'Trình bày vai trò, đặc điểm và yêu cầu chung của một số nghề kĩ thuật, công nghệ.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('4ab617a5-ae50-554f-9c37-7b6c8a3c789e', 9, 2, 'Các hướng học tập sau THCS', 'Tìm hiểu hệ thống giáo dục và các hướng học tập, nghề nghiệp sau THCS.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('3d3f5936-f415-5521-b457-4967878e9931', 9, 3, 'Thị trường lao động kĩ thuật, công nghệ', 'Tìm nguồn tin hiện hành về việc làm, yêu cầu năng lực và cơ hội nghề nghiệp.', 120, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf'),
    ('86901ec7-d425-5fe7-ac01-c6502a6cc09b', 9, 4, 'Lựa chọn nghề phù hợp', 'Đối chiếu sở thích, năng lực, hoàn cảnh với yêu cầu nghề và phác thảo kế hoạch lựa chọn.', 150, 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf')
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', seed.source_url, 'verified'
FROM seed JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'TECHNOLOGY'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
