"""Generate fixed D1 curriculum seeds for the common grade 6–9 subjects.

Run only when editing the reviewed topic list; commit the resulting SQL files.
These are broad learning units, not textbook lessons or official period counts.
"""

from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

ROOT = Path(__file__).resolve().parents[1]
VERSION = "GDPT 2018 - TT 32/2018/TT-BGDĐT"
HISTORY_VERSION = VERSION + "; sửa đổi TT 17/2025/TT-BGDĐT"
SOURCES = {
    "HISTORY_GEOGRAPHY": "https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf",
    "HISTORY_AMENDMENT": "https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/9/17-bgddt.pdf",
    "TECHNOLOGY": "https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/7.-chuong-trinh-mon-cong-nghe.pdf",
    "PHYSICAL_EDUCATION": "https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf",
    "MUSIC": "https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/17.%20CT_Am%20nhac.pdf",
    "VISUAL_ART": "https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/18_ctmi_thuat_8120207.pdf",
    "EXPERIENTIAL_GUIDANCE": "https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/20_cthoat_dong_trai_nghiem_8120207.pdf",
    "FOREIGN_LANGUAGE_1": "https://filethcs.hcm.shieldix.app/data/hcmedu/thcscanthanh/attachments/2020_1/22_cttieng_anh_312_8120207.pdf",
}

# (title, paraphrased learning objective, planner estimate in minutes)
TOPICS = {
    "HISTORY_GEOGRAPHY": {
        6: [
            ("Lịch sử và tư liệu lịch sử", "Phân biệt tư liệu lịch sử, xếp sự kiện theo thời gian và giải thích ích lợi của học lịch sử.", 150),
            ("Nguồn gốc loài người và xã hội nguyên thủy", "Trình bày quá trình xuất hiện loài người, đời sống nguyên thủy và sự chuyển biến sang xã hội có giai cấp.", 180),
            ("Các nền văn minh cổ đại", "Xác định trên bản đồ và nêu đặc trưng, thành tựu tiêu biểu của các nền văn minh cổ đại.", 240),
            ("Đông Nam Á từ đầu Công nguyên đến thế kỉ X", "Mô tả sự hình thành các vương quốc và sự giao lưu kinh tế, văn hóa ở Đông Nam Á.", 150),
            ("Văn Lang, Âu Lạc", "Xác định phạm vi, tổ chức nhà nước và đời sống cư dân Văn Lang, Âu Lạc.", 180),
            ("Việt Nam thời Bắc thuộc và giành độc lập", "Trình bày biến đổi xã hội, các cuộc đấu tranh tiêu biểu và ý nghĩa chiến thắng Bạch Đằng năm 938.", 240),
            ("Champa và Phù Nam", "Mô tả sự hình thành, phát triển và thành tựu văn hóa của Champa, Phù Nam.", 150),
            ("Bản đồ, Trái Đất và chuyển động", "Sử dụng kinh vĩ tuyến, tọa độ, tỉ lệ bản đồ và giải thích hệ quả chuyển động của Trái Đất.", 210),
            ("Địa hình, khí hậu và nước trên Trái Đất", "Nhận biết địa hình, khí hậu, vòng tuần hoàn nước và đọc biểu đồ nhiệt độ, lượng mưa đơn giản.", 210),
            ("Đất, sinh vật và quan hệ con người với thiên nhiên", "Mô tả phân bố đất, sinh vật và đề xuất việc làm bảo vệ môi trường tự nhiên.", 150),
        ],
        7: [
            ("Châu Âu", "Đọc bản đồ để trình bày tự nhiên, dân cư, kinh tế và vấn đề môi trường ở châu Âu.", 180),
            ("Châu Á", "Phân tích đặc điểm tự nhiên, dân cư, kinh tế và cách khai thác thiên nhiên ở châu Á.", 210),
            ("Châu Phi", "Trình bày đặc điểm tự nhiên, dân cư và các vấn đề xã hội, môi trường của châu Phi.", 150),
            ("Châu Mỹ, châu Đại Dương và châu Nam Cực", "So sánh nét chính về tự nhiên, dân cư và khai thác thiên nhiên của các châu lục.", 210),
            ("Châu Âu thời trung đại và các cuộc phát kiến địa lí", "Giải thích biến đổi xã hội Tây Âu thời trung đại và hệ quả của các cuộc phát kiến địa lí.", 210),
            ("Trung Quốc, Ấn Độ và Đông Nam Á thời trung đại", "Trình bày các triều đại, vương quốc và thành tựu văn hóa tiêu biểu trong khu vực.", 210),
            ("Việt Nam từ thế kỉ X đến đầu thế kỉ XIII", "Mô tả công cuộc xây dựng đất nước và bảo vệ độc lập thời Ngô, Đinh, Tiền Lê và Lý.", 180),
            ("Việt Nam thời Trần và Hồ", "Phân tích tổ chức đất nước, kháng chiến chống ngoại xâm và chuyển biến cuối thời Trần.", 180),
            ("Khởi nghĩa Lam Sơn và nhà Lê sơ", "Nêu diễn biến chính của khởi nghĩa Lam Sơn và thành tựu chính trị, kinh tế, văn hóa thời Lê sơ.", 180),
            ("Đô thị và giao lưu lịch sử, địa lí", "Liên hệ sự hình thành đô thị với thương mại, dân cư và không gian địa lí.", 120),
        ],
        8: [
            ("Vị trí và địa hình Việt Nam", "Xác định vị trí, phạm vi lãnh thổ và giải thích đặc điểm, phân hóa địa hình Việt Nam.", 180),
            ("Khí hậu và thủy văn Việt Nam", "Phân tích khí hậu nhiệt đới gió mùa, mạng lưới sông ngòi và tác động đến đời sống.", 180),
            ("Đất, sinh vật và biển đảo Việt Nam", "Trình bày đặc điểm tài nguyên đất, sinh vật, biển đảo và nhu cầu bảo tồn.", 180),
            ("Cách mạng tư sản và cách mạng công nghiệp", "So sánh các cuộc cách mạng tư sản tiêu biểu và tác động của cách mạng công nghiệp.", 210),
            ("Đông Nam Á dưới tác động của chủ nghĩa thực dân", "Mô tả quá trình xâm lược và đấu tranh chống thực dân ở Đông Nam Á.", 150),
            ("Việt Nam thế kỉ XVI đến XVIII", "Trình bày xung đột, mở cõi, kinh tế, văn hóa và phong trào Tây Sơn.", 210),
            ("Việt Nam thế kỉ XIX", "Nêu cải cách, tình hình đất nước và quá trình xâm lược, kháng chiến chống Pháp.", 210),
            ("Thế giới và Việt Nam đầu thế kỉ XX", "Liên hệ biến đổi xã hội, phong trào giải phóng và những sự kiện chính đầu thế kỉ XX.", 180),
            ("Văn minh châu thổ sông Hồng, sông Cửu Long", "Giải thích quan hệ giữa môi trường châu thổ và lịch sử khai khẩn, thích ứng của cư dân.", 120),
            ("Chủ quyền Việt Nam ở Biển Đông trong lịch sử", "Sử dụng tư liệu để trình bày quá trình xác lập, thực thi chủ quyền biển đảo.", 120),
        ],
        9: [
            ("Dân cư và lao động Việt Nam", "Đọc bản đồ, biểu đồ về dân số, phân bố dân cư, lao động và việc làm ở Việt Nam.", 180),
            ("Nông, lâm, thủy sản Việt Nam", "Phân tích phân bố sản xuất, các nhân tố ảnh hưởng và ý nghĩa của nông nghiệp xanh.", 150),
            ("Công nghiệp và dịch vụ Việt Nam", "Xác định trung tâm, tuyến giao thông và phân tích xu hướng công nghiệp, dịch vụ.", 180),
            ("Các vùng kinh tế - xã hội Việt Nam", "Dùng bản đồ, số liệu hiện hành để so sánh thế mạnh và thách thức của các vùng sau điều chỉnh hành chính.", 210),
            ("Đô thị hóa và phát triển bền vững", "Phân tích đô thị hóa, chênh lệch vùng và lựa chọn giải pháp phát triển bền vững.", 120),
            ("Thế giới từ năm 1918 đến năm 1945", "Tóm tắt những chuyển biến và sự kiện lớn của thế giới giữa hai cuộc chiến tranh.", 210),
            ("Việt Nam từ năm 1918 đến năm 1945", "Trình bày các phong trào yêu nước và quá trình dẫn đến Cách mạng tháng Tám.", 210),
            ("Thế giới từ năm 1945 đến nay", "Phân tích những thay đổi chính của quan hệ quốc tế, khu vực và đời sống thế giới.", 210),
            ("Việt Nam từ năm 1945 đến nay", "Xếp và giải thích các giai đoạn kháng chiến, thống nhất, đổi mới và hội nhập.", 240),
            ("Biển đảo và chủ quyền Việt Nam hiện nay", "Liên hệ tư liệu lịch sử, bản đồ và quy định hiện hành khi tìm hiểu biển đảo Việt Nam.", 120),
        ],
    },
    "TECHNOLOGY": {
        6: [
            ("Nhà ở và sử dụng năng lượng", "Nhận biết nhà ở, vật liệu, nhà thông minh và chọn cách dùng năng lượng tiết kiệm.", 150),
            ("Dinh dưỡng và bảo quản thực phẩm", "Phân loại thực phẩm, lựa chọn cách bảo quản và xây dựng bữa ăn phù hợp.", 150),
            ("Chế biến thực phẩm an toàn", "Trình bày quy trình và thực hiện món ăn đơn giản không dùng nhiệt, bảo đảm vệ sinh.", 150),
            ("Trang phục và thời trang", "Chọn, sử dụng và bảo quản trang phục phù hợp nhu cầu, điều kiện gia đình.", 120),
            ("Đồ dùng điện trong gia đình", "Mô tả công dụng, nguyên lí cơ bản và cách dùng đồ điện an toàn, tiết kiệm.", 150),
        ],
        7: [
            ("Trồng trọt và nghề trồng trọt", "Nêu vai trò, phương thức trồng trọt và đặc điểm một số nghề liên quan.", 120),
            ("Quy trình trồng, chăm sóc cây", "Lập kế hoạch, ước tính chi phí và thực hiện bước trồng, chăm sóc cây phù hợp.", 180),
            ("Trồng và bảo vệ rừng", "Phân biệt loại rừng, trình bày quy trình trồng, chăm sóc và bảo vệ rừng.", 120),
            ("Chăn nuôi và chăm sóc vật nuôi", "Nêu vai trò, phương thức nuôi, chăm sóc, phòng bệnh và lập chi phí cơ bản.", 180),
            ("Nuôi thủy sản và bảo vệ nguồn lợi", "Mô tả quy trình nuôi thủy sản, quan sát môi trường nước và bảo vệ nguồn lợi.", 150),
        ],
        8: [
            ("Bản vẽ kĩ thuật", "Vẽ, đọc hình chiếu và bản vẽ chi tiết, bản vẽ nhà đơn giản theo quy ước.", 180),
            ("Vật liệu và cơ cấu cơ khí", "Nhận biết vật liệu, giải thích cơ cấu truyền, biến đổi chuyển động và thực hành gia công an toàn.", 180),
            ("An toàn điện", "Xác định nguy cơ tai nạn điện và trình bày cách phòng tránh, sơ cứu cơ bản.", 120),
            ("Mạch điện và điều khiển", "Nhận biết thành phần mạch điện, vẽ sơ đồ khối và lắp mạch đơn giản theo hướng dẫn an toàn.", 180),
            ("Thiết kế kĩ thuật", "Mô tả quy trình thiết kế và phác thảo một sản phẩm đơn giản theo nhu cầu.", 150),
        ],
        9: [
            ("Nghề nghiệp kĩ thuật, công nghệ", "Trình bày vai trò, đặc điểm và yêu cầu chung của một số nghề kĩ thuật, công nghệ.", 150),
            ("Các hướng học tập sau THCS", "Tìm hiểu hệ thống giáo dục và các hướng học tập, nghề nghiệp sau THCS.", 150),
            ("Thị trường lao động kĩ thuật, công nghệ", "Tìm nguồn tin hiện hành về việc làm, yêu cầu năng lực và cơ hội nghề nghiệp.", 120),
            ("Lựa chọn nghề phù hợp", "Đối chiếu sở thích, năng lực, hoàn cảnh với yêu cầu nghề và phác thảo kế hoạch lựa chọn.", 150),
        ],
    },
    "PHYSICAL_EDUCATION": {
        6: [
            ("Chăm sóc sức khỏe và an toàn tập luyện", "Nêu cách vệ sinh, khởi động và phòng tránh chấn thương khi vận động.", 90),
            ("Chạy cự li ngắn và trung bình", "Mô tả động tác cơ bản, tập theo hướng dẫn và theo dõi sự tiến bộ an toàn.", 120),
            ("Ném bóng và phối hợp vận động", "Nhận biết kĩ thuật ném bóng, phối hợp tay chân và quy tắc an toàn.", 90),
            ("Bài thể dục liên hoàn", "Ghi nhớ thứ tự động tác và luyện tập đúng nhịp theo điều kiện thể lực.", 120),
        ],
        7: [
            ("Vệ sinh và phương pháp tự tập luyện", "Lập thói quen khởi động, hồi phục, vệ sinh và theo dõi sức khỏe khi tập.", 90),
            ("Chạy cự li ngắn và phát triển sức nhanh", "Nhận biết kĩ thuật chạy, thực hành an toàn và đánh giá tiến bộ cá nhân.", 120),
            ("Chạy cự li trung bình và sức bền", "Lựa chọn nhịp vận động phù hợp và giải thích cách phòng quá sức.", 120),
            ("Nhảy xa kiểu ngồi và bài thể dục liên hoàn", "Thực hiện các giai đoạn nhảy xa kiểu ngồi và bài thể dục liên hoàn theo hướng dẫn.", 120),
        ],
        8: [
            ("Sức khỏe, tự tập và phòng chấn thương", "Chọn cường độ tập phù hợp, nhận diện dấu hiệu cần nghỉ và thực hiện an toàn.", 90),
            ("Chạy cự li ngắn và sức nhanh", "Phân tích các giai đoạn chạy và điều chỉnh kĩ thuật theo phản hồi.", 120),
            ("Chạy cự li trung bình và sức bền", "Lập nhịp chạy, theo dõi khả năng gắng sức và hồi phục.", 120),
            ("Nhảy cao kiểu bước qua và thể dục nhịp điệu", "Thực hiện động tác nhảy cao kiểu bước qua và bài thể dục nhịp điệu theo hướng dẫn.", 150),
        ],
        9: [
            ("Kế hoạch rèn luyện sức khỏe", "Tự đánh giá thể lực, chọn mục tiêu tập luyện phù hợp và phòng chấn thương.", 90),
            ("Chạy cự li ngắn và sức nhanh", "Ôn, điều chỉnh kĩ thuật chạy và so sánh tiến bộ theo mục tiêu cá nhân.", 120),
            ("Chạy cự li trung bình và sức bền", "Vận dụng chiến lược phân phối sức, hồi phục và tập luyện an toàn.", 120),
            ("Nhảy cao kiểu nằm nghiêng và thể dục nhịp điệu", "Thực hiện các giai đoạn nhảy cao kiểu nằm nghiêng và bài thể dục nhịp điệu theo hướng dẫn.", 150),
        ],
    },
    "ARTS": {
        6: [
            ("Âm nhạc: hát và thể hiện", "Hát đúng giai điệu, lời ca và thể hiện sắc thái của bài hát phù hợp.", 120),
            ("Âm nhạc: nghe, đọc và nhạc cụ", "Nhận biết tiết tấu, giai điệu; đọc mẫu nhạc và thực hành nhạc cụ theo hướng dẫn.", 120),
            ("Âm nhạc: thường thức và sáng tạo", "Nêu cảm nhận về tác phẩm, tác giả và tạo mẫu tiết tấu đơn giản.", 90),
            ("Mĩ thuật: tạo hình", "Quan sát, sử dụng yếu tố tạo hình và tạo sản phẩm hai hoặc ba chiều theo chủ đề.", 150),
            ("Mĩ thuật: ứng dụng và đánh giá", "Tạo sản phẩm mĩ thuật ứng dụng, trưng bày và nhận xét ý tưởng, vật liệu.", 120),
        ],
        7: [
            ("Âm nhạc: hát và biểu diễn", "Hát đúng, phối hợp biểu diễn và nhận xét sắc thái bài hát.", 120),
            ("Âm nhạc: nghe, đọc và nhạc cụ", "Đọc nhạc, nhận biết yếu tố âm nhạc và thực hành mẫu tiết tấu phù hợp.", 120),
            ("Âm nhạc: văn hóa và sáng tạo", "Liên hệ âm nhạc với văn hóa và thử sáng tạo một cách thể hiện ngắn.", 90),
            ("Mĩ thuật: tạo hình", "Kết hợp đường nét, hình, màu, chất liệu để thể hiện ý tưởng tạo hình.", 150),
            ("Mĩ thuật: ứng dụng và thảo luận", "Thiết kế sản phẩm ứng dụng và phân tích hiệu quả thẩm mĩ, công năng.", 120),
        ],
        8: [
            ("Âm nhạc: hát và biểu diễn", "Thể hiện bài hát, phối hợp nhóm và tự điều chỉnh cách biểu diễn.", 120),
            ("Âm nhạc: nghe, đọc và nhạc cụ", "Nhận biết cấu trúc, tiết tấu và thể hiện mẫu nhạc hoặc nhạc cụ phù hợp.", 120),
            ("Âm nhạc: thường thức và sáng tạo", "Phân tích cảm nhận tác phẩm và đề xuất ý tưởng âm nhạc ngắn.", 90),
            ("Mĩ thuật: tạo hình và ứng dụng", "Sáng tạo sản phẩm tạo hình hoặc ứng dụng, giải thích lựa chọn vật liệu và bố cục.", 180),
            ("Mĩ thuật: nghề nghiệp và đánh giá", "Tìm hiểu nghề liên quan mĩ thuật và đánh giá sản phẩm theo tiêu chí.", 120),
        ],
        9: [
            ("Âm nhạc: hát và biểu diễn", "Biểu diễn bài hát với cách thể hiện phù hợp, nhận xét kết quả cá nhân và nhóm.", 120),
            ("Âm nhạc: nghe, đọc và nhạc cụ", "Đọc, thực hành và so sánh yếu tố âm nhạc qua các mẫu nhạc.", 120),
            ("Âm nhạc: văn hóa và sáng tạo", "Liên hệ tác phẩm với bối cảnh văn hóa và tạo phương án thể hiện âm nhạc.", 90),
            ("Mĩ thuật: tạo hình và ứng dụng", "Phát triển ý tưởng, hoàn thiện sản phẩm tạo hình hoặc ứng dụng theo mục tiêu.", 180),
            ("Mĩ thuật: nghề nghiệp và trình bày", "Tìm hiểu hướng nghề mĩ thuật, trưng bày và bảo vệ lựa chọn sáng tạo.", 120),
        ],
    },
    "EXPERIENTIAL_GUIDANCE": {
        6: [
            ("Khám phá và chăm sóc bản thân", "Nhận biết sở thích, khả năng; tổ chức góc học tập và thích nghi môi trường THCS.", 120),
            ("Gia đình và trường học", "Thực hiện việc chăm sóc người thân, xây dựng quan hệ với bạn, thầy cô.", 120),
            ("Cộng đồng và hoạt động thiện nguyện", "Lập kế hoạch việc làm giúp cộng đồng, ứng xử văn hóa ở nơi công cộng.", 120),
            ("Thiên nhiên và bảo vệ môi trường", "Quan sát cảnh quan, xác định việc làm phù hợp để bảo vệ môi trường.", 120),
            ("Tìm hiểu nghề nghiệp", "Mô tả công việc, điều kiện an toàn và sở thích của bản thân với một số nghề.", 90),
        ],
        7: [
            ("Điểm mạnh, cảm xúc và sự kiên trì", "Tự đánh giá điểm mạnh, hạn chế và luyện cách kiểm soát cảm xúc, vượt khó.", 120),
            ("Hợp tác trong gia đình, nhà trường", "Lắng nghe, hợp tác và lập kế hoạch công việc phù hợp ở nhà, trường.", 120),
            ("Văn hóa cộng đồng", "Ứng xử tôn trọng khác biệt và tham gia hoạt động thiện nguyện.", 120),
            ("Cảnh quan và môi trường", "Tạo sản phẩm sau tham quan và truyền thông bảo vệ môi trường.", 120),
            ("Nghề ở địa phương", "Tìm hiểu công việc, dụng cụ và phẩm chất cần có của nghề ở địa phương.", 90),
        ],
        8: [
            ("Tính cách, trách nhiệm và tự chủ", "Nhận diện tính cách, điều chỉnh cảm xúc và thực hiện cam kết cá nhân.", 120),
            ("Gia đình, bạn bè và trường học", "Xây dựng tình bạn, nhận biết bắt nạt và tham gia công việc gia đình, nhà trường.", 120),
            ("Thiện nguyện và cộng đồng", "Lập, thực hiện và đánh giá một hoạt động đóng góp cộng đồng.", 120),
            ("Cảnh quan và phòng tránh thiên tai", "Giới thiệu cảnh quan và xây dựng thông điệp giảm rủi ro thiên tai.", 120),
            ("Nghề nghiệp và kế hoạch học tập", "So sánh yêu cầu nghề với năng lực, sở thích và lập kế hoạch học tập hướng nghiệp.", 120),
        ],
        9: [
            ("Thích nghi và quản lí bản thân", "Ứng phó căng thẳng, tự tạo động lực và lập ngân sách cá nhân phù hợp.", 120),
            ("Gia đình và quan hệ học đường", "Giải quyết bất đồng, tôn trọng khác biệt và góp phần phòng chống bắt nạt.", 120),
            ("Cộng đồng và truyền thông", "Lập kế hoạch truyền thông về vấn đề học đường và tham gia hoạt động cộng đồng.", 120),
            ("Bảo tồn cảnh quan, bảo vệ môi trường", "Thiết kế sản phẩm giới thiệu cảnh quan và đề xuất việc làm bảo vệ môi trường.", 120),
            ("Định hướng sau THCS", "Đối chiếu hứng thú, năng lực với lựa chọn học tập, nghề nghiệp sau THCS.", 120),
        ],
    },
    "FOREIGN_LANGUAGE_1": {
        6: [
            ("Tiếng Anh: trường học, bạn bè và gia đình", "Nghe, nói, đọc, viết về trường học, bạn bè và gia đình bằng câu đơn giản.", 180),
            ("Tiếng Anh: cộng đồng và lễ hội", "Tìm ý chính và trao đổi thông tin đơn giản về cộng đồng, lễ hội.", 150),
            ("Tiếng Anh: thành phố và thế giới", "Đọc thông tin ngắn, hỏi đáp về địa điểm và thành phố trên thế giới.", 150),
            ("Tiếng Anh: tương lai và môi trường sống", "Diễn đạt dự định, ý tưởng đơn giản về ngôi nhà và cuộc sống tương lai.", 150),
            ("Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 6", "Luyện âm, trọng âm, từ theo chủ điểm và cấu trúc câu phù hợp trình độ lớp 6.", 180),
            ("Tiếng Anh: viết đoạn và giao tiếp ngắn", "Viết đoạn ngắn, tham gia hội thoại và tự sửa lỗi cơ bản theo phản hồi.", 150),
        ],
        7: [
            ("Tiếng Anh: sở thích và sức khỏe", "Nghe, nói, đọc, viết về sở thích, thói quen và chăm sóc sức khỏe.", 180),
            ("Tiếng Anh: dịch vụ cộng đồng và nghệ thuật", "Trao đổi thông tin, cảm nhận về việc cộng đồng và hoạt động nghệ thuật.", 150),
            ("Tiếng Anh: thực phẩm và giáo dục", "Đọc thông tin, trình bày lựa chọn về thực phẩm và học tập.", 150),
            ("Tiếng Anh: quốc gia, lễ hội và giao thông", "So sánh thông tin đơn giản về quốc gia nói tiếng Anh, lễ hội và giao thông tương lai.", 180),
            ("Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 7", "Luyện phát âm, từ theo chủ điểm và cấu trúc giao tiếp phù hợp trình độ lớp 7.", 180),
            ("Tiếng Anh: hội thoại và viết thông tin", "Nghe ý chính, tham gia hội thoại và viết văn bản ngắn theo tình huống quen thuộc.", 150),
        ],
        8: [
            ("Tiếng Anh: tuổi thiếu niên và thời gian rảnh", "Trao đổi ý kiến, đọc và viết về sinh hoạt, sở thích của tuổi thiếu niên.", 180),
            ("Tiếng Anh: cuộc sống nông thôn và phong tục", "So sánh thông tin về đời sống, phong tục và tập quán.", 150),
            ("Tiếng Anh: các dân tộc Việt Nam", "Tìm ý chính và giới thiệu nét văn hóa bằng tiếng Anh phù hợp trình độ.", 150),
            ("Tiếng Anh: thiên tai và môi trường", "Nghe, đọc thông tin và trình bày cách ứng phó trong tình huống quen thuộc.", 180),
            ("Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 8", "Luyện trọng âm, ngữ điệu, từ vựng và câu ghép, câu phức cơ bản.", 180),
            ("Tiếng Anh: thảo luận và viết đoạn", "Trình bày ý kiến, viết đoạn có liên kết và tự chỉnh sửa theo phản hồi.", 150),
        ],
        9: [
            ("Tiếng Anh: môi trường và cuộc sống đô thị", "Nghe, đọc và trao đổi ý kiến về môi trường sống, đô thị.", 180),
            ("Tiếng Anh: Việt Nam xưa và nay", "So sánh thông tin về cuộc sống trong quá khứ và hiện tại.", 150),
            ("Tiếng Anh: lối sống lành mạnh và du lịch", "Trình bày ý kiến, đọc hiểu thông tin về sức khỏe, thiên nhiên, du lịch.", 180),
            ("Tiếng Anh: nghề nghiệp và thế giới", "Trao đổi dự định nghề nghiệp và vai trò tiếng Anh trong giao tiếp quốc tế.", 150),
            ("Tiếng Anh: phát âm, từ vựng và ngữ pháp lớp 9", "Củng cố phát âm, từ theo chủ điểm và cấu trúc câu phù hợp trình độ lớp 9.", 180),
            ("Tiếng Anh: nghe hiểu, nói và viết thông tin", "Tóm tắt ý chính từ hội thoại, thông báo; viết văn bản ngắn có liên kết.", 180),
        ],
    },
}

FILENAMES = {
    "HISTORY_GEOGRAPHY": "0016_seed_history_geography_topics_d1.sql",
    "TECHNOLOGY": "0017_seed_technology_topics_d1.sql",
    "PHYSICAL_EDUCATION": "0018_seed_physical_education_topics_d1.sql",
    "ARTS": "0019_seed_arts_topics_d1.sql",
    "EXPERIENTIAL_GUIDANCE": "0020_seed_experiential_guidance_topics_d1.sql",
    "FOREIGN_LANGUAGE_1": "0021_seed_english_foreign_language_1_topics_d1.sql",
}


def sql(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


for code, grades in TOPICS.items():
    rows = []
    for grade, topics in grades.items():
        for order, (title, objective, minutes) in enumerate(topics, 1):
            source = SOURCES["MUSIC"] if code == "ARTS" else SOURCES[code]
            if code == "ARTS":
                source = SOURCES["MUSIC" if title.startswith("Âm nhạc") else "VISUAL_ART"]
            if code == "HISTORY_GEOGRAPHY" and title == "Các vùng kinh tế - xã hội Việt Nam":
                source = SOURCES["HISTORY_AMENDMENT"]
            topic_id = str(uuid5(NAMESPACE_URL, f"ai-study-planner:curriculum:{code}:{grade}:{order}"))
            rows.append(f"    ({sql(topic_id)}, {grade}, {order}, {sql(title)}, {sql(objective)}, {minutes}, {sql(source)})")
    version = HISTORY_VERSION if code == "HISTORY_GEOGRAPHY" else VERSION
    note = "-- History and geography grade 9 region wording follows the 2025 amendment; use current maps and data.\n" if code == "HISTORY_GEOGRAPHY" else ""
    content = (
        f"-- Reviewed broad learning units for {code}, grades 6–9; paraphrased from the MoET subject program.\n"
        f"-- Primary program: {SOURCES[code] if code != 'ARTS' else SOURCES['MUSIC'] + ' and ' + SOURCES['VISUAL_ART']}\n"
        + (f"-- 2025 amendment: {SOURCES['HISTORY_AMENDMENT']}\n" if code == "HISTORY_GEOGRAPHY" else "")
        + note
        + "-- Minutes and order are planner estimates; semester is intentionally unset.\n"
        + ("-- School-selected sports, art materials and technology modules are not prescribed by this seed.\n"
           if code in {"TECHNOLOGY", "PHYSICAL_EDUCATION", "ARTS"} else "")
        + ("-- This subject is explicitly configured as English; another first foreign language requires a separate curriculum.\n"
           "UPDATE subjects SET name = 'Tiếng Anh (Ngoại ngữ 1)', curriculum_version = 'GDPT 2018 - Tiếng Anh',\n"
           f"  source_url = {sql(SOURCES['FOREIGN_LANGUAGE_1'])} WHERE code = 'FOREIGN_LANGUAGE_1' AND grade BETWEEN 6 AND 9;\n" if code == "FOREIGN_LANGUAGE_1" else "")
        + "WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes, source_url) AS (\n"
        + "  VALUES\n" + ",\n".join(rows) + "\n)\n"
        + "INSERT INTO curriculum_topics (\n"
        + "  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,\n"
        + "  order_index, curriculum_version, source_url, review_status\n"
        + ")\n"
        + "SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,\n"
        + "  seed.estimated_minutes, NULL, seed.order_index,\n"
        + f"  {sql(version)}, seed.source_url, 'verified'\n"
        + "FROM seed JOIN subjects subject ON subject.grade = seed.grade AND subject.code = " + sql(code) + "\n"
        + "WHERE NOT EXISTS (\n"
        + "  SELECT 1 FROM curriculum_topics existing\n"
        + "  WHERE existing.id = seed.id\n"
        + "     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)\n"
        + ");\n"
    )
    (ROOT / "backend" / "migrations" / FILENAMES[code]).write_text(content, encoding="utf-8")
