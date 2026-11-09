"""Structured, advisory feedback for open answers after an attempt is submitted."""

from pydantic import BaseModel, ConfigDict, Field


class CriterionFeedback(BaseModel):
    model_config = ConfigDict(extra="forbid")
    key: str = Field(min_length=1, max_length=80)
    score: float = Field(ge=0, le=1)
    evidence: str = Field(max_length=500)
    feedback: str = Field(min_length=5, max_length=500)


class AdvisoryFeedback(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question_id: str
    criteria: list[CriterionFeedback] = Field(min_length=1, max_length=10)
    confidence: float = Field(ge=0, le=1)


class FeedbackOutput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    text: str = Field(min_length=15, max_length=1800)
    follow_up: str = Field(default="", max_length=250)
    assessments: list[AdvisoryFeedback] = Field(min_length=1, max_length=5)


def rubric_context(items: list[dict]) -> list[dict]:
    result = []
    for item in items[:5]:
        rubric = item.get("rubric")
        if not rubric:
            continue
        if isinstance(rubric, dict):
            raw = rubric.get("criteria", [])
            if not raw:
                raw = [{"key": key, "description": value} for key, value in rubric.items()]
        elif isinstance(rubric, list):
            raw = rubric
        else:
            raw = [rubric]
        criteria = []
        for i, value in enumerate(raw[:10]):
            if isinstance(value, dict):
                criteria.append({"key": str(value.get("key", value.get("id", f"criterion_{i+1}")))[:80],
                                 "description": str(value.get("description", value.get("text", value)))[:600]})
            else:
                criteria.append({"key": f"criterion_{i+1}", "description": str(value)[:600]})
        result.append({"question_id": item["question_id"], "prompt": item.get("prompt", ""),
                       "response": str(item.get("response", ""))[:2000], "criteria": criteria})
    return result


def validate_advisory(output: FeedbackOutput, context: list[dict]) -> dict:
    known = {item["question_id"]: {criterion["key"] for criterion in item["criteria"]} for item in context}
    responses = {item["question_id"]: str(item["response"]).casefold() for item in context}
    seen = set()
    for assessment in output.assessments:
        keys = [criterion.key for criterion in assessment.criteria]
        if assessment.question_id not in known or assessment.question_id in seen:
            raise ValueError("Feedback references an unknown or duplicate answer")
        if len(keys) != len(set(keys)) or set(keys) != known[assessment.question_id]:
            raise ValueError("Feedback must cover the published rubric exactly")
        for criterion in assessment.criteria:
            if criterion.evidence and criterion.evidence.casefold() not in responses[assessment.question_id]:
                raise ValueError("Feedback evidence must quote the submitted answer")
            if criterion.score > 0 and not criterion.evidence:
                raise ValueError("Positive advisory feedback requires answer evidence")
        seen.add(assessment.question_id)
    if seen != set(known):
        raise ValueError("Feedback must cover every requested answer")
    data = output.model_dump()
    data["advisory_only"] = True
    data["needs_review"] = any(item.confidence < 0.8 for item in output.assessments)
    return data
