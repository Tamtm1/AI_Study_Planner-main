"""Validate human review records against D1; never fabricate curriculum approval."""

import argparse
import csv
from collections import Counter
from datetime import date
from pathlib import Path

from export_curriculum_review import (
    CONTENT_FIELDS,
    DEFAULT_OUTPUT,
    FIELDS,
    normalized,
    read_local_topics,
)

DECISIONS = {"pending", "approved", "needs_changes"}


def validate(rows: list[dict], topics: list[dict], *, today: date | None = None) -> tuple[Counter, list[str]]:
    today = today or date.today()
    expected = {topic["topic_id"]: topic for topic in topics}
    seen = set()
    counts = Counter()
    errors = []
    for row in rows:
        topic_id = row.get("topic_id", "").strip()
        if not topic_id or topic_id in seen:
            errors.append(f"Missing or duplicate topic_id: {topic_id}")
            continue
        seen.add(topic_id)
        if topic_id not in expected:
            errors.append(f"Unknown Topic: {topic_id}")
            continue
        if any(normalized(row.get(field)) != normalized(expected[topic_id].get(field)) for field in CONTENT_FIELDS):
            errors.append(f"Stale content/source/duration: {topic_id}; export the review queue again")
        decision = row.get("content_decision", "").strip()
        if decision not in DECISIONS:
            errors.append(f"Invalid decision: {topic_id}")
            continue
        counts[decision] += 1
        if decision == "pending":
            continue
        if any(not row.get(field, "").strip() for field in ("reviewer", "reviewed_on", "source_page_or_section")):
            errors.append(f"Decision requires reviewer, date and source section: {topic_id}")
        try:
            reviewed_on = date.fromisoformat(row.get("reviewed_on", ""))
            if reviewed_on > today:
                errors.append(f"Review date is in the future: {topic_id}")
        except ValueError:
            errors.append(f"Invalid review date: {topic_id}")
        if decision == "needs_changes" and not row.get("notes", "").strip():
            errors.append(f"Requested changes need notes: {topic_id}")
    missing = set(expected) - seen
    if missing:
        errors.append(f"Missing {len(missing)} Topic review rows")
    return counts, errors


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--require-approved", action="store_true", help="Fail unless every Topic has a documented human approval")
    args = parser.parse_args()
    with args.input.open(newline="", encoding="utf-8-sig") as file:
        reader = csv.DictReader(file)
        if not set(FIELDS).issubset(reader.fieldnames or []):
            raise SystemExit("Missing review columns; export the current queue first")
        rows = list(reader)
    counts, errors = validate(rows, read_local_topics())
    print(f"Human reviews: {counts['approved']} approved, {counts['needs_changes']} need changes, {counts['pending']} pending.")
    for error in errors:
        print(error)
    if errors or (args.require_approved and counts["approved"] != len(rows)):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
