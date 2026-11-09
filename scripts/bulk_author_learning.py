"""Generate resumable Gemini lesson drafts for catalog Topics with no Learning Unit.

All outputs stay unreviewed drafts. The script never creates approval receipts or
publishes content. Catalog objective/source metadata is sent to Gemini; no learner
data is used.
"""

import argparse
import asyncio
import json
import os
import re
import sys
import tempfile
import time
from pathlib import Path
from uuid import UUID

from pydantic import ValidationError

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
sys.path.insert(0, str(ROOT / "scripts"))

# Importing this module loads backend/.env without printing its values.
from dotenv import load_dotenv  # noqa: E402

load_dotenv(ROOT / "backend" / ".env", override=False)

from learning_content import read_catalog  # noqa: E402

from app.ai.gemini_client import gemini_client  # noqa: E402
from app.services.learning.content import load_pack, pack_summary  # noqa: E402
from app.services.learning.content_authoring import author_draft  # noqa: E402

DEFAULT_OUTPUT = ROOT / "document/learning-content/packs/gemini-curriculum-drafts.json"
DEFAULT_PREVIEW = ROOT / "document/learning-content/packs/local-preview.json"
ACTIVITY_SUBJECTS = {"ARTS", "PHYSICAL_EDUCATION", "EXPERIENTIAL_GUIDANCE"}


class RequestPacer:
    """Smooth Gemini calls and pause the whole batch after a rate-limit response."""

    def __init__(self, minimum_interval: float) -> None:
        self.minimum_interval = minimum_interval
        self.next_request_at = 0.0
        self.cooldown_until = 0.0
        self.lock = asyncio.Lock()

    async def acquire(self) -> None:
        while True:
            async with self.lock:
                now = time.monotonic()
                ready_at = max(self.next_request_at, self.cooldown_until)
                wait = ready_at - now
                if wait <= 0:
                    self.next_request_at = now + self.minimum_interval
                    return
            await asyncio.sleep(wait)

    async def rate_limited(self, seconds: float = 60.0) -> None:
        async with self.lock:
            self.cooldown_until = max(self.cooldown_until, time.monotonic() + seconds)


def stable_code(topic: dict) -> str:
    return f"GEN_{topic['subject_code']}_{topic['grade']}_{UUID(topic['topic_id']).hex.upper()}"


def canonical_scope(topic: dict) -> dict:
    """Build a constrained brief from the reviewed curriculum catalog only."""
    title = topic["topic_title"].strip()
    objective = topic["learning_objective"].strip()
    grade = int(topic["grade"])
    activity_only = topic["subject_code"] in ACTIVITY_SUBJECTS
    boundaries = [
        f"Lớp {grade}; chủ điểm: {title}.",
        f"Mục tiêu chương trình cần dạy và đánh giá: {objective}",
        "Được phép giải thích kiến thức nền tảng phổ thông, ổn định và phù hợp lứa tuổi cần để đạt mục tiêu; tạo ví dụ mới, dễ kiểm tra.",
        "Đây là bài do AI soạn từ Topic và mục tiêu chương trình, chưa có người thẩm định; không tự nhận là trích từ sách giáo khoa.",
        "Không tự thêm số liệu hiện hành, điều luật chi tiết, chẩn đoán sức khỏe, tuyên bố khoa học ngoài mục tiêu hoặc trích nguyên văn nguồn.",
        "Nếu cần thông tin chưa có trong brief, dùng tình huống giả định và nói rõ đó là ví dụ; không bịa nguồn hay dữ kiện.",
    ]
    objectives = [
        {"key": "recognize", "text": f"Nhận biết nội dung và điều kiện chính của chủ điểm {title.lower()} trong bài."},
        {"key": "apply", "text": objective},
    ]
    brief = {
        "objectives": objectives,
        "core_knowledge": boundaries,
        "estimated_minutes": 20,
        "difficulty": 1 if grade == 6 else 2,
        "language": "Vietnamese explanations; for Foreign Language 1, use age-appropriate English target examples with Vietnamese meaning.",
        "template": {
            "lesson_style": "short explanation, worked example, guided practice, summary",
            "assessment": "short_answer rubric only; do not infer an academic score",
        } if activity_only else {
            "lesson_style": "short explanation, worked example, guided practice, summary",
            "assessment": "questions need deterministic answer keys or explicit short-answer rubrics",
        },
    }
    return brief


def load_existing(path: Path, catalog: list[dict]) -> list[dict]:
    if not path.exists():
        return []
    return [unit.model_dump(mode="json") for unit in load_pack(path, catalog)]


def save_checkpoint(path: Path, units: list[dict], failures: list[dict], requested: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "schema_version": 1,
        "release_state": "unreviewed_gemini_drafts",
        "approval": "No human approval is implied; owner requested draft generation without manual review.",
        "generator": "Gemini Authoring; curriculum title/objective/source metadata only; no student data.",
        "requested_topics": requested,
        "completed_drafts": len(units),
        "failed_topics": failures,
        "units": units,
    }
    fd, temporary = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=path.parent)
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(payload, file, ensure_ascii=False, indent=2, allow_nan=False)
            file.write("\n")
            file.flush()
            os.fsync(file.fileno())
        Path(temporary).replace(path)
    except Exception:
        Path(temporary).unlink(missing_ok=True)
        raise


async def generate(
    topics: list[dict], output: Path, *, concurrency: int,
    max_units: int | None, minimum_interval: float,
) -> int:
    if not gemini_client.configured():
        raise RuntimeError("Gemini SDK/key/model are not configured; no API request was sent")
    catalog = read_catalog()
    existing = load_existing(output, catalog)
    known_ids = {unit["topic_id"] for unit in existing}
    candidates = [topic for topic in topics if topic["topic_id"] not in known_ids]
    if max_units is not None:
        candidates = candidates[:max_units]
    total = len(existing) + len(candidates)
    if not candidates:
        print(f"No missing Topic drafts. Existing AI draft pack has {len(existing)} units.")
        return 0

    lock = asyncio.Lock()
    semaphore = asyncio.Semaphore(concurrency)
    pacer = RequestPacer(minimum_interval)
    units_by_topic = {unit["topic_id"]: unit for unit in existing}
    failures_by_topic: dict[str, dict] = {}
    completed = 0

    async def work(topic: dict) -> None:
        nonlocal completed
        code = stable_code(topic)
        async with semaphore:
            for attempt in range(3):
                try:
                    await pacer.acquire()
                    unit = await author_draft(topic, canonical_scope(topic), code=code)
                    if unit.status != "draft" or not unit.origin.startswith("gemini_draft:"):
                        raise ValueError("Authoring returned an unexpected publication state")
                    break
                except Exception as error:
                    if attempt == 2:
                        status = re.search(r"HTTP (\d+)", str(error)) if isinstance(error, RuntimeError) else None
                        category = f"provider_http_{status.group(1)}" if status else "provider_or_generation_failure" if isinstance(error, RuntimeError) else type(error).__name__
                        failure = {"topic_id": topic["topic_id"], "code": code, "error": category}
                        if isinstance(error, ValidationError):
                            failure["validation"] = [
                                {"path": ".".join(str(part) for part in item["loc"]), "reason": item["msg"]}
                                for item in error.errors(include_input=False, include_url=False)
                            ]
                        failures_by_topic[topic["topic_id"]] = failure
                        async with lock:
                            completed += 1
                            save_checkpoint(output, list(units_by_topic.values()), list(failures_by_topic.values()), total)
                            print(f"[{completed}/{len(candidates)}] retry later: {code} ({category})", flush=True)
                        return
                    if isinstance(error, RuntimeError) and "HTTP 429" in str(error):
                        await pacer.rate_limited()
                    else:
                        await asyncio.sleep(2**attempt)
            async with lock:
                units_by_topic[topic["topic_id"]] = unit.model_dump(mode="json")
                failures_by_topic.pop(topic["topic_id"], None)
                completed += 1
                save_checkpoint(output, list(units_by_topic.values()), list(failures_by_topic.values()), total)
                print(f"[{completed}/{len(candidates)}] draft: {code}", flush=True)

    await asyncio.gather(*(work(topic) for topic in candidates))
    loaded = load_pack(output, catalog) if output.exists() else []
    print(json.dumps({
        **pack_summary(loaded),
        "generated_this_run": len(loaded) - len(existing),
        "failed": len(failures_by_topic),
        "all_unreviewed_drafts": all(unit.status == "draft" and unit.origin.startswith("gemini_draft:") for unit in loaded),
    }, ensure_ascii=False))
    return 1 if failures_by_topic else 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview-pack", type=Path, default=DEFAULT_PREVIEW)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--concurrency", type=int, default=2)
    parser.add_argument("--minimum-interval-seconds", type=float, default=5.0)
    parser.add_argument("--limit", type=int, help="Generate at most this many currently missing Topics")
    parser.add_argument("--dry-run", action="store_true", help="Report missing Topic count without calling Gemini")
    args = parser.parse_args()
    if not 1 <= args.concurrency <= 4:
        parser.error("--concurrency must be between 1 and 4")
    if not 0.1 <= args.minimum_interval_seconds <= 60:
        parser.error("--minimum-interval-seconds must be between 0.1 and 60")
    if args.limit is not None and args.limit < 1:
        parser.error("--limit must be positive")
    catalog = read_catalog()
    preview_units = load_pack(args.preview_pack, catalog)
    checkpoint_units = load_existing(args.output.resolve(), catalog)
    covered = {str(unit.topic_id) for unit in preview_units}
    covered.update(unit["topic_id"] for unit in checkpoint_units)
    missing_topics = [topic for topic in catalog if topic["topic_id"] not in covered]
    print(
        f"Catalog {len(catalog)} Topics; {len(preview_units)} preview units; "
        f"{len(checkpoint_units)} checkpoint drafts; {len(missing_topics)} remain. "
        "AI outputs remain unreviewed drafts.", flush=True,
    )
    if args.dry_run:
        return 0
    return asyncio.run(generate(
        missing_topics, args.output.resolve(), concurrency=args.concurrency,
        max_units=args.limit, minimum_interval=args.minimum_interval_seconds,
    ))


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, RuntimeError) as error:
        print(f"Bulk authoring failed: {type(error).__name__}; inspect local setup and retry from the checkpoint.", file=sys.stderr)
        raise SystemExit(1) from None
