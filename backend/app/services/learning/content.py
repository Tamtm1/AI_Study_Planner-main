"""Authoring validation, canonical hashing and private/public projections."""

import json
import re
from collections import Counter
from datetime import date
from hashlib import sha256
from pathlib import Path
from typing import Any
from uuid import NAMESPACE_URL, uuid5

from app.schemas.learning_content import ContentReviewReceipt, LearningUnitContent

ROOT = Path(__file__).resolve().parents[4]
DEFAULT_PACK = ROOT / "document" / "learning-content" / "packs" / "math6-foundation.json"
REVIEW_CHECKLIST = {
    "curriculum_alignment", "factual_accuracy", "answer_keys", "age_appropriate",
    "safety", "source_attribution", "objective_coverage", "worked_examples",
}
_UNSAFE_MARKUP = re.compile(r"<\s*/?\s*(?:script|iframe|object|embed|style|img|a)\b|javascript:|data:text/html", re.IGNORECASE)


def _walk_strings(value: Any):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from _walk_strings(item)
    elif isinstance(value, list):
        for item in value:
            yield from _walk_strings(item)


def validate_content(raw: dict[str, Any], topic: dict[str, Any] | None = None) -> LearningUnitContent:
    """Fail closed on malformed content, unsafe markup or catalog mismatch."""
    unit = LearningUnitContent.model_validate(raw)
    if any(_UNSAFE_MARKUP.search(text) for text in _walk_strings(raw)):
        raise ValueError("Learning content must be plain text; executable markup is forbidden")
    if topic is not None:
        if str(unit.topic_id) != str(topic.get("topic_id", topic.get("id"))):
            raise ValueError("Content Topic does not match the selected catalog Topic")
        if unit.grade != int(topic["grade"]) or unit.subject_code != topic["subject_code"]:
            raise ValueError("Content grade/subject does not match the selected catalog Topic")
        source_url = topic.get("source_url")
        if source_url and source_url not in {source.url for source in unit.source_manifest}:
            raise ValueError("The selected canonical Topic source must be in the manifest")
    normalized_prompts = [re.sub(r"\s+", " ", question.prompt.casefold()) for question in unit.questions]
    if len(normalized_prompts) != len(set(normalized_prompts)):
        raise ValueError("Questions within a unit must have distinct prompts")
    return unit


def content_hash(unit: LearningUnitContent) -> str:
    body = canonical_publish_body(unit)
    encoded = json.dumps(body, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return sha256(encoded.encode("utf-8")).hexdigest()


def version_id(unit: LearningUnitContent) -> str:
    return str(uuid5(NAMESPACE_URL, f"studyplanner:{unit.id}:version:{unit.version}"))


def validate_review(unit: LearningUnitContent, raw: dict[str, Any], *, today: date | None = None) -> ContentReviewReceipt:
    review = ContentReviewReceipt.model_validate(raw)
    if review.unit_id != unit.id or review.version != unit.version or review.content_hash != content_hash(unit):
        raise ValueError("Review is stale or belongs to another unit/version")
    if date.fromisoformat(review.reviewed_on) > (today or date.today()):
        raise ValueError("Review date cannot be in the future")
    if review.decision == "approved" and any(review.checklist.get(key) is not True for key in REVIEW_CHECKLIST):
        raise ValueError("Approval requires every content review checklist item")
    if review.decision == "changes_requested" and not review.notes:
        raise ValueError("Requested changes require notes")
    return review


def public_question(question) -> dict[str, Any]:
    """Deliberate allowlist: answers, feedback and hint text remain on the server."""
    return question.model_dump(mode="json", include={"id", "type", "stage", "objective_key", "prompt", "options", "weight", "required"})


def public_content(unit: LearningUnitContent) -> dict[str, Any]:
    raw = unit.model_dump(mode="json", exclude={"questions"})
    raw["questions"] = [public_question(question) for question in unit.questions]
    raw["content_hash"] = content_hash(unit)
    raw["version_id"] = version_id(unit)
    return raw


def publishing_payload(unit: LearningUnitContent, *, preview: bool = False, review: dict | None = None) -> dict[str, Any]:
    validated_review = validate_review(unit, review) if review is not None else None
    if not preview and (validated_review is None or validated_review.decision != "approved"):
        raise ValueError("Publishing requires a human approval for this exact content hash")
    body = canonical_publish_body(unit)
    version = body["version"]
    version.update(content_hash=content_hash(unit), status="draft" if preview else "published")
    if validated_review is not None:
        version["review"] = validated_review.model_dump(mode="json")
    return {**body, "content_preview": preview}


def _canonical_numbers(value: Any) -> Any:
    """JSON number identity matches JavaScript JSON.stringify for bounded scores."""
    if isinstance(value, float) and value.is_integer():
        return int(value)
    if isinstance(value, dict):
        return {key: _canonical_numbers(item) for key, item in value.items()}
    if isinstance(value, list):
        return [_canonical_numbers(item) for item in value]
    return value


def canonical_publish_body(unit: LearningUnitContent) -> dict[str, Any]:
    """Hash all executable content and keys; review/state are deliberately excluded."""
    unit_metadata = unit.model_dump(mode="json", include={"id", "topic_id", "code", "title", "estimated_minutes", "difficulty", "order_index", "completion_policy"})
    version = unit.model_dump(mode="json", include={"version", "schema_version", "objectives", "prerequisites", "blocks", "source_manifest", "completion_policy"})
    version["id"] = version_id(unit)
    version["origin"] = "gemini_draft" if unit.origin.startswith("gemini") else "mixed" if unit.origin.startswith("mixed") else "human"
    if unit.origin.startswith("gemini"):
        version["prompt_version"] = unit.origin.split(":", 1)[-1]
    questions = []
    for question in unit.questions:
        raw = public_question(question)
        answer_key = {"answer": question.answer, "tolerance": question.tolerance, "explanation": question.explanation, "hints": question.hints}
        if question.type == "short_fill":
            answer_key["accepted_answers"] = question.answer if isinstance(question.answer, list) else [question.answer]
        if question.type == "short_answer":
            answer_key["rubric"] = question.answer["rubric"]
        raw["answer_key"] = answer_key
        if question.template is not None:
            raw["template"] = question.template
        questions.append(raw)
    return _canonical_numbers({"unit": unit_metadata, "version": version, "questions": questions})


def load_pack(path: Path, topics: list[dict[str, Any]] | None = None) -> list[LearningUnitContent]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict) or raw.get("schema_version") != 1 or not isinstance(raw.get("units"), list):
        raise ValueError("Pack needs schema_version=1 and a units list")
    catalog = {str(topic.get("topic_id", topic.get("id"))): topic for topic in topics or []}
    units = []
    for item in raw["units"]:
        if topics is not None and item.get("topic_id") not in catalog:
            raise ValueError("Pack references a Topic outside the current catalog")
        units.append(validate_content(item, catalog.get(item.get("topic_id"))))
    ids, codes = [unit.id for unit in units], [unit.code for unit in units]
    if len(ids) != len(set(ids)) or len(codes) != len(set(codes)):
        raise ValueError("Pack unit IDs and codes must be unique")
    question_ids = [question.id for unit in units for question in unit.questions]
    if len(question_ids) != len(set(question_ids)):
        raise ValueError("Question IDs must be unique across the pack")
    validate_dependencies(units, catalog)
    return units


def validate_dependencies(units: list[LearningUnitContent], catalog: dict | None = None) -> None:
    """Mandatory prerequisites are explicit same-grade/scope edges in a DAG."""
    by_code = {unit.code: unit for unit in units}
    visiting, visited = set(), set()

    def visit(code):
        if code in visiting:
            raise ValueError("Prerequisite graph contains a cycle")
        if code in visited:
            return
        visiting.add(code)
        unit = by_code[code]
        if len(unit.prerequisites) != len(set(unit.prerequisites)):
            raise ValueError("Duplicate prerequisites")
        for prerequisite in unit.prerequisites:
            parent = by_code.get(prerequisite)
            if parent is None or parent.code == code:
                raise ValueError("Prerequisite must reference another existing unit")
            if (parent.grade, parent.subject_code) != (unit.grade, unit.subject_code):
                raise ValueError("Prerequisite must stay within grade and subject scope")
            if parent.completion_policy == "activity_evidence":
                raise ValueError("Participation evidence cannot unlock academic prerequisites")
            if catalog:
                parent_variant = catalog[str(parent.topic_id)].get("curriculum_variant_id")
                child_variant = catalog[str(unit.topic_id)].get("curriculum_variant_id")
                if parent_variant and parent_variant != child_variant:
                    raise ValueError("Prerequisite belongs to an incompatible curriculum branch")
            visit(prerequisite)
        visiting.remove(code)
        visited.add(code)

    for code in by_code:
        visit(code)


def pack_summary(units: list[LearningUnitContent]) -> dict[str, Any]:
    return {
        "units": len(units), "questions": sum(len(unit.questions) for unit in units),
        "topics": len({unit.topic_id for unit in units}), "states": dict(Counter(unit.status for unit in units)),
        "subjects": dict(Counter(unit.subject_code for unit in units)),
        "grades": dict(Counter(unit.grade for unit in units)),
    }
