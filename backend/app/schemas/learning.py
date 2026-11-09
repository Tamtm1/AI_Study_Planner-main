"""Public Learning Engine inputs; answer keys remain inside the Worker."""

import json
import uuid
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator


class LearningEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")
    event_id: uuid.UUID


class AttemptStart(LearningEvent):
    retry: bool = False


class AttemptCheckpoint(LearningEvent):
    revision: int | None = Field(default=None, ge=0)
    step: str = Field(min_length=1, max_length=40)
    completed_blocks: list[str] = Field(default_factory=list, max_length=100)
    drafts: dict[str, Any] = Field(default_factory=dict)

    @field_validator("drafts", "completed_blocks")
    @classmethod
    def bounded_drafts(cls, value):
        if len(json.dumps(value, ensure_ascii=False, allow_nan=False)) > 16000:
            raise ValueError("Checkpoint is too large")
        return value


class LearningResponse(LearningEvent):
    revision: int | None = Field(default=None, ge=0)
    question_id: uuid.UUID
    response: Any

    @field_validator("response")
    @classmethod
    def bounded_response(cls, value):
        if len(json.dumps(value, ensure_ascii=False, allow_nan=False)) > 4000:
            raise ValueError("Response is too large")
        return value


class AttemptSubmit(LearningEvent):
    confidence_rating: int = Field(default=3, ge=1, le=5)
    difficulty_rating: int = Field(default=3, ge=1, le=5)


class AttemptHeartbeat(LearningEvent):
    client_id: uuid.UUID
    elapsed_seconds: int = Field(ge=0, le=35)
    active: bool


class RubricScore(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question_id: uuid.UUID
    key: str = Field(min_length=1, max_length=100)
    score: float = Field(ge=0, le=100, allow_inf_nan=False)


class AttemptReview(LearningEvent):
    version_id: uuid.UUID
    revision: int = Field(ge=0)
    decision: Literal["completed", "revision_requested"]
    criteria: list[RubricScore] = Field(default_factory=list, max_length=200)
    note: str = Field(default="", max_length=2000)


class TutorRequest(LearningEvent):
    action: Literal["explain", "example", "hint", "feedback"]
    message: str = Field(default="", max_length=800)
    question_id: uuid.UUID | None = None
