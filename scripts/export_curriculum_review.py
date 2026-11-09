"""Export a human curriculum review queue from the migrated D1 local database."""

import argparse
import csv
import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ADAPTER = ROOT / "cloudflare" / "d1-adapter"
WRANGLER = ADAPTER / "node_modules" / ".bin" / "wrangler"
DEFAULT_OUTPUT = ROOT / "document" / "CURRICULUM_REVIEW_QUEUE.csv"
REVIEW_FIELDS = ("source_page_or_section", "reviewer", "reviewed_on", "content_decision", "notes")
FIELDS = ("topic_id", "grade", "subject_code", "subject_name", "order_index", "semester",
          "topic_title", "description", "learning_objective", "curriculum_version", "source_url",
          "estimated_minutes", "curriculum_variant_id", "variant_code", "source_reference", "source_reviewed_on", *REVIEW_FIELDS)
CONTENT_FIELDS = ("grade", "subject_code", "order_index", "semester", "topic_title", "description",
                  "learning_objective", "curriculum_version", "source_url", "estimated_minutes",
                  "curriculum_variant_id", "variant_code", "source_reference", "source_reviewed_on")
QUERY = """SELECT ct.id AS topic_id, ct.grade, s.code AS subject_code, s.name AS subject_name,
  ct.order_index, ct.semester, ct.title AS topic_title, ct.description, ct.learning_objective,
  ct.curriculum_version, ct.source_url, ct.estimated_minutes, ct.curriculum_variant_id,
  v.code AS variant_code, ct.source_reference, ct.source_reviewed_on
  FROM curriculum_topics ct JOIN subjects s ON s.id = ct.subject_id
  LEFT JOIN curriculum_variants v ON v.id = ct.curriculum_variant_id
  ORDER BY ct.grade, s.code, ct.order_index, ct.id"""


def read_local_topics() -> list[dict]:
    if not WRANGLER.exists():
        raise RuntimeError("Install adapter dependencies: cd cloudflare/d1-adapter && npm ci")
    result = subprocess.run(
        [str(WRANGLER), "d1", "execute", "DB", "--local", "--json", "--command", QUERY],
        cwd=ADAPTER, text=True, capture_output=True, check=False,
        env={**os.environ, "WRANGLER_LOG_PATH": os.environ.get(
            "WRANGLER_LOG_PATH", str(Path(tempfile.gettempdir()) / "ai-study-planner-curriculum-export.log"))},
    )
    if result.returncode:
        raise RuntimeError("Cannot read D1 local; apply migrations first")
    return json.loads(result.stdout)[0]["results"]


def existing_reviews(path: Path) -> dict[str, dict]:
    if not path.exists():
        return {}
    with path.open(newline="", encoding="utf-8-sig") as file:
        reviews = {}
        for row in csv.DictReader(file):
            topic_id = row["topic_id"]
            if topic_id in reviews:
                raise RuntimeError(f"Duplicate Topic review: {topic_id}")
            reviews[topic_id] = row
        return reviews


def normalized(value: object) -> str:
    return "" if value is None else str(value)


def export(path: Path) -> tuple[int, int]:
    topics = read_local_topics()
    if not topics:
        raise RuntimeError("D1 local has no curriculum topics")
    old = existing_reviews(path)
    rows = []
    retained = 0
    for topic in topics:
        previous = old.get(topic["topic_id"], {})
        unchanged = all(normalized(previous.get(field, "")) == normalized(topic.get(field, ""))
                        for field in CONTENT_FIELDS)
        row = {field: topic.get(field, "") for field in FIELDS}
        row["content_decision"] = "pending"
        if unchanged:
            row.update({field: previous.get(field, "") for field in REVIEW_FIELDS})
            retained += int(row["content_decision"] != "pending")
        rows.append(row)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.DictWriter(file, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    return len(rows), retained


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args()
    total, retained = export(args.output)
    print(f"Exported {total} Topic rows to {args.output}; retained {retained} completed reviews.")


if __name__ == "__main__":
    main()
