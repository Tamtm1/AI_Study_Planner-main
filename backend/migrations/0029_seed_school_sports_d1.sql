-- Optional school sports; summaries supplement supervised lessons, not a prescribed training load.
WITH seed(id, code, name, reference) AS (VALUES
    ('a979015c-7a5c-519c-bd13-7f70a44624f0', 'ATHLETICS', 'Điền kinh', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('0daf64c8-6e5f-58d3-9335-a0af734dab25', 'GYMNASTICS', 'Thể dục', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('6c855f57-9c5f-54f4-8c94-df62b6deee91', 'SWIMMING', 'Bơi', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('979e2e74-2e7e-554b-b907-4d410bbe0931', 'FOOTBALL', 'Bóng đá', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('5227b584-34a2-5243-8f18-3600f12735c4', 'VOLLEYBALL', 'Bóng chuyền', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('3935eaa1-4dc0-5dd5-8a80-4fc30a289c5d', 'BASKETBALL', 'Bóng rổ', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('af25bb11-fd4e-5e62-8142-1bbf947c29be', 'BADMINTON', 'Cầu lông', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('ab93d9d8-cf33-5b13-988f-ac698c2a689d', 'SHUTTLECOCK', 'Đá cầu', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('9fcf9eb6-4fa1-565d-8502-1857e6a510a6', 'TABLE_TENNIS', 'Bóng bàn', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('fb459e11-9f6e-55de-a9c9-33d977d56db0', 'MARTIAL_ARTS', 'Võ theo chương trình trường', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('e1cae294-4f80-5cd0-8c39-65d666203647', 'SPORTS_DANCE', 'Khiêu vũ thể thao', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14'),
    ('33c1ff93-9164-5b0c-be26-9b81aa9d4f0f', 'AEROBICS', 'Thể dục nhịp điệu', 'TT32, Giáo dục thể chất, mục V, lớp 6, thể thao tự chọn; PDF trang 13–14')
)
INSERT INTO curriculum_variants(id, subject_id, code, name, source_url, source_reference)
SELECT seed.id, s.id, seed.code, seed.name, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', seed.reference
FROM seed JOIN subjects s ON s.grade=6 AND s.code='PHYSICAL_EDUCATION'
WHERE NOT EXISTS (SELECT 1 FROM curriculum_variants v WHERE v.id=seed.id);
WITH seed(id, variant_id, ordering, title, objective) AS (VALUES
    ('931761f3-44b1-5e24-a717-1cc13acea325', 'a979015c-7a5c-519c-bd13-7f70a44624f0', '100', 'Điền kinh: kiến thức và điều luật', 'Ôn điều luật cơ bản của điền kinh theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c80a6594-ff4a-5b20-86ed-f40bc3b90e4c', 'a979015c-7a5c-519c-bd13-7f70a44624f0', '101', 'Điền kinh: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong điền kinh theo nội dung trường đang dạy.'),
    ('d19919a1-f452-56c4-b755-9d08e7bd291f', '0daf64c8-6e5f-58d3-9335-a0af734dab25', '102', 'Thể dục: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('a39fedbb-2d48-5221-9c7c-34a83dfd69bf', '0daf64c8-6e5f-58d3-9335-a0af734dab25', '103', 'Thể dục: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục theo nội dung trường đang dạy.'),
    ('69675cd6-d77b-55e2-a9a5-5d810b1ab4bf', '6c855f57-9c5f-54f4-8c94-df62b6deee91', '104', 'Bơi: kiến thức và điều luật', 'Ôn điều luật cơ bản của bơi theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('921d12dc-e12e-5d7d-89b2-e2e7c846ae82', '6c855f57-9c5f-54f4-8c94-df62b6deee91', '105', 'Bơi: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bơi theo nội dung trường đang dạy.'),
    ('50d2631b-1083-589f-a7a0-b2c142b7f51b', '979e2e74-2e7e-554b-b907-4d410bbe0931', '106', 'Bóng đá: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng đá theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('5cdeee74-533c-5cc7-a54e-aa49d05b734b', '979e2e74-2e7e-554b-b907-4d410bbe0931', '107', 'Bóng đá: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng đá theo nội dung trường đang dạy.'),
    ('e1c4bec5-1151-5176-9475-2756671bd16e', '5227b584-34a2-5243-8f18-3600f12735c4', '108', 'Bóng chuyền: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng chuyền theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('391ed90e-cef9-5863-a1c6-992809cf35f8', '5227b584-34a2-5243-8f18-3600f12735c4', '109', 'Bóng chuyền: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng chuyền theo nội dung trường đang dạy.'),
    ('db7a269b-a694-5f52-8e82-479784604dbe', '3935eaa1-4dc0-5dd5-8a80-4fc30a289c5d', '110', 'Bóng rổ: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng rổ theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c6fbc2ec-a4b2-551d-b5d7-bbeeae6a2bb8', '3935eaa1-4dc0-5dd5-8a80-4fc30a289c5d', '111', 'Bóng rổ: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng rổ theo nội dung trường đang dạy.'),
    ('baefb2b3-baba-5efd-bc74-5055e044318d', 'af25bb11-fd4e-5e62-8142-1bbf947c29be', '112', 'Cầu lông: kiến thức và điều luật', 'Ôn điều luật cơ bản của cầu lông theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('98725722-b1f4-56e8-8469-0bf92f20a40f', 'af25bb11-fd4e-5e62-8142-1bbf947c29be', '113', 'Cầu lông: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong cầu lông theo nội dung trường đang dạy.'),
    ('907fcf6e-684f-5b84-9d3f-b3275b041418', 'ab93d9d8-cf33-5b13-988f-ac698c2a689d', '114', 'Đá cầu: kiến thức và điều luật', 'Ôn điều luật cơ bản của đá cầu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c8e2b3ec-96f2-5286-b799-f0fb9c8d1c67', 'ab93d9d8-cf33-5b13-988f-ac698c2a689d', '115', 'Đá cầu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong đá cầu theo nội dung trường đang dạy.'),
    ('2e29d0a1-a7e3-5827-b5fb-69895b32b924', '9fcf9eb6-4fa1-565d-8502-1857e6a510a6', '116', 'Bóng bàn: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng bàn theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('f0269e7b-187e-5fa3-9f92-d125e946facc', '9fcf9eb6-4fa1-565d-8502-1857e6a510a6', '117', 'Bóng bàn: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng bàn theo nội dung trường đang dạy.'),
    ('afaa8568-9028-5c70-a644-30251d058dd8', 'fb459e11-9f6e-55de-a9c9-33d977d56db0', '118', 'Võ theo chương trình trường: kiến thức và điều luật', 'Ôn điều luật cơ bản của võ theo chương trình trường theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('6aa65d75-41a4-5862-868a-3a2871887f89', 'fb459e11-9f6e-55de-a9c9-33d977d56db0', '119', 'Võ theo chương trình trường: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong võ theo chương trình trường theo nội dung trường đang dạy.'),
    ('0ff6d75f-5c84-534c-9c3b-9039135400f7', 'e1cae294-4f80-5cd0-8c39-65d666203647', '120', 'Khiêu vũ thể thao: kiến thức và điều luật', 'Ôn điều luật cơ bản của khiêu vũ thể thao theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('f058304c-af33-5192-a9e9-fff179bdb7e5', 'e1cae294-4f80-5cd0-8c39-65d666203647', '121', 'Khiêu vũ thể thao: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong khiêu vũ thể thao theo nội dung trường đang dạy.'),
    ('18cc3233-8c7c-5ea6-9f35-5d90573319b4', '33c1ff93-9164-5b0c-be26-9b81aa9d4f0f', '122', 'Thể dục nhịp điệu: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục nhịp điệu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c309c0c6-6f27-58c0-9982-3d731d58f40f', '33c1ff93-9164-5b0c-be26-9b81aa9d4f0f', '123', 'Thể dục nhịp điệu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục nhịp điệu theo nội dung trường đang dạy.')
)
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status,
  curriculum_variant_id, source_reference, source_reviewed_on)
SELECT seed.id, 6, v.subject_id, seed.title, seed.objective, 90, seed.ordering,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', v.source_url, 'verified', v.id, v.source_reference, '2026-10-04'
FROM seed JOIN curriculum_variants v ON v.id=seed.variant_id
WHERE NOT EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.id=seed.id);

WITH seed(id, code, name, reference) AS (VALUES
    ('e60acb64-c14c-5e0f-9d70-ce3d8b349925', 'ATHLETICS', 'Điền kinh', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('f133ab5c-cd52-5d3b-9131-1720a8e6d011', 'GYMNASTICS', 'Thể dục', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('6a264ece-b618-5ebd-9e07-b1b552eae07c', 'SWIMMING', 'Bơi', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('6dde455a-5d9f-54e3-92f9-148265a37c96', 'FOOTBALL', 'Bóng đá', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('4709388c-5b53-5cb9-af86-9ee7fce5a9c5', 'VOLLEYBALL', 'Bóng chuyền', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('7ffdcf89-c3fd-5542-940b-63e88fc573a3', 'BASKETBALL', 'Bóng rổ', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('ad950a46-1bde-578c-9d91-7a304a18a13d', 'BADMINTON', 'Cầu lông', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('7fa5098c-5e44-5935-8471-6ada8f368e66', 'SHUTTLECOCK', 'Đá cầu', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('83c9962d-e288-5aa2-b76d-b4851de0de6f', 'TABLE_TENNIS', 'Bóng bàn', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('2236f8e6-103d-5e11-a7c2-7e16c516062c', 'MARTIAL_ARTS', 'Võ theo chương trình trường', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('7d64da45-a163-5fcf-8098-a4e2bcdeae0d', 'SPORTS_DANCE', 'Khiêu vũ thể thao', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16'),
    ('51f81763-a634-5871-938b-3f1ccd6d05aa', 'AEROBICS', 'Thể dục nhịp điệu', 'TT32, Giáo dục thể chất, mục V, lớp 7, thể thao tự chọn; PDF trang 15–16')
)
INSERT INTO curriculum_variants(id, subject_id, code, name, source_url, source_reference)
SELECT seed.id, s.id, seed.code, seed.name, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', seed.reference
FROM seed JOIN subjects s ON s.grade=7 AND s.code='PHYSICAL_EDUCATION'
WHERE NOT EXISTS (SELECT 1 FROM curriculum_variants v WHERE v.id=seed.id);
WITH seed(id, variant_id, ordering, title, objective) AS (VALUES
    ('4306612e-0b65-5b50-bf4a-9230cc4617ec', 'e60acb64-c14c-5e0f-9d70-ce3d8b349925', '100', 'Điền kinh: kiến thức và điều luật', 'Ôn điều luật cơ bản của điền kinh theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('f11cf503-9d41-5cd0-b0c3-586731a925e9', 'e60acb64-c14c-5e0f-9d70-ce3d8b349925', '101', 'Điền kinh: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong điền kinh theo nội dung trường đang dạy.'),
    ('23fbceaa-9d71-5d25-a661-7506222e21ad', 'f133ab5c-cd52-5d3b-9131-1720a8e6d011', '102', 'Thể dục: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('6b3ba8f4-c5d9-5862-b57b-fa2f9a6e4d52', 'f133ab5c-cd52-5d3b-9131-1720a8e6d011', '103', 'Thể dục: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục theo nội dung trường đang dạy.'),
    ('c8a3645d-62df-538e-a857-f6d02d692570', '6a264ece-b618-5ebd-9e07-b1b552eae07c', '104', 'Bơi: kiến thức và điều luật', 'Ôn điều luật cơ bản của bơi theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('2c1f4ed0-0d93-5e15-bc35-524cfc843522', '6a264ece-b618-5ebd-9e07-b1b552eae07c', '105', 'Bơi: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bơi theo nội dung trường đang dạy.'),
    ('13948f4f-2181-5cba-b1be-24879f49995d', '6dde455a-5d9f-54e3-92f9-148265a37c96', '106', 'Bóng đá: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng đá theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('d6adf753-f4cb-5489-a4c6-eb16eb99dc87', '6dde455a-5d9f-54e3-92f9-148265a37c96', '107', 'Bóng đá: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng đá theo nội dung trường đang dạy.'),
    ('dcdbd92b-7e54-5c4c-9dac-390b22ab4afc', '4709388c-5b53-5cb9-af86-9ee7fce5a9c5', '108', 'Bóng chuyền: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng chuyền theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('d10e3def-72eb-5a7e-ae37-a841683a8739', '4709388c-5b53-5cb9-af86-9ee7fce5a9c5', '109', 'Bóng chuyền: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng chuyền theo nội dung trường đang dạy.'),
    ('accf6352-0289-5792-9fac-ec6e03bfdf6b', '7ffdcf89-c3fd-5542-940b-63e88fc573a3', '110', 'Bóng rổ: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng rổ theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('e0a3ba75-77b4-54f1-9fef-c09915b8ef74', '7ffdcf89-c3fd-5542-940b-63e88fc573a3', '111', 'Bóng rổ: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng rổ theo nội dung trường đang dạy.'),
    ('f3d0838a-ad1a-51e7-b564-f1162c22565a', 'ad950a46-1bde-578c-9d91-7a304a18a13d', '112', 'Cầu lông: kiến thức và điều luật', 'Ôn điều luật cơ bản của cầu lông theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('184ae001-21da-5371-a526-7996d2925bcc', 'ad950a46-1bde-578c-9d91-7a304a18a13d', '113', 'Cầu lông: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong cầu lông theo nội dung trường đang dạy.'),
    ('dbd9820c-54bd-5b1f-99a0-fb95a1422f0c', '7fa5098c-5e44-5935-8471-6ada8f368e66', '114', 'Đá cầu: kiến thức và điều luật', 'Ôn điều luật cơ bản của đá cầu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('fea1153b-5d18-5807-88a2-d4e521572a02', '7fa5098c-5e44-5935-8471-6ada8f368e66', '115', 'Đá cầu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong đá cầu theo nội dung trường đang dạy.'),
    ('312e7c44-f458-52f1-9be0-daf95a28adc5', '83c9962d-e288-5aa2-b76d-b4851de0de6f', '116', 'Bóng bàn: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng bàn theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('fbea861e-ce68-5653-b2d2-3c9181e5d082', '83c9962d-e288-5aa2-b76d-b4851de0de6f', '117', 'Bóng bàn: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng bàn theo nội dung trường đang dạy.'),
    ('e93f83ee-3529-53a4-b1a5-04b4b1ad252f', '2236f8e6-103d-5e11-a7c2-7e16c516062c', '118', 'Võ theo chương trình trường: kiến thức và điều luật', 'Ôn điều luật cơ bản của võ theo chương trình trường theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('21d331d8-b023-5f84-8e0f-efafe4451042', '2236f8e6-103d-5e11-a7c2-7e16c516062c', '119', 'Võ theo chương trình trường: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong võ theo chương trình trường theo nội dung trường đang dạy.'),
    ('222addae-ee54-5965-b7ba-a6ccc12099da', '7d64da45-a163-5fcf-8098-a4e2bcdeae0d', '120', 'Khiêu vũ thể thao: kiến thức và điều luật', 'Ôn điều luật cơ bản của khiêu vũ thể thao theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('44b37f8f-dbcf-5cad-95e9-34f65b42797d', '7d64da45-a163-5fcf-8098-a4e2bcdeae0d', '121', 'Khiêu vũ thể thao: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong khiêu vũ thể thao theo nội dung trường đang dạy.'),
    ('2084ab40-860c-54c2-bd19-a58ec6d9d3c9', '51f81763-a634-5871-938b-3f1ccd6d05aa', '122', 'Thể dục nhịp điệu: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục nhịp điệu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('3536ad5e-0ac7-5cda-9391-f8fad74ab96d', '51f81763-a634-5871-938b-3f1ccd6d05aa', '123', 'Thể dục nhịp điệu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục nhịp điệu theo nội dung trường đang dạy.')
)
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status,
  curriculum_variant_id, source_reference, source_reviewed_on)
SELECT seed.id, 7, v.subject_id, seed.title, seed.objective, 90, seed.ordering,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', v.source_url, 'verified', v.id, v.source_reference, '2026-10-04'
FROM seed JOIN curriculum_variants v ON v.id=seed.variant_id
WHERE NOT EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.id=seed.id);

WITH seed(id, code, name, reference) AS (VALUES
    ('09fddda4-75a1-5afa-af88-cda9f3bcdd8e', 'ATHLETICS', 'Điền kinh', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('aa158764-0952-5fb2-92d2-d9c012d56c31', 'GYMNASTICS', 'Thể dục', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('f7abdba5-a265-56d7-9c7b-da75927f5e2a', 'SWIMMING', 'Bơi', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('c7ac7e06-5596-592c-a72f-b7768853cba6', 'FOOTBALL', 'Bóng đá', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('80a1ec1d-4553-5f17-8874-f7e6bb1dfe67', 'VOLLEYBALL', 'Bóng chuyền', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('a5b96ed0-a7c7-59f5-b7ce-92d44b752ad9', 'BASKETBALL', 'Bóng rổ', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('dc3f12f7-1fb7-51d9-8a10-128d94df0b7b', 'BADMINTON', 'Cầu lông', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('010baa63-fbc4-5256-91fe-f0e548a68a77', 'SHUTTLECOCK', 'Đá cầu', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('c967186f-206c-5b1e-8136-77609107e189', 'TABLE_TENNIS', 'Bóng bàn', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('c9947231-e9f9-5174-9261-936653e8ed0d', 'MARTIAL_ARTS', 'Võ theo chương trình trường', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('38c2add8-c86e-537f-ada1-18cc081f1cad', 'SPORTS_DANCE', 'Khiêu vũ thể thao', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17'),
    ('d1b5beec-00f0-54d4-a1c2-da898e82e8b3', 'AEROBICS', 'Thể dục nhịp điệu', 'TT32, Giáo dục thể chất, mục V, lớp 8, thể thao tự chọn; PDF trang 16–17')
)
INSERT INTO curriculum_variants(id, subject_id, code, name, source_url, source_reference)
SELECT seed.id, s.id, seed.code, seed.name, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', seed.reference
FROM seed JOIN subjects s ON s.grade=8 AND s.code='PHYSICAL_EDUCATION'
WHERE NOT EXISTS (SELECT 1 FROM curriculum_variants v WHERE v.id=seed.id);
WITH seed(id, variant_id, ordering, title, objective) AS (VALUES
    ('e9e61bdd-f66d-5574-819f-a06be7151ca0', '09fddda4-75a1-5afa-af88-cda9f3bcdd8e', '100', 'Điền kinh: kiến thức và điều luật', 'Ôn điều luật cơ bản của điền kinh theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('3f089c38-3523-5e6d-b46b-675ae78845df', '09fddda4-75a1-5afa-af88-cda9f3bcdd8e', '101', 'Điền kinh: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong điền kinh theo nội dung trường đang dạy.'),
    ('d2fae118-d1e8-55fe-93a1-ebdfff871534', 'aa158764-0952-5fb2-92d2-d9c012d56c31', '102', 'Thể dục: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('7523128d-7e4b-5b33-bf54-ff2534b10b2d', 'aa158764-0952-5fb2-92d2-d9c012d56c31', '103', 'Thể dục: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục theo nội dung trường đang dạy.'),
    ('b59b1a51-5298-527c-a19e-dc4f0ec24db4', 'f7abdba5-a265-56d7-9c7b-da75927f5e2a', '104', 'Bơi: kiến thức và điều luật', 'Ôn điều luật cơ bản của bơi theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('74f60d2c-9064-5c50-bf88-86bc16177b77', 'f7abdba5-a265-56d7-9c7b-da75927f5e2a', '105', 'Bơi: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bơi theo nội dung trường đang dạy.'),
    ('79294b3d-ef51-5b59-8c60-fdca2a272feb', 'c7ac7e06-5596-592c-a72f-b7768853cba6', '106', 'Bóng đá: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng đá theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('8c04b16e-3e18-5367-b79e-560702b4893e', 'c7ac7e06-5596-592c-a72f-b7768853cba6', '107', 'Bóng đá: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng đá theo nội dung trường đang dạy.'),
    ('a9d9e691-abd8-5bd0-99d8-837170b934e8', '80a1ec1d-4553-5f17-8874-f7e6bb1dfe67', '108', 'Bóng chuyền: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng chuyền theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('be668149-5f4f-5e7e-9254-5fe9376fd9bf', '80a1ec1d-4553-5f17-8874-f7e6bb1dfe67', '109', 'Bóng chuyền: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng chuyền theo nội dung trường đang dạy.'),
    ('8c833dbd-2a5e-51dc-aa6e-a4679c71e6c0', 'a5b96ed0-a7c7-59f5-b7ce-92d44b752ad9', '110', 'Bóng rổ: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng rổ theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('84e145d5-1579-5ffa-b924-8c832ecc0952', 'a5b96ed0-a7c7-59f5-b7ce-92d44b752ad9', '111', 'Bóng rổ: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng rổ theo nội dung trường đang dạy.'),
    ('9928ed14-672e-5fca-8a0e-3f513d9c3339', 'dc3f12f7-1fb7-51d9-8a10-128d94df0b7b', '112', 'Cầu lông: kiến thức và điều luật', 'Ôn điều luật cơ bản của cầu lông theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('4d1b76de-6172-5462-afe4-bc92f869163b', 'dc3f12f7-1fb7-51d9-8a10-128d94df0b7b', '113', 'Cầu lông: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong cầu lông theo nội dung trường đang dạy.'),
    ('d80b982f-4eea-5b0d-8e6c-3579cddb4678', '010baa63-fbc4-5256-91fe-f0e548a68a77', '114', 'Đá cầu: kiến thức và điều luật', 'Ôn điều luật cơ bản của đá cầu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('b32b0fcf-3925-5166-9e97-792a10cb0fb0', '010baa63-fbc4-5256-91fe-f0e548a68a77', '115', 'Đá cầu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong đá cầu theo nội dung trường đang dạy.'),
    ('d936471d-1f13-5da0-8d71-8e0ef681a2cf', 'c967186f-206c-5b1e-8136-77609107e189', '116', 'Bóng bàn: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng bàn theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('12f1e1d1-83b5-5444-8b71-c6470c45719c', 'c967186f-206c-5b1e-8136-77609107e189', '117', 'Bóng bàn: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng bàn theo nội dung trường đang dạy.'),
    ('aa60ad6b-731d-5937-aa52-d76848cb4289', 'c9947231-e9f9-5174-9261-936653e8ed0d', '118', 'Võ theo chương trình trường: kiến thức và điều luật', 'Ôn điều luật cơ bản của võ theo chương trình trường theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('44960d76-2441-50dd-9c01-70549eea521d', 'c9947231-e9f9-5174-9261-936653e8ed0d', '119', 'Võ theo chương trình trường: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong võ theo chương trình trường theo nội dung trường đang dạy.'),
    ('be4d2eb6-65bc-57b0-b8a7-275164640c40', '38c2add8-c86e-537f-ada1-18cc081f1cad', '120', 'Khiêu vũ thể thao: kiến thức và điều luật', 'Ôn điều luật cơ bản của khiêu vũ thể thao theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('d1853e21-5146-5611-a9a6-0f1deb64f3c2', '38c2add8-c86e-537f-ada1-18cc081f1cad', '121', 'Khiêu vũ thể thao: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong khiêu vũ thể thao theo nội dung trường đang dạy.'),
    ('775f9599-213d-523a-8b1c-900cae983a15', 'd1b5beec-00f0-54d4-a1c2-da898e82e8b3', '122', 'Thể dục nhịp điệu: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục nhịp điệu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('a03da22d-e365-5646-9e76-644f3c46cbd2', 'd1b5beec-00f0-54d4-a1c2-da898e82e8b3', '123', 'Thể dục nhịp điệu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục nhịp điệu theo nội dung trường đang dạy.')
)
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status,
  curriculum_variant_id, source_reference, source_reviewed_on)
SELECT seed.id, 8, v.subject_id, seed.title, seed.objective, 90, seed.ordering,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', v.source_url, 'verified', v.id, v.source_reference, '2026-10-04'
FROM seed JOIN curriculum_variants v ON v.id=seed.variant_id
WHERE NOT EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.id=seed.id);

WITH seed(id, code, name, reference) AS (VALUES
    ('ab7c1a62-5643-5c4d-ac08-b8b43b3343b8', 'ATHLETICS', 'Điền kinh', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('69e485ae-cd5c-574a-a62b-5853b666b5a3', 'GYMNASTICS', 'Thể dục', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('f038f8c3-1c47-5735-91a7-f6c2af0fedf6', 'SWIMMING', 'Bơi', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('3b143984-b610-528f-a6c3-924589f9711c', 'FOOTBALL', 'Bóng đá', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('0aab7d58-3513-5d5a-9f18-63491df5882a', 'VOLLEYBALL', 'Bóng chuyền', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('4ee9159b-852d-5cd8-9216-77f0282d0f02', 'BASKETBALL', 'Bóng rổ', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('74563d3d-9279-521c-a06d-5842ccea3e84', 'BADMINTON', 'Cầu lông', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('a185d24f-a8a3-5e68-b1e2-012fa01a02ed', 'SHUTTLECOCK', 'Đá cầu', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('ee5cd222-2a77-585c-8c92-dc9024d0336d', 'TABLE_TENNIS', 'Bóng bàn', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('d82d9093-23f2-5266-a801-badedc08a104', 'MARTIAL_ARTS', 'Võ theo chương trình trường', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('b6fe35dc-58fb-5e0c-b6e9-84aa1ade87b5', 'SPORTS_DANCE', 'Khiêu vũ thể thao', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19'),
    ('707cb3fe-ab6a-5f50-a95e-d90b319f5a82', 'AEROBICS', 'Thể dục nhịp điệu', 'TT32, Giáo dục thể chất, mục V, lớp 9, thể thao tự chọn; PDF trang 18–19')
)
INSERT INTO curriculum_variants(id, subject_id, code, name, source_url, source_reference)
SELECT seed.id, s.id, seed.code, seed.name, 'https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf', seed.reference
FROM seed JOIN subjects s ON s.grade=9 AND s.code='PHYSICAL_EDUCATION'
WHERE NOT EXISTS (SELECT 1 FROM curriculum_variants v WHERE v.id=seed.id);
WITH seed(id, variant_id, ordering, title, objective) AS (VALUES
    ('bdfe292e-d1d5-5e1d-8ed1-596c60b277b1', 'ab7c1a62-5643-5c4d-ac08-b8b43b3343b8', '100', 'Điền kinh: kiến thức và điều luật', 'Ôn điều luật cơ bản của điền kinh theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('a61c769f-2a51-5ab1-93bc-b0cf006ed1d4', 'ab7c1a62-5643-5c4d-ac08-b8b43b3343b8', '101', 'Điền kinh: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong điền kinh theo nội dung trường đang dạy.'),
    ('627f44d1-2c98-59c1-a5c9-f27876404e8f', '69e485ae-cd5c-574a-a62b-5853b666b5a3', '102', 'Thể dục: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('2aefcc98-1cc9-5bf0-be40-c1ba319d643d', '69e485ae-cd5c-574a-a62b-5853b666b5a3', '103', 'Thể dục: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục theo nội dung trường đang dạy.'),
    ('50c205e2-b788-5ba6-a0da-99eefdce0da1', 'f038f8c3-1c47-5735-91a7-f6c2af0fedf6', '104', 'Bơi: kiến thức và điều luật', 'Ôn điều luật cơ bản của bơi theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('e9febe31-0cce-536c-a4ae-699d9e58820a', 'f038f8c3-1c47-5735-91a7-f6c2af0fedf6', '105', 'Bơi: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bơi theo nội dung trường đang dạy.'),
    ('64d4dc72-45a7-5637-a18a-0b129bccf47d', '3b143984-b610-528f-a6c3-924589f9711c', '106', 'Bóng đá: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng đá theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('3d3aa875-5587-5838-ba8e-56359b472e09', '3b143984-b610-528f-a6c3-924589f9711c', '107', 'Bóng đá: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng đá theo nội dung trường đang dạy.'),
    ('45ee7f3c-c614-5390-b5b2-e13970c8a384', '0aab7d58-3513-5d5a-9f18-63491df5882a', '108', 'Bóng chuyền: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng chuyền theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c005be08-4b03-5a5f-a8bd-ca3a074d58d7', '0aab7d58-3513-5d5a-9f18-63491df5882a', '109', 'Bóng chuyền: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng chuyền theo nội dung trường đang dạy.'),
    ('b7477367-4786-5f1b-a697-76557b22432d', '4ee9159b-852d-5cd8-9216-77f0282d0f02', '110', 'Bóng rổ: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng rổ theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c16b1603-ff69-5912-a017-461729e0b0ce', '4ee9159b-852d-5cd8-9216-77f0282d0f02', '111', 'Bóng rổ: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng rổ theo nội dung trường đang dạy.'),
    ('2eb11d26-9c98-5f1c-b85c-52720fa543f7', '74563d3d-9279-521c-a06d-5842ccea3e84', '112', 'Cầu lông: kiến thức và điều luật', 'Ôn điều luật cơ bản của cầu lông theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('c69a7eb0-6d7a-51ff-9b82-76ec2ca5bf08', '74563d3d-9279-521c-a06d-5842ccea3e84', '113', 'Cầu lông: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong cầu lông theo nội dung trường đang dạy.'),
    ('bcf3b96c-fc08-5d45-b664-a52c6418a5f5', 'a185d24f-a8a3-5e68-b1e2-012fa01a02ed', '114', 'Đá cầu: kiến thức và điều luật', 'Ôn điều luật cơ bản của đá cầu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('ca28b169-ead5-51fa-8422-68d3c5c99536', 'a185d24f-a8a3-5e68-b1e2-012fa01a02ed', '115', 'Đá cầu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong đá cầu theo nội dung trường đang dạy.'),
    ('f123ecf1-65bf-5358-b7cb-6adc2e2facb8', 'ee5cd222-2a77-585c-8c92-dc9024d0336d', '116', 'Bóng bàn: kiến thức và điều luật', 'Ôn điều luật cơ bản của bóng bàn theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('4068928b-f304-58d9-b90e-ac0fc60e47d4', 'ee5cd222-2a77-585c-8c92-dc9024d0336d', '117', 'Bóng bàn: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong bóng bàn theo nội dung trường đang dạy.'),
    ('43a13459-fd32-5488-a003-6e632164f651', 'd82d9093-23f2-5266-a801-badedc08a104', '118', 'Võ theo chương trình trường: kiến thức và điều luật', 'Ôn điều luật cơ bản của võ theo chương trình trường theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('4a629027-8217-5072-80b2-18fbf43209cd', 'd82d9093-23f2-5266-a801-badedc08a104', '119', 'Võ theo chương trình trường: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong võ theo chương trình trường theo nội dung trường đang dạy.'),
    ('ac7f89e9-ff3f-5c56-8ac0-2cb3adb720d3', 'b6fe35dc-58fb-5e0c-b6e9-84aa1ade87b5', '120', 'Khiêu vũ thể thao: kiến thức và điều luật', 'Ôn điều luật cơ bản của khiêu vũ thể thao theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('67b1323b-26af-595d-8f40-92afc87f213a', 'b6fe35dc-58fb-5e0c-b6e9-84aa1ade87b5', '121', 'Khiêu vũ thể thao: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong khiêu vũ thể thao theo nội dung trường đang dạy.'),
    ('c73bab6d-0d17-5de6-abd2-15c4373768af', '707cb3fe-ab6a-5f50-a95e-d90b319f5a82', '122', 'Thể dục nhịp điệu: kiến thức và điều luật', 'Ôn điều luật cơ bản của thể dục nhịp điệu theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên.'),
    ('ae9641fe-275b-534d-b35d-91d71ca1d5f7', '707cb3fe-ab6a-5f50-a95e-d90b319f5a82', '123', 'Thể dục nhịp điệu: phối hợp và tự đánh giá', 'Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong thể dục nhịp điệu theo nội dung trường đang dạy.')
)
INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status,
  curriculum_variant_id, source_reference, source_reviewed_on)
SELECT seed.id, 9, v.subject_id, seed.title, seed.objective, 90, seed.ordering,
  'GDPT 2018 - TT 32/2018/TT-BGDĐT', v.source_url, 'verified', v.id, v.source_reference, '2026-10-04'
FROM seed JOIN curriculum_variants v ON v.id=seed.variant_id
WHERE NOT EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.id=seed.id);

