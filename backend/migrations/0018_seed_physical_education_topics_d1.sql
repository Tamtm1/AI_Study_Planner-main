-- Reviewed broad learning units for PHYSICAL_EDUCATION, grades 6–9; paraphrased from the MoET subject program.
-- Primary program: https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf
-- Minutes and order are planner estimates; semester is intentionally unset.
-- School-selected sports, art materials and technology modules are not prescribed by this seed.
WITH seed(id, grade, order_index, title, learning_objective, estimated_minutes, source_url) AS (
  VALUES
    ('5379e875-251c-545f-8026-e04f2c4612a8', 6, 1, 'Chăm sóc sức khỏe và an toàn tập luyện', 'Nêu cách vệ sinh, khởi động và phòng tránh chấn thương khi vận động.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('c8ed2740-27d3-58e6-9bfc-6fa14828524b', 6, 2, 'Chạy cự li ngắn và trung bình', 'Mô tả động tác cơ bản, tập theo hướng dẫn và theo dõi sự tiến bộ an toàn.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('fecae8e6-1a1c-538d-badc-810d6cceea89', 6, 3, 'Ném bóng và phối hợp vận động', 'Nhận biết kĩ thuật ném bóng, phối hợp tay chân và quy tắc an toàn.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('16f6b352-589b-5ebd-aa4a-bbcbae0b6abd', 6, 4, 'Bài thể dục liên hoàn', 'Ghi nhớ thứ tự động tác và luyện tập đúng nhịp theo điều kiện thể lực.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('6aec3429-3227-5e30-9b48-886b9d84267e', 7, 1, 'Vệ sinh và phương pháp tự tập luyện', 'Lập thói quen khởi động, hồi phục, vệ sinh và theo dõi sức khỏe khi tập.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('e06bb0dd-d200-5dad-b0b0-fa7d69734ddd', 7, 2, 'Chạy cự li ngắn và phát triển sức nhanh', 'Nhận biết kĩ thuật chạy, thực hành an toàn và đánh giá tiến bộ cá nhân.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('e1cfe277-925f-5621-a462-ebf01f25ba9f', 7, 3, 'Chạy cự li trung bình và sức bền', 'Lựa chọn nhịp vận động phù hợp và giải thích cách phòng quá sức.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('4004b5d7-d41d-5cce-a9a7-b57c9b731e3c', 7, 4, 'Nhảy xa kiểu ngồi và bài thể dục liên hoàn', 'Thực hiện các giai đoạn nhảy xa kiểu ngồi và bài thể dục liên hoàn theo hướng dẫn.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('c2974776-1ad0-5357-b571-cc3a385d8a90', 8, 1, 'Sức khỏe, tự tập và phòng chấn thương', 'Chọn cường độ tập phù hợp, nhận diện dấu hiệu cần nghỉ và thực hiện an toàn.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('e595358b-1a21-5716-9152-ddfedad2fb54', 8, 2, 'Chạy cự li ngắn và sức nhanh', 'Phân tích các giai đoạn chạy và điều chỉnh kĩ thuật theo phản hồi.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('de99c34b-618d-5a27-96fa-f27b58170f1a', 8, 3, 'Chạy cự li trung bình và sức bền', 'Lập nhịp chạy, theo dõi khả năng gắng sức và hồi phục.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('23c30916-c27c-5b6e-9a3e-d25546313a7c', 8, 4, 'Nhảy cao kiểu bước qua và thể dục nhịp điệu', 'Thực hiện động tác nhảy cao kiểu bước qua và bài thể dục nhịp điệu theo hướng dẫn.', 150, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('578b3d82-9168-5bd1-857f-34de3a0dd751', 9, 1, 'Kế hoạch rèn luyện sức khỏe', 'Tự đánh giá thể lực, chọn mục tiêu tập luyện phù hợp và phòng chấn thương.', 90, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('62e875a7-a314-5a5c-ba23-4c04fe39e1c7', 9, 2, 'Chạy cự li ngắn và sức nhanh', 'Ôn, điều chỉnh kĩ thuật chạy và so sánh tiến bộ theo mục tiêu cá nhân.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('bd1a2259-c1a6-5d46-a4b2-787961af5f74', 9, 3, 'Chạy cự li trung bình và sức bền', 'Vận dụng chiến lược phân phối sức, hồi phục và tập luyện an toàn.', 120, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf'),
    ('c8f51b38-29a9-553e-8ce7-ce6225f38552', 9, 4, 'Nhảy cao kiểu nằm nghiêng và thể dục nhịp điệu', 'Thực hiện các giai đoạn nhảy cao kiểu nằm nghiêng và bài thể dục nhịp điệu theo hướng dẫn.', 150, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf')
)
INSERT INTO curriculum_topics (
  id, grade, subject_id, title, learning_objective, estimated_minutes, semester,
  order_index, curriculum_version, source_url, review_status
)
SELECT seed.id, seed.grade, subject.id, seed.title, seed.learning_objective,
  seed.estimated_minutes, NULL, seed.order_index,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', seed.source_url, 'verified'
FROM seed JOIN subjects subject ON subject.grade = seed.grade AND subject.code = 'PHYSICAL_EDUCATION'
WHERE NOT EXISTS (
  SELECT 1 FROM curriculum_topics existing
  WHERE existing.id = seed.id
     OR (existing.grade = seed.grade AND existing.subject_id = subject.id AND existing.title = seed.title)
);
