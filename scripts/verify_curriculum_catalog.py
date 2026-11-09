"""Check the actual D1 catalog against the fixed source audit, without student data."""

import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ADAPTER = ROOT / "cloudflare/d1-adapter"
WRANGLER = ADAPTER / "node_modules/.bin/wrangler"
TOPICS = """SELECT ct.id, ct.grade, s.code AS subject_code, ct.title, ct.learning_objective,
  ct.source_url, ct.source_reference, ct.source_reviewed_on, v.code AS variant_code
  FROM curriculum_topics ct JOIN subjects s ON s.id=ct.subject_id
  LEFT JOIN curriculum_variants v ON v.id=ct.curriculum_variant_id
  ORDER BY s.code, ct.grade, ct.order_index"""
INVALID = """SELECT COUNT(*) AS invalid FROM curriculum_topics ct JOIN subjects s ON s.id=ct.subject_id
  LEFT JOIN curriculum_variants v ON v.id=ct.curriculum_variant_id
  WHERE ct.grade!=s.grade OR ct.estimated_minutes<=0 OR trim(ct.title)='' OR trim(ct.learning_objective)=''
    OR trim(COALESCE(ct.source_reference,''))='' OR ct.source_reviewed_on IS NULL
    OR (ct.curriculum_variant_id IS NOT NULL AND (v.id IS NULL OR v.subject_id!=ct.subject_id))
    OR s.code IN ('LOCAL_EDUCATION','FOREIGN_LANGUAGE_2','ETHNIC_LANGUAGE')"""
DUPLICATES = """SELECT COUNT(*) AS duplicates FROM (
  SELECT subject_id, COALESCE(curriculum_variant_id,''), order_index FROM curriculum_topics
  GROUP BY subject_id, COALESCE(curriculum_variant_id,''), order_index HAVING COUNT(*)>1)"""


def read_sql_batch(commands, persist_to=None):
    args = [str(WRANGLER), "d1", "execute", "DB", "--local", "--json", "--command", ";\n".join(commands)]
    if persist_to:
        args += ["--persist-to", str(persist_to)]
    result = subprocess.run(args, cwd=ADAPTER, capture_output=True, text=True, check=False,
        env={**os.environ, "WRANGLER_LOG_PATH": str(Path(tempfile.gettempdir()) / "ai-study-catalog-check.log")})
    if result.returncode:
        raise RuntimeError("D1 local query failed; install tooling and apply migrations first")
    return [entry["results"] for entry in json.loads(result.stdout)]


def read_sql(command, persist_to=None):
    return read_sql_batch([command], persist_to)[0]


def verify(persist_to=None):
    audit = json.loads((ROOT / "document/CURRICULUM_SOURCE_AUDIT.json").read_text())
    expected = {row["id"]: row for row in audit["topics"]}
    actual = read_sql(TOPICS, persist_to)
    assert {row["id"] for row in actual} == set(expected), "Seed Topic IDs differ from the source audit"
    assert all(row == expected[row["id"]] for row in actual), "Source mapping/content differs from the recorded audit"
    assert read_sql(INVALID, persist_to)[0]["invalid"] == 0, "Invalid curriculum scope/content/variant"
    assert read_sql(DUPLICATES, persist_to)[0]["duplicates"] == 0, "Duplicate topic order within a branch"
    assert read_sql("PRAGMA foreign_key_check", persist_to) == [], "D1 foreign-key failures"
    variants = read_sql("SELECT COUNT(*) AS count FROM curriculum_variants", persist_to)[0]["count"]
    assert variants == 67
    print(f"D1 catalog: {len(actual)} source mappings match; {variants} variants; scope/order/FK checks passed.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--persist-to", type=Path, help="An isolated local Wrangler state directory")
    args = parser.parse_args()
    verify(args.persist_to)


if __name__ == "__main__":
    main()
