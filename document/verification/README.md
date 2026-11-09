# Bằng chứng nghiệm thu local

Source sau ngày 17/10 đã có các bản sửa CI/đăng ký, modal/popup, điều hướng mobile, Tutor và runner Linux; xem [báo cáo Linux/CI mới nhất 18/10](../CI_LINUX_CHECKS_2026-10-18.md). Manifest cũ là bằng chứng của phiên bản tương ứng, không thay kết quả test cho những thay đổi sau đó.

[ci-linux-20261018.json](ci-linux-20261018.json) là gate mới nhất: **90/90 E2E Linux qua**, năm lượt mới đủ 18 ca trên cùng source, D1 riêng và tối đa hai container đồng thời; một worker/lượt, không retry/skip. **164 Python, 46 Worker, 9 frontend unit**, lint/build/typecheck/actionlint qua. Manifest có **391 hash source**, hash pack/review và **10 artifact** trong `ci-linux-20261018/`. Linux local là arm64; hosted GitHub Actions amd64 chưa xác nhận trên source này.

Đối chiếu gate mới nhất từ thư mục gốc:

```bash
python3 - <<'PY'
import hashlib
import json
from pathlib import Path

record = json.loads(Path('document/verification/ci-linux-20261018.json').read_text())
for key in ('source_files', 'runtime_content_sha256', 'artifacts_sha256'):
    changed = [name for name, expected in record[key].items()
               if not Path(name).is_file() or hashlib.sha256(Path(name).read_bytes()).hexdigest() != expected]
    assert not changed, f'{key} đã thay đổi: {changed}'
print('Khớp 391 source, 2 tệp nội dung và 10 artifact; xem manifest để biết phạm vi kiểm thử.')
PY
```

[ci-navigation-20261018.json](ci-navigation-20261018.json) ghi gate của bản sửa điều hướng trước đó: **5/5 regression điều hướng** (1,3 phút) và **15/15 luồng liên quan** (7,5 phút), hai lượt riêng trên năm cấu hình, không skip; chín unit test, lint/build/Ruff, commit nền, hash **383 tệp source** và tám log trong `ci-navigation-20261018/`. Ca Mobile WebKit từng lỗi qua trong 34,3 giây. Bản ghi này không chứng nhận các thay đổi Tutor/runner và suite 90 ca mới.

[ci-dialogs-20261018.json](ci-dialogs-20261018.json) lưu full suite phiên trước: **75/75 E2E trên năm cấu hình**, 17,1 phút, một lượt, không skip; chín unit test, lint/build/Ruff, commit nền, hash 380 tệp source và sáu log trong `ci-dialogs-20261018/`. Đây là source trước bản sửa điều hướng.

[ci-registration-20261018.json](ci-registration-20261018.json) lưu **30/30 E2E liên quan trên năm cấu hình**, chín unit test, lint/build/Ruff, commit nền, hash tám tệp source thay đổi và sáu log trong `ci-registration-20261018/`. Đây là lượt hồi quy đăng ký trước bản sửa modal; số liệu không được ghép vào lượt 75 ca mới.

Kiểm tra hash source và artifact của phiên điều hướng từ thư mục gốc (sẽ báo khác sau khi sửa source tiếp):

```bash
python3 - <<'PY'
import hashlib
import json
from pathlib import Path

record = json.loads(Path('document/verification/ci-navigation-20261018.json').read_text())
for key in ('source_files', 'artifacts_sha256'):
    changed = [name for name, expected in record[key].items()
               if not Path(name).is_file() or hashlib.sha256(Path(name).read_bytes()).hexdigest() != expected]
    assert not changed, f'{key} đã thay đổi: {changed}'
print('Khớp 383 source và 8 artifact; xem manifest để biết phạm vi kiểm thử.')
PY
```

[local-completion-20261017.json](local-completion-20261017.json) lưu kết quả, lệnh chạy, SHA-256 của source và artifact cho lượt hoàn thiện A1–A12. Log tổng hợp không chứa credentials nằm trong `local-completion-20261017/`; ảnh bàn giao ở [completion-20261017](../screenshots/completion-20261017/). Báo cáo giải thích phạm vi và các mục chưa xác minh: [PROJECT_COMPLETION_REPORT.md](../PROJECT_COMPLETION_REPORT.md).

Manifest chỉ chứa đường dẫn và hash. Đáp án, database, mail outbox, cookie/token và trace trình duyệt riêng không được sao chép vào đây. Báo cáo và log không nằm trong fingerprint source để tránh tham chiếu vòng.

Đối chiếu riêng source của phiên bản ngày 17/10 (sẽ báo khác sau khi áp dụng các bản sửa mới):

```bash
python3 - <<'PY'
import hashlib
import json
from pathlib import Path

record = json.loads(Path('document/verification/local-completion-20261017.json').read_text())
files = record['source']['files']
changed = [name for name, expected in files.items()
           if not Path(name).is_file()
           or hashlib.sha256(Path(name).read_bytes()).hexdigest() != expected]
if changed:
    raise SystemExit('Source thay đổi sau nghiệm thu: ' + ', '.join(changed))
manifest = json.dumps(files, sort_keys=True, separators=(',', ':')).encode()
assert hashlib.sha256(manifest).hexdigest() == record['source']['sha256']
print(f'Source khớp: {len(files)} tệp')
PY
```

Fingerprint xác định source của kết quả đã lưu; nó không thay việc chạy test sau khi sửa source hoặc xác nhận hosted CI. Các giới hạn screen reader, nội dung và Gemini được ghi riêng trong bản ghi.
