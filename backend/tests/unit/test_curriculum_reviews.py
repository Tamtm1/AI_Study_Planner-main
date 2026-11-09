"""Human approval must identify a reviewer and apply to the exact current content."""

import sys
from datetime import date
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from export_curriculum_review import CONTENT_FIELDS, FIELDS, normalized  # noqa: E402
from validate_curriculum_reviews import validate  # noqa: E402


def sample():
    topic = {field: "" for field in CONTENT_FIELDS}
    topic.update(topic_id="topic", grade=6, subject_code="MATH", estimated_minutes=60, topic_title="Numbers")
    row = {field: normalized(topic.get(field)) for field in FIELDS}
    row.update(content_decision="pending")
    return topic, row


def test_pending_records_remain_pending_and_are_not_auto_approved():
    topic, row = sample()
    counts, errors = validate([row], [topic])
    assert errors == [] and counts["approved"] == 0 and counts["pending"] == 1


def test_approval_requires_human_details_and_valid_date():
    topic, row = sample()
    row.update(content_decision="approved")
    assert validate([row], [topic])[1]
    row.update(reviewer="Teacher", reviewed_on="2026-10-04", source_page_or_section="Section 1")
    assert validate([row], [topic], today=date(2026, 10, 4))[1] == []
    row["reviewed_on"] = "2026-10-05"
    assert validate([row], [topic], today=date(2026, 10, 4))[1]


@pytest.mark.parametrize("change", [{"estimated_minutes": 90}, {"topic_title": "Updated"}, {"source_reference": "New source"}])
def test_stale_content_or_missing_duplicate_rows_fail(change):
    topic, row = sample()
    assert validate([row], [topic | change])[1]
    assert validate([], [topic])[1]
    assert validate([row, row], [topic])[1]
