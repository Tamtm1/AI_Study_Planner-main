"""Learning sessions, evidence-based completion and scoped Tutor endpoints."""

import uuid
from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import get_current_parent, get_current_student, get_current_user
from app.core.config import settings
from app.models.user import User
from app.schemas.learning import (
    AttemptCheckpoint,
    AttemptHeartbeat,
    AttemptReview,
    AttemptStart,
    AttemptSubmit,
    LearningEvent,
    LearningResponse,
    TutorRequest,
)
from app.services.learning.attempt_service import learning_command
from app.services.learning.tutor import learning_status, tutor_reply
from app.utils.response import ok

router = APIRouter(tags=["Learning"])
Student = Annotated[User, Depends(get_current_student)]
Actor = Annotated[User, Depends(get_current_user)]
Parent = Annotated[User, Depends(get_current_parent)]


def require_learning():
    if settings.DATA_BACKEND != "d1" or not settings.LEARNING_ENGINE_ENABLED:
        raise HTTPException(status_code=503, detail="LEARNING_ENGINE_DISABLED")


@router.get("/learning/status")
async def status(_: Actor):
    return ok(data=learning_status())


@router.get("/learning/catalog")
async def catalog(user: Actor, student_id: uuid.UUID):
    require_learning()
    return ok(data=await learning_command("catalog", str(user.id), student_id=str(student_id)))


@router.get("/study-tasks/{task_id}/learning-session")
async def session(task_id: uuid.UUID, user: Actor):
    require_learning()
    return ok(data=await learning_command("session", str(user.id), task_id=str(task_id)))


@router.post("/study-tasks/{task_id}/attempts")
async def start_attempt(task_id: uuid.UUID, payload: AttemptStart, student: Student):
    require_learning()
    return ok(data=await learning_command("start", str(student.id), task_id=str(task_id),
                                         **payload.model_dump(mode="json")))


@router.get("/learning-attempts/{attempt_id}")
async def attempt(attempt_id: uuid.UUID, user: Student):
    require_learning()
    return ok(data=await learning_command("attempt", str(user.id), attempt_id=str(attempt_id)))


@router.put("/learning-attempts/{attempt_id}/checkpoint")
async def checkpoint(attempt_id: uuid.UUID, payload: AttemptCheckpoint, student: Student):
    require_learning()
    return ok(data=await learning_command("checkpoint", str(student.id), attempt_id=str(attempt_id),
                                         **payload.model_dump(mode="json")))


@router.post("/learning-attempts/{attempt_id}/responses")
async def response(attempt_id: uuid.UUID, payload: LearningResponse, student: Student):
    require_learning()
    return ok(data=await learning_command("response", str(student.id), attempt_id=str(attempt_id),
                                         **payload.model_dump(mode="json")))


@router.post("/learning-attempts/{attempt_id}/heartbeat")
async def heartbeat(attempt_id: uuid.UUID, payload: AttemptHeartbeat, student: Student):
    require_learning()
    return ok(data=await learning_command("heartbeat", str(student.id), attempt_id=str(attempt_id),
                                         **payload.model_dump(mode="json")))


@router.get("/learning-attempts/{attempt_id}/review")
async def review_details(attempt_id: uuid.UUID, parent: Parent):
    require_learning()
    return ok(data=await learning_command("review-details", str(parent.id), attempt_id=str(attempt_id)))


@router.post("/learning-attempts/{attempt_id}/review")
async def review(attempt_id: uuid.UUID, payload: AttemptReview, parent: Parent):
    require_learning()
    return ok(data=await learning_command("review", str(parent.id), attempt_id=str(attempt_id),
                                         **payload.model_dump(mode="json")))


@router.post("/learning-attempts/{attempt_id}/questions/{question_id}/hint")
async def hint(attempt_id: uuid.UUID, question_id: uuid.UUID, payload: LearningEvent, student: Student):
    require_learning()
    return ok(data=await learning_command("hint", str(student.id), attempt_id=str(attempt_id),
                                         question_id=str(question_id), **payload.model_dump(mode="json")))


@router.post("/learning-attempts/{attempt_id}/submit")
async def submit(attempt_id: uuid.UUID, payload: AttemptSubmit, student: Student):
    require_learning()
    return ok(data=await learning_command("submit", str(student.id), attempt_id=str(attempt_id),
                                         **payload.model_dump(mode="json")))


@router.post("/learning-attempts/{attempt_id}/abandon")
async def abandon(attempt_id: uuid.UUID, payload: LearningEvent, student: Student):
    require_learning()
    return ok(data=await learning_command("abandon", str(student.id), attempt_id=str(attempt_id),
                                         **payload.model_dump(mode="json")))


@router.get("/learning-attempts/{attempt_id}/result")
async def result(attempt_id: uuid.UUID, user: Actor):
    require_learning()
    return ok(data=await learning_command("result", str(user.id), attempt_id=str(attempt_id)))


@router.post("/learning-attempts/{attempt_id}/tutor")
async def tutor(attempt_id: uuid.UUID, payload: TutorRequest, student: Student):
    require_learning()
    return ok(data=await tutor_reply(str(attempt_id), str(student.id), payload))


@router.get("/students/{student_id}/learning-report")
async def report(student_id: uuid.UUID, user: Actor,
                 from_date: Annotated[date, Query(alias="from")],
                 to_date: Annotated[date, Query(alias="to")]):
    require_learning()
    if to_date < from_date or (to_date - from_date).days > 62:
        raise HTTPException(status_code=422, detail="Report range must be between 1 and 63 days")
    return ok(data=await learning_command("report", str(user.id), student_id=str(student_id),
                                         from_date=from_date.isoformat(), to_date=to_date.isoformat()))
