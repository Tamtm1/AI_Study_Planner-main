"""AI advisory grading cannot manufacture rubric criteria or evidence."""

import pytest

from app.services.learning.feedback import (
    FeedbackOutput,
    rubric_context,
    validate_advisory,
)


def context():
    return rubric_context([{"question_id": "q1", "prompt": "Giải thích", "response": "Vì các mẫu số bằng nhau",
                            "rubric": [{"key": "reason", "description": "Nêu điều kiện cùng mẫu"}]}])


def output(**overrides):
    values = {"text": "Em đã nhận ra điều kiện cùng mẫu số.", "follow_up": "Bước tiếp theo là gì?",
              "assessments": [{"question_id": "q1", "confidence": 0.7,
                               "criteria": [{"key": "reason", "score": 1, "evidence": "mẫu số bằng nhau",
                                             "feedback": "Điều kiện được nêu rõ."}]}]}
    return FeedbackOutput.model_validate({**values, **overrides})


def test_low_confidence_advisory_is_flagged_for_review():
    result = validate_advisory(output(), context())
    assert result["advisory_only"] and result["needs_review"]


def test_unknown_rubric_or_invented_evidence_is_rejected():
    wrong = output()
    wrong.assessments[0].criteria[0].key = "invented"
    with pytest.raises(ValueError, match="rubric"):
        validate_advisory(wrong, context())
    wrong = output()
    wrong.assessments[0].criteria[0].evidence = "Tôi đã cân bằng đúng phương trình"
    with pytest.raises(ValueError, match="evidence"):
        validate_advisory(wrong, context())
