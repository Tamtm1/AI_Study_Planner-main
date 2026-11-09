# Kiểm thử đầy đủ luồng người dùng

Phạm vi đang nghiệm thu là D1 local; server triển khai sau. Chạy bằng một lệnh theo [LOCAL_GUIDE.md](LOCAL_GUIDE.md). Đăng nhập phụ huynh và học sinh ở hai profile/cửa sổ ẩn danh khác nhau. Chọn tuần bắt đầu Thứ Hai tương lai để không mất slot do thời điểm đã qua.

## 1. Phụ huynh và tài khoản học sinh

1. Đăng ký phụ huynh, reload trang, đăng xuất/đăng nhập lại. Phiên refresh hoạt động; mật khẩu sai có thông báo, không vào dashboard.
2. Thêm học sinh lớp 8, mở lại trang: hồ sơ vẫn còn. **Cấp tài khoản** bằng email riêng; học sinh không tự đăng ký trên trang phụ huynh.
3. Ở cửa sổ riêng, đăng nhập email học sinh: vào cổng học sinh. Không được tạo/sửa hồ sơ con, môn, goal hoặc kế hoạch.
4. Dashboard phụ huynh → **Đặt lại mật khẩu** của con đã được cấp tài khoản. Email giữ nguyên; mật khẩu cũ không đăng nhập mới được, mật khẩu mới đăng nhập được. Refresh session cũ bị thu hồi và access token cũ bị vô hiệu hóa ngay. Tài khoản học sinh không tự đặt lại mật khẩu qua API phụ huynh.
5. Phụ huynh thứ hai không xem/sửa được hồ sơ/kế hoạch/tiến độ của người thứ nhất. API từ chối truy cập chéo, không trả dữ liệu.

## 2. Môn, nhánh và mục tiêu

1. Thiết lập kế hoạch → Môn học: chọn Toán, Tiếng Anh, Tin học. Tin học 8 chọn **Xử lí ảnh**; hộp thoại Chủ đề có 7 Topic chung + 2 của nhánh ảnh, không có nhánh tài liệu/trình chiếu.
2. Giáo dục địa phương khóa chọn; không có lựa chọn mới Ngoại ngữ 2/Tiếng dân tộc. Có giải thích nguồn/phạm vi, không được Gemini tạo Topic thay thế.
3. Thêm mục tiêu chung 5 giờ/tuần, Toán 2 giờ và Tiếng Anh 1 giờ. Preview báo tổng 5 giờ, các mục tiêu môn nằm trong tổng. Đổi Toán 6 giờ khi tổng chung vẫn 5: báo mâu thuẫn; sửa lại để tiếp tục.
4. Với học sinh lớp 9 thử Công nghệ: có 15 mô đun, mỗi lần chọn một. Giáo dục thể chất mỗi lớp có 12 lựa chọn thể thao; chọn một thì planner chỉ thêm 2 Topic của môn đó.
5. Với mục tiêu chung 7 giờ, chọn **Hoàn thành mục tiêu** hoặc **Dừng mục tiêu**: trạng thái đổi và mục tiêu không còn dùng cho preview/kế hoạch mới. **Mở lại mục tiêu** thì preview dùng lại 7 giờ. Lịch và kết quả đã có không bị xóa; sửa nội dung không tự mở lại mục tiêu đã hoàn thành.

## 3. Lịch và giới hạn

1. Nhập giờ rảnh nhiều ngày (ví dụ Hai/Tư/Sáu 18:00–21:00), lịch trường/học thêm và giờ ăn nghỉ nằm trong các khung đó. Với lịch trường/học thêm, chọn **Môn liên quan trong kế hoạch** để planner tính tải học của đúng môn.
2. Giới hạn học: 120 phút/ngày, 30 phút/phiên, nghỉ 10 phút, liên tục 60 phút, phiên tối thiểu 15 phút; giờ ngủ 22:00–06:30.
3. Preview không xếp vào trường/học thêm/ăn/ngủ; không chồng phiên, không quá ngân sách ngày. Khung cùng loại chồng nhau bị từ chối. Thiếu môn hoặc giờ rảnh có thông báo phần cần thêm.
4. Giảm giờ rảnh để không đủ 5 giờ: vẫn có thể tạo phần hợp lệ, hiển thị thiếu giờ/lý do. Phân biệt giờ rảnh lý thuyết với phút/bài thực tế có thể xếp; preview và generate dùng chung bộ phân bổ. Cùng snapshot/thời điểm/catalog phải nhất quán; không coi mọi giờ rảnh đều có bài để xếp.
5. Đặt tối đa 1 phiên/ngày: preview chỉ được có 1 phiên hợp lệ mỗi ngày. Với ba môn có bài 20 phút, khung 18:00–19:30, nghỉ 10 phút, tối đa 3 phiên và mục tiêu 60 phút, phải xếp đủ 3 bài khi các bài đủ điều kiện tiên quyết.

## 4. Tạo kế hoạch và Gemini

1. Chọn Thứ Hai tương lai, tạo kế hoạch. Nếu có giờ rảnh nhiều ngày, phiên trải qua các ngày; Topic phù hợp lớp và nhánh, nghỉ/giới hạn giữ đúng. Với nhiều môn và đủ thời gian, môn yếu được ưu tiên nhưng có phiên cho môn khác; mục tiêu riêng vẫn được đáp ứng trước khi phân phần thời gian chung.
2. Refresh trang: kế hoạch đã lưu còn hiện; không tạo plan active trùng cùng tuần. Xem mục tiêu/phút đã xếp/phần thiếu và nhãn gợi ý.
3. Khi có key/quota và request hợp lệ, task ghi **Gợi ý AI** (`generated`). Thiếu key, lỗi hoặc hết quota thì **Gợi ý hệ thống** (`fallback`); lịch/môn/Topic giữ nguyên. Dashboard có gợi ý theo quy tắc riêng; Tutor nằm trong Study Player. `generated` chỉ mô tả gợi ý đó, không phải điểm AI hay bằng chứng toàn ứng dụng đã qua Gemini.
4. Tái tạo các phiên chưa bắt đầu sau khi đổi giờ/mục tiêu. Phiên đang học/hoàn thành giữ nguyên; retry cùng generation key không tạo trùng.

## 5. Học sinh và báo cáo

1. Chọn đúng tuần ở Kế hoạch học tập/Phiên học/Lịch tuần (Tuần sau nếu tạo cho tuần sau). Không có plan thì có trạng thái trống, không hiển thị dữ liệu mock.
2. Chọn **Mở phiên học** từ kế hoạch hoặc **Xem phiên học** từ lịch: giữ đúng tuần và tô nổi đúng phiên; reload vẫn đúng tuần. Bài tương tác mở Study Player: khởi động → đọc/đánh dấu nội dung → luyện tập → exit ticket → nhìn lại → nộp. Không thể nộp khi thiếu phần bắt buộc. Nội dung/đáp án được pin theo attempt, kết quả tự chấm chỉ hiện sau nộp. Task legacy chưa gắn bài mới dùng modal tự khai; kết quả legacy không thay đánh giá học thuật mới.
3. Gửi lại cùng event ID qua API: chỉ một lịch sử hoàn thành/một cập nhật tiến độ. Bỏ qua một phiên khác không tăng mastery.
4. Phụ huynh mở báo cáo, chọn đúng tuần kế hoạch (kể cả tuần sau nếu đang học sớm). Thấy số phiên hoàn thành, thời gian completion gốc, biểu đồ đủ 7 ngày và phản hồi. Luyện thêm có thời gian riêng trong Bằng chứng học tập, không giảm/ghi đè số phút task. Phiên bỏ qua/lỡ vẫn nằm trong tổng phiên/thời lượng báo cáo, không làm tỷ lệ hoàn thành tăng sai. Chuyển tuần trống phải thấy 0; tải lại giữ `?week=`, đổi học sinh giữ tuần được chọn. Mức nắm vững và chủ đề đến hạn ôn là số liệu hiện tại, có nhãn rõ.
5. Thử **Đồng hồ Pomodoro**: tập trung 25p, nghỉ ngắn 5p, nghỉ dài 15p; bắt đầu/tạm dừng/đặt lại. Đóng bảng vẫn tiếp tục đếm giờ, không tự ghi kết quả học.
6. Thử các trang trên desktop/mobile và cả sáng/tối; chữ/ô nhập đọc được, không tràn ngang, nút thao tác không bị khuất.

## 6. Lưu trữ, đổi nhánh/lớp và bảo toàn kết quả

1. Khi có phiên đang học, phụ huynh lưu trữ plan phải bị chặn. Học sinh hoàn thành hoặc bỏ qua rồi thử lại.
2. Lưu trữ: pending dừng, completed/skipped và tiến độ giữ nguyên. **Lịch sử kế hoạch → Xem kế hoạch** vẫn có kết quả, **Báo cáo tuần** mở đúng tuần cũ. Báo cáo giữ phiên đã hoàn thành/bỏ qua, loại phiên chờ đã hủy. Học sinh không tiếp tục được phiên đã dừng.
3. Đổi nhánh Tin học: nếu nhánh cũ còn phiên chưa xong thì bị chặn; sau archive thì đổi được. Danh mục/tiến độ hiện tại chỉ dùng nhánh mới; lịch sử cũ còn đọc được.
4. Xóa goal/môn cũ, lưu trữ kế hoạch chưa xong rồi đổi lớp. Không mất kết quả/lịch sử cũ; môn và plan mới dùng lớp mới.
5. Tạo plan khác trong cùng tuần sau archive: phút đã hoàn thành vẫn tính vào ngân sách và mục tiêu, không xếp vượt giới hạn.

## 7. Restart local



Dừng/mở lại Worker/API/frontend hoặc Compose mà không xóa volume. Hồ sơ, login, kế hoạch và tiến độ còn; `/ready` phải đạt trước khi nhận traffic. Thử sai secret/thiếu migration trên môi trường riêng: `/ready` trả 503 thay vì báo sẵn sàng.

## 7a. Dời lịch, bỏ lỡ và dữ liệu thay đổi đồng thời

1. Parent → Xem trước giờ học → Dời phiên. Dời một phiên chờ tới giờ rảnh khác trong cùng tuần: thời lượng không đổi, student nhìn thấy giờ mới sau tải lại. Chọn giờ trường/ngủ/ăn/nghỉ, chồng phiên, quá ngân sách ngày hoặc tuần khác phải bị từ chối và giữ lịch cũ.
2. Học sinh bắt đầu phiên thì không dời được. Khi parent đang tạo/tái tạo kế hoạch và student bắt đầu/hoàn thành hoặc parent khác sửa giới hạn, snapshot cũ phải trả 409. Phiên đang học giữ nguyên; tải lại rồi tái tạo mới được.
3. Để một phiên chờ qua giờ kết thúc rồi tải task/dashboard: thấy Bỏ lỡ. Nhấn Học bù → Hoàn thành: tăng tiến độ một lần. Bỏ lỡ/Bỏ qua không tự tăng tiến độ; history bỏ lỡ vẫn giữ khi học bù hoặc dời phiên.
4. Thử mất kết nối khi gửi kết quả. Hộp phản hồi không đóng trước khi nhận thành công; thử lại cùng thao tác không tạo history/progress lặp. Bộ Playwright có ca server đã lưu nhưng response bị bỏ; Worker có ca hai request đồng thời.
5. Chọn mức mục tiêu môn 2 rồi 5, tái tạo từ cùng dữ liệu tương ứng: ngưỡng 40%/100% ảnh hưởng chọn Topic và điểm ưu tiên. Topic đã đạt ngưỡng và có lịch ôn Chủ nhật không được xếp ôn từ Thứ Hai. Chưa có lịch sử phải hiển thị chưa học, không xem mastery là 0.

## 7b. Quên/đổi mật khẩu và nhiều tab

1. Parent → Hồ sơ tài khoản → đổi mật khẩu; mật khẩu hiện tại sai phải báo lỗi, mật khẩu mới trùng hoặc vượt 72 byte UTF-8 bị từ chối. Lưu đúng thì đăng xuất tất cả tab đang mở cùng browser; access/refresh cũ bị chặn ngay.
2. Đăng nhập → Quên mật khẩu. Parent đang hoạt động nhận `.eml` local trong `backend/.local/mail-outbox/`; email không tồn tại/inactive/student có cùng response, không tạo mail/link. Học sinh nhờ phụ huynh đặt lại tài khoản.
3. Mở link bằng trình đọc email: điền/xác nhận mật khẩu mới. Token được bỏ khỏi thanh địa chỉ, chỉ gửi trong body đặt lại; không xuất hiện ở log HTTP. Link dùng lại/hết hạn phải bị từ chối; mật khẩu cũ không đăng nhập được.
4. Reload hai tab cùng tài khoản đồng thời: cả hai vẫn đăng nhập nhờ refresh được điều phối. Đăng xuất hoặc đổi tài khoản ở một tab phải cập nhật tab còn lại. Dùng profile/ẩn danh riêng để test parent và student đồng thời.

Khi refresh gặp lỗi transport nhất thời, client nhả khóa rồi thử thêm đúng một lần. HTTP 401/403/429 hoặc hủy request không được tự retry. E2E cố ý ngắt request refresh của một tab để kiểm tra cả hai tab vẫn hoạt động sau hồi phục; cookie HttpOnly và điều kiện xác thực server giữ nguyên.

## 7c. Tự luận, luyện lại và thời gian tương tác

1. Chọn học sinh lớp 6, môn GDCD, giờ rảnh nhiều ngày và tạo kế hoạch mới. Học/nộp một bài có câu tự luận exit bắt buộc. Màn kết quả phải hiện **Chờ đánh giá tự luận**, tách điểm phần tự chấm, không hiển thị nó thành điểm toàn bài hoặc mastery đã confirmed.
2. Phụ huynh → **Giám sát & Báo cáo → Bằng chứng học tập → Chờ đánh giá · mọi tuần**. Mở **Đánh giá tự luận**, đọc bài/rubric. Chọn **Đề nghị luyện lại**, ghi nhận xét rõ; bài cũ vẫn còn và không tăng mastery.
3. Học sinh mở lại kết quả, đọc nhận xét, chọn **Luyện lại** trong cùng màn hình và nộp lượt mới. Không reload để né lỗi. Hai attempt có ID/biến thể/bài làm riêng; cùng request retry không tạo kết quả/evidence trùng.
4. Phụ huynh đánh giá lượt mới: nhập đầy đủ điểm từng tiêu chí, nhận xét, xác nhận. Bài ra khỏi hàng đợi, tổng điểm chỉ xuất hiện khi đủ rubric. Nguồn là phụ huynh/người hướng dẫn, trạng thái provisional. Xem lịch sử đánh giá để đối chiếu version và thời điểm.
5. Luyện thêm một lượt ngắn, hoặc bỏ lượt luyện đang mở: thời gian completion gốc và history không giảm; báo cáo attempt tách phần luyện thêm. Phụ huynh khác/học sinh không được gọi review thành công.
6. Đọc và tương tác vài phút: heartbeat gửi khoảng 30 giây/lần. Để yên trên 90 giây, chuyển tab nền/mất focus, thử offline rồi quay lại: thời gian không tăng vô hạn và không bù thời gian đã rời trang. Mở cùng attempt ở tab thứ hai: có cảnh báo khóa, không cộng thời gian/ghi đáp án đôi.
7. Chương trình học giải thích bài đang khóa và prerequisite còn thiếu. Nộp bài prerequisite nhưng còn chờ rubric không mở khóa. Đạt đủ evidence ≥70 theo unit/objective rồi kiểm tra lại catalog/kế hoạch mới.
8. Bài Nghệ thuật/Thể chất/Trải nghiệm chỉ có bằng chứng tham gia/phản tư, không có điểm học thuật hoặc tăng mastery chỉ vì được xác nhận đã làm.
9. Mở **Thống kê sử dụng và hỗ trợ học tập** trong báo cáo bằng chứng: số start/submit/review/hint/content error phải đến từ bản ghi thật. Lượt còn mở không tự gọi là bỏ học; thống kê Tutor có ghi rõ phạm vi toàn lịch sử.

Chi tiết API, công thức và các giới hạn metric tại [LEARNING_CONTRACT.md](LEARNING_CONTRACT.md). Bộ E2E `learning-review.spec.ts` chạy luồng 1–4 bằng API/D1 thật; `learning-player.spec.ts` có ca hai lượt nộp, mất response, keyboard, offline/multi-tab và clock giả.

## 8. Khi triển khai server sau này

Staging phải test qua Pages Function cùng origin, refresh cookie và Gemini thật/fallback. Ghi phiên bản code/migration, URL, ngày và kết quả từng bước. CI/container, backup/restore remote và cảnh báo phải có bằng chứng riêng; tham khảo [runbook](OPERATIONS_RUNBOOK.md).
