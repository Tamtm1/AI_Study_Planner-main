# Thuật toán tham khảo cũ

`scheduler.py` là bản thử OR-Tools trước khi triển khai D1. Không được router/service import và chưa đầy đủ ràng buộc ngày/nghỉ. Đã chuyển ra khỏi `app/` và bỏ dependency OR-Tools ngày 04/10/2026.

Planner chạy thật nằm tại `app/services/planner/`, dùng `greedy-topics-v6` và validator. Tiến độ/ngày ôn được cập nhật nguyên tử ở Worker bằng `confidence-v1`.

`app/ai/spaced_repetition.py` và `tests/unit/test_sm2.py` giữ công thức SM-2 tham khảo có kiểm thử; chúng không tham gia luồng tạo kế hoạch D1. Models/repositories SQLAlchemy chỉ phục vụ nhánh SQLite legacy và các integration test trong bộ nhớ. Schema chạy thật là `backend/migrations/`; không dùng `Base.metadata.create_all()` để thay đổi D1.
