"""Validate, preview, review and import versioned learning packs without fabricating approval."""

import argparse
import asyncio
import csv
import json
import sys
from collections import Counter
from pathlib import Path
from uuid import UUID

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

# Resolve .env relative to the repository, never the caller's current directory.
from dotenv import load_dotenv  # noqa: E402

load_dotenv(ROOT / "backend" / ".env", override=False)

from app.services.learning.content import (  # noqa: E402
    DEFAULT_PACK,
    REVIEW_CHECKLIST,
    content_hash,
    load_pack,
    pack_summary,
    public_content,
    publishing_payload,
    validate_review,
)
from app.services.learning.content_sql import export_sql  # noqa: E402

CATALOG = ROOT / "document" / "CURRICULUM_REVIEW_QUEUE.csv"


def read_catalog(path: Path = CATALOG) -> list[dict]:
    with path.open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def write_json(path: Path, raw) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(raw, ensure_ascii=False, indent=2, allow_nan=False) + "\n", encoding="utf-8")


def read_reviews(path: Path | None) -> dict[str, dict]:
    if path is None:
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    rows = raw if isinstance(raw, list) else raw.get("reviews", [])
    reviews = {row["unit_id"]: row for row in rows}
    if len(reviews) != len(rows):
        raise ValueError("Duplicate review unit IDs")
    return reviews


def select_approved_units(units, reviews: dict[str, dict]):
    """Return only units with a current approved receipt; reject stale receipts."""
    selected = []
    for unit in units:
        review = reviews.get(str(unit.id))
        if review is None:
            continue
        receipt = validate_review(unit, review)
        if receipt.decision == "approved":
            selected.append(unit)
    return selected


async def publish(units, *, preview, reviews):
    import httpx

    from app.core.config import settings

    if not settings.D1_ADAPTER_URL or not settings.D1_ADAPTER_SECRET:
        raise ValueError("Worker URL/secret is not configured; use export-sql for local import")
    async with httpx.AsyncClient(timeout=30) as client:
        for unit in units:
            payload = publishing_payload(unit, preview=preview, review=reviews.get(str(unit.id)))
            response = await client.post(settings.D1_ADAPTER_URL.rstrip("/") + "/internal/learning/content-publish",
                                         headers={"x-gateway-secret": settings.D1_ADAPTER_SECRET}, json=payload)
            if response.is_error:
                raise ValueError(f"Worker rejected unit {unit.code} with HTTP {response.status_code}; inspect private Worker logs")
            print(f"Imported {unit.code}: {'draft preview' if preview else 'published'}")


async def retire_content(version_id: str, reviewer: str, reason: str):
    import httpx

    from app.core.config import settings

    UUID(version_id)
    if len(reviewer.strip()) < 3 or len(reason.strip()) < 10:
        raise ValueError("Retiring requires a reviewer and a concrete reason")
    if not settings.D1_ADAPTER_URL or not settings.D1_ADAPTER_SECRET:
        raise ValueError("Worker URL/secret is not configured")
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(settings.D1_ADAPTER_URL.rstrip("/") + "/internal/learning/content-retire",
                                     headers={"x-gateway-secret": settings.D1_ADAPTER_SECRET},
                                     json={"version_id": version_id, "reviewer": reviewer.strip(), "reason": reason.strip()})
        if response.is_error:
            raise ValueError(f"Worker rejected retirement with HTTP {response.status_code}; inspect private Worker logs")
    print(f"Retired version {version_id}; existing attempts retain their pinned content")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", type=Path, default=DEFAULT_PACK)
    parser.add_argument("--catalog", type=Path, default=CATALOG)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("validate")
    preview = commands.add_parser("preview-json")
    preview.add_argument("--output", type=Path, required=True)
    review_template = commands.add_parser("review-template")
    review_template.add_argument("--output", type=Path, required=True)
    review_check = commands.add_parser("validate-reviews")
    review_check.add_argument("--reviews", type=Path, required=True)
    sql = commands.add_parser("export-sql")
    sql.add_argument("--preview", action="store_true", help="Import drafts for explicit local preview; never approves content")
    sql.add_argument("--approved-only", action="store_true", help="Export only units with valid approved hash receipts; fail on stale receipts")
    sql.add_argument("--reviews", type=Path)
    sql.add_argument("--output", type=Path, required=True)
    push = commands.add_parser("publish")
    push.add_argument("--preview", action="store_true")
    push.add_argument("--reviews", type=Path)
    retire = commands.add_parser("retire")
    retire.add_argument("--version-id", required=True)
    retire.add_argument("--reviewer", required=True)
    retire.add_argument("--reason", required=True)
    coverage = commands.add_parser("coverage")
    coverage.add_argument("--output", type=Path, required=True)
    coverage.add_argument("--reviews", type=Path, help="Hash-bound approvals used to calculate releasable coverage")
    author = commands.add_parser("author")
    author.add_argument("--canonical", type=Path, required=True)
    author.add_argument("--topic-id", required=True)
    author.add_argument("--code", required=True)
    author.add_argument("--version", type=int, default=1)
    author.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if args.command == "retire":
        asyncio.run(retire_content(args.version_id, args.reviewer, args.reason))
        return
    topics = read_catalog(args.catalog)
    if args.command == "author":
        from app.services.learning.content_authoring import author_draft

        topic = next((row for row in topics if row["topic_id"] == args.topic_id), None)
        if topic is None:
            raise ValueError("Topic is outside the selected catalog")
        canonical = json.loads(args.canonical.read_text(encoding="utf-8"))
        unit = asyncio.run(author_draft(topic, canonical, code=args.code, version=args.version))
        write_json(args.output, {"schema_version": 1, "units": [unit.model_dump(mode="json")]})
        print(f"Created unreviewed draft {unit.code}; human approval is still required")
        return
    units = load_pack(args.pack, topics)
    if args.command == "validate":
        print(json.dumps(pack_summary(units), ensure_ascii=False))
    elif args.command == "preview-json":
        write_json(args.output, {"schema_version": 1, "units": [public_content(unit) for unit in units]})
    elif args.command == "review-template":
        write_json(args.output, {"reviews": [{"unit_id": str(unit.id), "version": unit.version,
            "content_hash": content_hash(unit), "reviewer": "", "reviewed_on": "", "decision": "pending",
            "checklist": dict.fromkeys(sorted(REVIEW_CHECKLIST), False), "notes": "Cần người có chuyên môn xem bài học, từng đáp án và nguồn trước khi duyệt."} for unit in units]})
    elif args.command == "validate-reviews":
        reviews = read_reviews(args.reviews)
        for unit in units:
            if str(unit.id) not in reviews:
                raise ValueError(f"Missing review for {unit.code}")
            validate_review(unit, reviews[str(unit.id)])
        print(f"Validated {len(units)} hash-bound review records")
    elif args.command in {"export-sql", "publish"}:
        reviews = read_reviews(args.reviews)
        if args.command == "export-sql":
            if args.approved_only and args.preview:
                raise ValueError("--approved-only cannot be combined with --preview")
            if args.approved_only:
                approved = select_approved_units(units, reviews)
                if not approved:
                    raise ValueError("No units have valid approved hash receipts")
                units = approved
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_text(export_sql(units, preview=args.preview, reviews=reviews), encoding="utf-8")
            print(f"Exported {len(units)} units: {'draft preview' if args.preview else 'reviewed release'}")
        else:
            asyncio.run(publish(units, preview=args.preview, reviews=reviews))
    elif args.command == "coverage":
        available = {}
        release_status = {}
        reviews = read_reviews(args.reviews)
        for unit in units:
            review = reviews.get(str(unit.id))
            status = unit.status
            if review is not None:
                receipt = validate_review(unit, review)
                if receipt.decision == "approved":
                    status = "published"
            release_status[str(unit.id)] = status
            available.setdefault(str(unit.topic_id), []).append({"code": unit.code, "status": status, "version": unit.version, "content_hash": content_hash(unit)})
        rows = [{"topic_id": row["topic_id"], "grade": int(row["grade"]), "subject_code": row["subject_code"],
                 "title": row["topic_title"], "units": available.get(row["topic_id"], []),
                 "learning_objective": row["learning_objective"], "source_url": row["source_url"],
                 "source_reference": row.get("source_reference", ""), "catalog_review_decision": row.get("content_decision", "pending"),
                 "release_ready": any(unit["status"] == "published" for unit in available.get(row["topic_id"], [])),
                 "authoring_state": "published" if any(unit["status"] == "published" for unit in available.get(row["topic_id"], [])) else "drafts_available" if row["topic_id"] in available else "canonical_pack_required"} for row in topics]
        effective_summary = pack_summary(units)
        effective_summary["states"] = dict(Counter(release_status.values()))
        write_json(args.output, {"schema_version": 1, "catalog_topics": len(topics), "pack": pack_summary(units),
                                 "release": effective_summary, "topics": rows})
        backlog = args.output.with_suffix(".csv")
        with backlog.open("w", encoding="utf-8-sig", newline="") as file:
            fields = ["topic_id", "grade", "subject_code", "title", "learning_objective", "source_url", "source_reference", "catalog_review_decision", "authoring_state", "unit_codes", "release_ready"]
            writer = csv.DictWriter(file, fieldnames=fields)
            writer.writeheader()
            for row in rows:
                writer.writerow({**{key: row[key] for key in fields if key != "unit_codes"}, "unit_codes": ";".join(unit["code"] for unit in row["units"])})


if __name__ == "__main__":
    try:
        main()
    except (ValueError, OSError, RuntimeError) as error:
        # Validation messages contain content IDs, never environment values or transport headers.
        print(f"Learning content command failed: {error}", file=sys.stderr)
        raise SystemExit(1) from None
