-- School-selected Informatics branches and all 15 Technology grade-9 modules.
-- Summaries were compared to the issuing MoET program on 2026-10-04.
-- Topics guide outside-class revision; they do not replace supervised practical work.
-- Duration/order are planner estimates. Common topics remain shared.
WITH seed(id, grade, subject_code, code, name, source_url, source_reference) AS (
  VALUES
    ('76000008-0000-5000-8000-000000000001', '8', 'INFORMATICS', 'DOCUMENT_PRESENTATION', 'Soạn thảo văn bản và trình chiếu nâng cao', 'https://static3.luatvietnam.vn/genfile/contentmix/2018/12/26/noi-dung-mix-thong-tu-so-32-2018-tt-bgddt-145515.pdf', 'TT32, môn Tin học, mục V.2.b, lớp 8, chủ đề E; bản PDF gộp trang 533'),
    ('76000008-0000-5000-8000-000000000002', '8', 'INFORMATICS', 'IMAGE_EDITING', 'Làm quen với phần mềm chỉnh sửa ảnh', 'https://static3.luatvietnam.vn/genfile/contentmix/2018/12/26/noi-dung-mix-thong-tu-so-32-2018-tt-bgddt-145515.pdf', 'TT32, môn Tin học, mục V.2.b, lớp 8, chủ đề E; bản PDF gộp trang 533'),
    ('76000009-0000-5000-8000-000000000001', '9', 'INFORMATICS', 'ADVANCED_SPREADSHEET', 'Sử dụng bảng tính điện tử nâng cao', 'https://static3.luatvietnam.vn/genfile/contentmix/2018/12/26/noi-dung-mix-thong-tu-so-32-2018-tt-bgddt-145515.pdf', 'TT32, môn Tin học, mục V.2.b, lớp 9, chủ đề E; bản PDF gộp trang 534'),
    ('76000009-0000-5000-8000-000000000002', '9', 'INFORMATICS', 'VIDEO_EDITING', 'Làm quen với phần mềm làm video', 'https://static3.luatvietnam.vn/genfile/contentmix/2018/12/26/noi-dung-mix-thong-tu-so-32-2018-tt-bgddt-145515.pdf', 'TT32, môn Tin học, mục V.2.b, lớp 9, chủ đề E; bản PDF gộp trang 534'),
    ('76000009-0000-5000-8000-000000000101', '9', 'TECHNOLOGY', 'HOME_WIRING', 'Lắp đặt mạng điện trong nhà', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 23'),
    ('76000009-0000-5000-8000-000000000102', '9', 'TECHNOLOGY', 'DECORATIVE_CIRCUITS', 'Lắp đặt mạch điện trang trí, báo hiệu', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 23–24'),
    ('76000009-0000-5000-8000-000000000103', '9', 'TECHNOLOGY', 'SMART_LIGHTING', 'Điều khiển chiếu sáng cho nhà thông minh', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 24'),
    ('76000009-0000-5000-8000-000000000104', '9', 'TECHNOLOGY', 'SMART_SECURITY', 'Mạng điện an ninh, bảo vệ nhà thông minh', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 24–25'),
    ('76000009-0000-5000-8000-000000000105', '9', 'TECHNOLOGY', 'MICROCONTROLLER', 'Mạch điện dùng kit vi điều khiển', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 25–26'),
    ('76000009-0000-5000-8000-000000000106', '9', 'TECHNOLOGY', 'WOODWORK', 'Gia công gỗ', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 26'),
    ('76000009-0000-5000-8000-000000000107', '9', 'TECHNOLOGY', 'FRUIT_TREES', 'Trồng cây ăn quả', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 26'),
    ('76000009-0000-5000-8000-000000000108', '9', 'TECHNOLOGY', 'VIETGAP_CHICKEN', 'Nuôi gà lấy thịt theo VietGAP', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 26–27'),
    ('76000009-0000-5000-8000-000000000109', '9', 'TECHNOLOGY', 'FRESHWATER_FISH', 'Nuôi cá nước ngọt', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 27'),
    ('76000009-0000-5000-8000-000000000110', '9', 'TECHNOLOGY', 'FOREST_TREES', 'Trồng cây rừng', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 27'),
    ('76000009-0000-5000-8000-000000000111', '9', 'TECHNOLOGY', 'AGRICULTURE_4', 'Nông nghiệp 4.0', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 27–28'),
    ('76000009-0000-5000-8000-000000000112', '9', 'TECHNOLOGY', 'SEWING', 'Cắt may', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 28'),
    ('76000009-0000-5000-8000-000000000113', '9', 'TECHNOLOGY', 'FOOD_PROCESSING', 'Chế biến thực phẩm', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 28–29'),
    ('76000009-0000-5000-8000-000000000114', '9', 'TECHNOLOGY', 'PAPER_FABRIC_FLOWERS', 'Làm hoa giấy, hoa vải', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 29'),
    ('76000009-0000-5000-8000-000000000115', '9', 'TECHNOLOGY', 'FLOWER_ARRANGING', 'Cắm hoa nghệ thuật', 'https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf', 'TT32, môn Công nghệ, mục V, lớp 9, trải nghiệm nghề nghiệp; PDF trang 29')
)
INSERT INTO curriculum_variants(id, subject_id, code, name, source_url, source_reference)
SELECT seed.id, s.id, seed.code, seed.name, seed.source_url, seed.source_reference
FROM seed JOIN subjects s ON s.grade = seed.grade AND s.code = seed.subject_code
WHERE NOT EXISTS (SELECT 1 FROM curriculum_variants v WHERE v.id = seed.id);

WITH seed(id, variant_id, order_index, title, objective, minutes) AS (
  VALUES
    ('77000008-0000-5000-8000-000000000011', '76000008-0000-5000-8000-000000000001', '100', 'Trình bày văn bản nâng cao', 'Tạo văn bản có hình, danh sách, số trang, đầu và chân trang phục vụ nhiệm vụ học tập.', '120'),
    ('77000008-0000-5000-8000-000000000012', '76000008-0000-5000-8000-000000000001', '101', 'Thiết kế bài trình chiếu nâng cao', 'Dùng mẫu trình chiếu, liên kết tài liệu hoặc video và định dạng phù hợp để trình bày thông tin.', '120'),
    ('77000008-0000-5000-8000-000000000021', '76000008-0000-5000-8000-000000000002', '102', 'Công cụ chỉnh sửa ảnh cơ bản', 'Nhận biết công cụ và thực hiện các thao tác cơ bản trong phần mềm chỉnh sửa ảnh.', '120'),
    ('77000008-0000-5000-8000-000000000022', '76000008-0000-5000-8000-000000000002', '103', 'Tạo sản phẩm ảnh phục vụ học tập', 'Tạo sản phẩm ảnh đơn giản cho nhu cầu học tập, gia đình hoặc cộng đồng.', '150'),
    ('77000009-0000-5000-8000-000000000011', '76000009-0000-5000-8000-000000000001', '100', 'Lập bảng tính cho dự án thực tế', 'Tổ chức dữ liệu và phép tính để giải quyết bài toán quản lí chi tiêu hoặc dữ liệu thực tế.', '150'),
    ('77000009-0000-5000-8000-000000000012', '76000009-0000-5000-8000-000000000001', '101', 'Kiểm tra và trình bày kết quả bảng tính', 'Kiểm tra kết quả, trình bày dữ liệu và hoàn thiện dự án dùng bảng tính theo yêu cầu.', '120'),
    ('77000009-0000-5000-8000-000000000021', '76000009-0000-5000-8000-000000000002', '102', 'Công cụ làm video cơ bản', 'Nhận biết chức năng và thực hiện thao tác cơ bản trong phần mềm làm video.', '120'),
    ('77000009-0000-5000-8000-000000000022', '76000009-0000-5000-8000-000000000002', '103', 'Tạo đoạn video theo nhiệm vụ', 'Tạo đoạn video ngắn phục vụ học tập, gia đình hoặc địa phương với nội dung và nguồn tư liệu phù hợp.', '150'),
    ('77000009-0000-5000-8000-000000001011', '76000009-0000-5000-8000-000000000101', '100', 'Lắp đặt mạng điện trong nhà: kiến thức và kế hoạch thực hành', 'Mô tả thiết bị, đọc sơ đồ mạng điện, chọn vật liệu và dự toán chi phí; giải thích yêu cầu an toàn.', '180'),
    ('77000009-0000-5000-8000-000000001021', '76000009-0000-5000-8000-000000000102', '101', 'Lắp đặt mạch điện trang trí, báo hiệu: kiến thức và kế hoạch thực hành', 'Nhận biết linh kiện, phác thảo mạch trang trí hoặc báo hiệu và tính chi phí theo yêu cầu an toàn.', '180'),
    ('77000009-0000-5000-8000-000000001031', '76000009-0000-5000-8000-000000000103', '102', 'Điều khiển chiếu sáng cho nhà thông minh: kiến thức và kế hoạch thực hành', 'Nhận biết cảm biến ánh sáng, lập sơ đồ điều khiển chiếu sáng tự động và dự toán chi phí.', '180'),
    ('77000009-0000-5000-8000-000000001041', '76000009-0000-5000-8000-000000000104', '103', 'Mạng điện an ninh, bảo vệ nhà thông minh: kiến thức và kế hoạch thực hành', 'Giải thích cảm biến cơ bản, phác thảo hệ thống báo an ninh và nêu cách kiểm tra an toàn.', '180'),
    ('77000009-0000-5000-8000-000000001051', '76000009-0000-5000-8000-000000000105', '104', 'Mạch điện dùng kit vi điều khiển: kiến thức và kế hoạch thực hành', 'Mô tả tín hiệu vào, bộ điều khiển, tín hiệu ra; lập lưu đồ cho ứng dụng dùng cảm biến.', '180'),
    ('77000009-0000-5000-8000-000000001061', '76000009-0000-5000-8000-000000000106', '105', 'Gia công gỗ: kiến thức và kế hoạch thực hành', 'Nhận biết vật liệu, đọc bản vẽ sản phẩm gỗ đơn giản và lập quy trình gia công an toàn.', '150'),
    ('77000009-0000-5000-8000-000000001071', '76000009-0000-5000-8000-000000000107', '106', 'Trồng cây ăn quả: kiến thức và kế hoạch thực hành', 'Giải thích điều kiện sinh trưởng, quy trình nhân giống và chăm sóc cây ăn quả; dự toán chi phí.', '150'),
    ('77000009-0000-5000-8000-000000001081', '76000009-0000-5000-8000-000000000108', '107', 'Nuôi gà lấy thịt theo VietGAP: kiến thức và kế hoạch thực hành', 'Nêu tiêu chí VietGAP, điều kiện nuôi, chăm sóc và dự toán chi phí; nhận biết yêu cầu môi trường.', '150'),
    ('77000009-0000-5000-8000-000000001091', '76000009-0000-5000-8000-000000000109', '108', 'Nuôi cá nước ngọt: kiến thức và kế hoạch thực hành', 'Mô tả yêu cầu môi trường, dinh dưỡng, chuẩn bị nơi nuôi và chăm sóc cá; tính chi phí.', '150'),
    ('77000009-0000-5000-8000-000000001101', '76000009-0000-5000-8000-000000000110', '109', 'Trồng cây rừng: kiến thức và kế hoạch thực hành', 'Nhận biết yêu cầu sinh trưởng và quy trình nhân giống, trồng, chăm sóc cây rừng gắn với bảo vệ rừng.', '150'),
    ('77000009-0000-5000-8000-000000001111', '76000009-0000-5000-8000-000000000111', '110', 'Nông nghiệp 4.0: kiến thức và kế hoạch thực hành', 'Mô tả mô hình nông nghiệp công nghệ cao, cảm biến và sơ đồ tưới tiêu tự động.', '180'),
    ('77000009-0000-5000-8000-000000001121', '76000009-0000-5000-8000-000000000112', '111', 'Cắt may: kiến thức và kế hoạch thực hành', 'Chọn kiểu trang phục, đọc mẫu thiết kế và lập quy trình cắt may sản phẩm đơn giản, an toàn.', '150'),
    ('77000009-0000-5000-8000-000000001131', '76000009-0000-5000-8000-000000000113', '112', 'Chế biến thực phẩm: kiến thức và kế hoạch thực hành', 'Chọn thực phẩm, mô tả phương pháp chế biến, bảo quản dinh dưỡng và tính chi phí thực đơn.', '150'),
    ('77000009-0000-5000-8000-000000001141', '76000009-0000-5000-8000-000000000114', '113', 'Làm hoa giấy, hoa vải: kiến thức và kế hoạch thực hành', 'Chọn vật liệu, lập quy trình làm hoa giấy hoặc vải và tính chi phí, chú ý an toàn.', '120'),
    ('77000009-0000-5000-8000-000000001151', '76000009-0000-5000-8000-000000000115', '114', 'Cắm hoa nghệ thuật: kiến thức và kế hoạch thực hành', 'Chọn hoa, vật liệu và bố cục bình hoặc bó hoa; lập quy trình thực hiện và tự đánh giá.', '120')
)
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective, estimated_minutes,
  order_index, curriculum_version, source_url, review_status, curriculum_variant_id, source_reference, source_reviewed_on)
SELECT seed.id, s.grade, s.id, seed.title, seed.objective, seed.minutes, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', v.source_url, 'verified', v.id, v.source_reference, '2026-10-04'
FROM seed JOIN curriculum_variants v ON v.id = seed.variant_id JOIN subjects s ON s.id = v.subject_id
WHERE NOT EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.id = seed.id);

