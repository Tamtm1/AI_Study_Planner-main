# Hoàn thiện local sau audit A1–A12

Cập nhật **18/10/2026**. Lint/unit/build và đủ năm cấu hình browser đã nghiệm thu lại trên Linux sau các sửa CI/modal; D1 load/restore và Docker Compose tham chiếu lượt 17/10. D1 và giao diện gốc khách hàng được giữ; dữ liệu nghiệm thu nằm riêng dưới `/tmp`, không deploy. Báo cáo hiện hành: [PROJECT_COMPLETION_REPORT.md](PROJECT_COMPLETION_REPORT.md).

| Mục | Sửa chính | Regression | Trạng thái |
|---|---|---|---|
| A1 | Event theo attempt/payload, queue mutation, retry mất response | Worker + browser hai lượt cùng màn hình/offline/conflict | Đã sửa; regression local qua |
| A2 | Review rubric phụ huynh, queue mọi tuần, retry/audit/provisional; normalizer objective cũ pending | Quyền/state/version/CAS/rollback/idempotency + UI hai vai trò | Đã sửa; regression local qua |
| A3 | Semantic hook trên bài tiếp theo thật | Parent planner đối chiếu đúng title | Đã sửa; regression local qua |
| A4 | Phân bổ duration thật, giữ constraints/fixed tasks | 3 bài/90 phút, 15/20/25/30, oracle 250 case | Đã sửa; Python qua |
| A5 | Preview/generate chung prepare_week, theoretical/feasible/revision | Cùng snapshot, giới hạn phiên/nội dung/prerequisite | Đã sửa; Python qua |
| A6 | Heartbeat/clock/lease/server cap; không làm mất focus khi autosave | 15 phút clock; browser 5 phút/idle/background/blur; Worker timing | Đã sửa; regression local qua |
| A7 | Completion gốc bất biến, phút từng attempt riêng | 30p + luyện ngắn/abandon, concurrency/history/report | Đã sửa; regression local qua |
| A8 | 32 prerequisite, validator/guard/evidence source, version additive | Scope/self/cycle, khóa/mở, v1→v2 import lặp | Đã sửa; Python/Worker qua |
| A9 | Exit bank 304/304 academic, ưu tiên chưa dùng và pin instance | 2.955 biến thể đúng/sai/biên/private keys + avoid-repeat/resume | Đã sửa; Python/Worker qua |
| A10 | Nhãn rule/Gemini/model/runtime đúng; analytics thật | Mock fallback/provider/quota; một live enrichment generated | Đã sửa; regression local qua |
| A11 | Showcase API/route/status/heading thật, no 404; Tutor/modal guard chung, tách test dài và chạy Linux trước push | Workspace/recovery/keyboard/showcase/review matrix | Đã sửa; ma trận Linux trên source cuối **90/90 qua**, năm lượt đủ 18 ca |
| A12 | SM-2 tham khảo ceiling/input/reference date | 6 × 2,4 → 15 và boundary | Đã sửa; Python qua |

## Cổng nghiệm thu

- [x] Python **164**, Worker **46** (thêm regression auth limit), frontend unit **9**; Ruff/oxlint/typecheck/build/actionlint qua trên source cuối trong Linux ngày 18/10.
- [x] D1 HTTP/load **572 checks**, upgrade/seed lặp/giữ bài cũ/FK.
- [x] D1 export/restore thật: schema/count/hash **51 bảng**, catalog 449/67.
- [x] Analytics không PII; regression keyboard/theme/responsive và rubric UI.
- [x] Docker Compose thật build/readiness, recreate/persistence và HTTP/load.
- [x] Ma trận cuối **90/90 E2E Linux qua**, năm lượt mới đủ 18 ca, mỗi lượt D1 riêng trên cùng source; tối đa hai container đồng thời, một worker/lượt, retries=0, skip=0. Giữ timeout 120 giây, assertion viewport/HTTP và dữ liệu thật. Test dài được tách thành luồng độc lập; form/modal chờ mở xong trước thao tác.
- [x] Lịch sử được giữ riêng: full suite sửa modal trước đó **75/75**; hai lượt điều hướng **5/5 + 15/15**. Những lượt này không thay hoặc cộng vào ma trận source cuối.
- [ ] VoiceOver/NVDA thủ công — chưa xác minh do quyền Accessibility.
- [ ] Hosted CI — log mới nhất được báo có 66 passed/10 skipped/4 failed; chưa chạy hosted trên source sửa cuối. Đã cấu hình năm job browser độc lập dùng cùng Dockerfile/runner với local. Deploy tiếp tục ngoài phạm vi.
- [x] Đã lưu [manifest Linux mới nhất](verification/ci-linux-20261018.json), **391 hash source và 10 artifact**; các bản ghi [17/10](verification/local-completion-20261017.json), [modal](verification/ci-dialogs-20261018.json) và [điều hướng](verification/ci-navigation-20261018.json) được giữ nguyên theo phiên bản. Đã cập nhật tài liệu tiến độ.

Standing owner approval cho nội dung local không thay thẩm định chuyên môn độc lập trước khi dùng chính thức trong trường. Không tự đánh dấu các phần chưa kiểm chứng hoàn tất.
