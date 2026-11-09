"""
API v1 Root Router — aggregates all route modules
"""
from fastapi import APIRouter

from app.api.v1 import (
    auth,
    dashboard,
    goals,
    learning,
    planner_inputs,
    planner_preview,
    progress,
    students,
    study_plans,
    tasks,
    timetable_import,
    users,
)

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(users.router)
api_router.include_router(study_plans.router)
api_router.include_router(goals.router)
api_router.include_router(students.router)
api_router.include_router(planner_preview.router)
api_router.include_router(tasks.router)
api_router.include_router(progress.router)
api_router.include_router(planner_inputs.router)
api_router.include_router(learning.router)
api_router.include_router(timetable_import.router)
