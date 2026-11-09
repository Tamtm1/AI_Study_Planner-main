"""Versioned authoring contract. Answer keys never belong to session payloads."""

import math
from typing import Any, Literal
from urllib.parse import urlsplit
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ContentModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class LearningObjective(ContentModel):
    key: str = Field(min_length=1, max_length=80, pattern=r"^[a-z][a-z0-9_]*$")
    text: str = Field(min_length=10, max_length=600)


class SourceManifestEntry(ContentModel):
    title: str = Field(min_length=5, max_length=500)
    url: str = Field(min_length=10, max_length=2000)
    section: str | None = Field(default=None, max_length=600)
    license: str | None = Field(default=None, max_length=300)

    @field_validator("url")
    @classmethod
    def source_url(cls, value: str) -> str:
        parsed = urlsplit(value)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("Sources require an HTTPS URL without credentials")
        return value


class LearningBlock(ContentModel):
    id: str = Field(min_length=1, max_length=80, pattern=r"^[a-z][a-z0-9_-]*$")
    type: Literal["explanation", "worked_example", "flashcards", "concept_map", "guided_practice", "independent_practice", "summary"]
    title: str = Field(min_length=3, max_length=250)
    body: str = Field(min_length=10, max_length=16000)
    items: list[dict[str, str]] | None = Field(default=None, max_length=30)
    required: bool = True


class QuestionOption(ContentModel):
    id: str = Field(min_length=1, max_length=80)
    text: str = Field(min_length=1, max_length=1500)


class LearningQuestion(ContentModel):
    id: UUID
    type: Literal["single_choice", "multi_choice", "numeric", "short_fill", "ordering", "matching", "short_answer"]
    stage: Literal["warmup", "practice", "exit"]
    objective_key: str = Field(min_length=1, max_length=80)
    prompt: str = Field(min_length=5, max_length=6000)
    options: list[QuestionOption] = Field(default_factory=list, max_length=20)
    answer: Any
    explanation: str = Field(min_length=10, max_length=3000)
    hints: list[str] = Field(default_factory=list, max_length=3)
    weight: float = Field(default=1, gt=0, le=10)
    required: bool = True
    tolerance: float = Field(default=0, ge=0, le=1)
    template: dict[str, Any] | None = None

    @model_validator(mode="after")
    def validate_answer(self):
        ids = [option.id for option in self.options]
        if len(ids) != len(set(ids)):
            raise ValueError("Option IDs must be unique")
        if self.stage == "exit" and not self.required:
            raise ValueError("Every exit question is required")
        if self.type == "single_choice":
            if len(ids) < 2 or not isinstance(self.answer, str) or self.answer not in ids:
                raise ValueError("Single choice needs options and an answer option ID")
        elif self.type in {"multi_choice", "ordering"}:
            if len(ids) < 2 or not isinstance(self.answer, list) or not self.answer:
                raise ValueError("Multiple choice / ordering needs an answer ID list")
            if any(not isinstance(item, str) or item not in ids for item in self.answer):
                raise ValueError("Every answer ID must occur in options")
            if len(self.answer) != len(set(self.answer)):
                raise ValueError("Answer IDs must be unique")
            if self.type == "ordering" and set(self.answer) != set(ids):
                raise ValueError("Ordering answer must contain every option exactly once")
        elif self.type == "numeric":
            if isinstance(self.answer, bool) or not isinstance(self.answer, (float, int)) or not math.isfinite(self.answer):
                raise ValueError("Numeric answer must be finite")
            if ids:
                raise ValueError("Numeric questions have no options")
        elif self.type == "short_fill":
            if isinstance(self.answer, str):
                if not self.answer.strip():
                    raise ValueError("Short fill requires a nonempty answer")
            elif not isinstance(self.answer, list) or not self.answer or any(not isinstance(item, str) or not item.strip() for item in self.answer):
                raise ValueError("Short fill requires a string or nonempty accepted answer list")
            if ids:
                raise ValueError("Short fill questions have no options")
        elif self.type == "matching":
            if len(ids) < 2 or not isinstance(self.answer, dict) or set(self.answer) != set(ids):
                raise ValueError("Matching needs one mapping per option ID")
            if any(not isinstance(value, str) or not value.strip() for value in self.answer.values()):
                raise ValueError("Matching targets must be nonempty text")
        elif self.type == "short_answer":
            if not isinstance(self.answer, dict) or not self.answer.get("rubric"):
                raise ValueError("Open answers require an explicit rubric")
            if ids:
                raise ValueError("Open answer questions have no options")
        if any(not hint.strip() or len(hint) > 1500 for hint in self.hints):
            raise ValueError("Hints must be nonempty and bounded")
        if self.template is not None:
            if set(self.template) != {"variants"}:
                raise ValueError("Templates only support an explicit variants list; generated code is forbidden")
            variants = self.template["variants"]
            if not isinstance(variants, list) or not 2 <= len(variants) <= 20:
                raise ValueError("A template needs 2–20 prevalidated variants")
            for variant in variants:
                if not isinstance(variant, dict) or set(variant) != {"presentation", "answer_key"}:
                    raise ValueError("Variant must contain only presentation and answer_key")
                presentation, answer_key = variant["presentation"], variant["answer_key"]
                if not isinstance(presentation, dict) or not isinstance(answer_key, dict):
                    raise ValueError("Variant presentation and answer_key must be objects")
                if set(presentation) - {"prompt", "options"} or set(answer_key) - {"answer", "explanation", "hints", "tolerance"}:
                    raise ValueError("Variant cannot change question type, objective or run code")
                if not presentation.get("prompt") or "answer" not in answer_key or not answer_key.get("explanation"):
                    raise ValueError("Variant needs prompt, answer and explanation")
                # Run precisely the same question/answer rules on every immutable variant.
                raw = self.model_dump(mode="json", exclude={"template"})
                raw.update(presentation)
                raw.update(answer_key)
                LearningQuestion.model_validate(raw)
        return self


class LearningUnitContent(ContentModel):
    id: UUID
    topic_id: UUID
    code: str = Field(min_length=3, max_length=120, pattern=r"^[A-Z0-9][A-Z0-9_.-]+$")
    title: str = Field(min_length=5, max_length=250)
    estimated_minutes: int = Field(ge=15, le=45)
    difficulty: int = Field(default=1, ge=1, le=5)
    objectives: list[LearningObjective] = Field(min_length=1, max_length=5)
    prerequisites: list[str] = Field(default_factory=list, max_length=10)
    blocks: list[LearningBlock] = Field(min_length=2, max_length=20)
    questions: list[LearningQuestion] = Field(min_length=6, max_length=30)
    source_manifest: list[SourceManifestEntry] = Field(min_length=1, max_length=10)
    schema_version: Literal[1] = 1
    version: int = Field(default=1, ge=1, le=100000)
    status: Literal["draft", "published", "retired"] = "draft"
    origin: str = Field(default="manual_original", min_length=3, max_length=120)
    grade: int = Field(ge=6, le=9)
    subject_code: str = Field(min_length=2, max_length=80)
    order_index: int = Field(default=1, ge=1)
    completion_policy: Literal["assessment_required", "activity_evidence"] = "assessment_required"

    @model_validator(mode="after")
    def validate_integrity(self):
        keys = [objective.key for objective in self.objectives]
        block_ids = [block.id for block in self.blocks]
        question_ids = [question.id for question in self.questions]
        if len(keys) != len(set(keys)) or len(block_ids) != len(set(block_ids)) or len(question_ids) != len(set(question_ids)):
            raise ValueError("Objective, block and question IDs must be unique")
        if any(question.objective_key not in keys for question in self.questions):
            raise ValueError("Every question must reference a unit objective")
        stages = {stage: [question for question in self.questions if question.stage == stage] for stage in ("warmup", "practice", "exit")}
        if not stages["warmup"] or len(stages["practice"]) < 2 or len(stages["exit"]) < 3:
            raise ValueError("A unit needs 1 warmup, 2 practice and 3 exit questions")
        if self.completion_policy == "activity_evidence" and any(question.type != "short_answer" for question in self.questions):
            raise ValueError("Activity evidence must use reflective short-answer rubrics, not scored quiz questions")
        if {question.objective_key for question in stages["exit"]} != set(keys):
            raise ValueError("Exit ticket must cover every objective")
        if not any(block.type == "explanation" for block in self.blocks):
            raise ValueError("A unit needs an explanation block")
        if not any(block.type == "summary" for block in self.blocks):
            raise ValueError("A unit needs a summary block")
        return self


class ContentReviewReceipt(ContentModel):
    unit_id: UUID
    version: int = Field(ge=1)
    content_hash: str = Field(pattern=r"^[a-f0-9]{64}$")
    reviewer: str = Field(min_length=3, max_length=200)
    reviewed_on: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    decision: Literal["approved", "changes_requested"]
    checklist: dict[str, bool]
    notes: str = Field(default="", max_length=4000)
