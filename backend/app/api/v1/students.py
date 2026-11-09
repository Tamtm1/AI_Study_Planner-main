"""Parent-managed child profiles and student self-read."""
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_student, get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.schemas.student import (
    StudentAccountCreate,
    StudentAccountReset,
    StudentCreate,
    StudentUpdate,
)
from app.services.student_service import StudentService
from app.utils.response import ok

router = APIRouter(prefix="/students", tags=["Students"])


async def _sqlite_list_students(db: AsyncSession, parent_user_id: uuid.UUID) -> list[dict]:
    from sqlalchemy import select

    from app.models.student import Parent, ParentStudentLink, Student
    from app.models.user import User as UserModel

    stmt_p = select(Parent).where(Parent.user_id == parent_user_id)
    res_p = await db.execute(stmt_p)
    parent_row = res_p.scalar_one_or_none()
    if not parent_row:
        return []

    stmt = (
        select(Student, UserModel)
        .join(ParentStudentLink, ParentStudentLink.student_id == Student.id)
        .join(UserModel, UserModel.id == Student.user_id)
        .where(ParentStudentLink.parent_id == parent_row.id)
    )
    res = await db.execute(stmt)
    items = []
    for s, u in res.all():
        has_login = not u.email.endswith("@local.studyplanner")
        items.append({
            "id": str(s.id),
            "full_name": u.full_name,
            "grade": s.grade,
            "timezone": "Asia/Ho_Chi_Minh",
            "school_name": s.school_name,
            "has_login": has_login,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        })
    return items


async def _sqlite_create_student(db: AsyncSession, parent_user_id: uuid.UUID, payload: StudentCreate) -> dict:
    import secrets

    from sqlalchemy import select

    from app.core.permissions import UserRole
    from app.core.security import hash_password
    from app.models.student import Parent, ParentStudentLink, Student
    from app.models.user import User as UserModel

    stmt_p = select(Parent).where(Parent.user_id == parent_user_id)
    res_p = await db.execute(stmt_p)
    parent_row = res_p.scalar_one_or_none()
    if not parent_row:
        parent_row = Parent(user_id=parent_user_id)
        db.add(parent_row)
        await db.flush()

    student_user = UserModel(
        email=f"student_{uuid.uuid4().hex[:8]}@local.studyplanner",
        hashed_password=hash_password(secrets.token_urlsafe(16)),
        full_name=payload.full_name,
        role=UserRole.STUDENT,
        is_active=True,
    )
    db.add(student_user)
    await db.flush()

    student_profile = Student(
        user_id=student_user.id,
        grade=payload.grade,
        school_name=payload.school_name,
    )
    db.add(student_profile)
    await db.flush()

    link = ParentStudentLink(parent_id=parent_row.id, student_id=student_profile.id)
    db.add(link)
    await db.commit()

    return {
        "id": str(student_profile.id),
        "full_name": payload.full_name,
        "grade": payload.grade,
        "timezone": payload.timezone,
        "school_name": payload.school_name,
        "has_login": False,
        "created_at": student_profile.created_at.isoformat() if student_profile.created_at else None,
    }


async def _sqlite_get_student(db: AsyncSession, student_id: uuid.UUID) -> dict:
    from sqlalchemy import select

    from app.models.student import Student
    from app.models.user import User as UserModel

    stmt = (
        select(Student, UserModel)
        .join(UserModel, UserModel.id == Student.user_id)
        .where(Student.id == student_id)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=404, detail="Student not found")
    s, u = row
    has_login = not u.email.endswith("@local.studyplanner")
    return {
        "id": str(s.id),
        "full_name": u.full_name,
        "grade": s.grade,
        "timezone": "Asia/Ho_Chi_Minh",
        "school_name": s.school_name,
        "has_login": has_login,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    }


async def _sqlite_provision_account(
    db: AsyncSession,
    student_id: uuid.UUID,
    payload: StudentAccountCreate,
) -> None:
    from sqlalchemy import select

    from app.core.security import hash_password
    from app.models.student import Student
    from app.models.user import User as UserModel

    stmt = (
        select(Student, UserModel)
        .join(UserModel, UserModel.id == Student.user_id)
        .where(Student.id == student_id)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=404, detail="Student not found")
    _, u = row

    email = str(payload.email).strip().lower()
    stmt_check = select(UserModel).where(UserModel.email == email, UserModel.id != u.id)
    res_check = await db.execute(stmt_check)
    if res_check.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    u.email = email
    u.hashed_password = hash_password(payload.password)
    u.is_active = True
    u.is_verified = True
    await db.commit()


async def _sqlite_get_account(db: AsyncSession, student_id: uuid.UUID) -> dict:
    from sqlalchemy import select

    from app.models.student import Student
    from app.models.user import User as UserModel
    stmt = (
        select(Student, UserModel)
        .join(UserModel, UserModel.id == Student.user_id)
        .where(Student.id == student_id)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=404, detail="Student not found")
    _, u = row
    return {"email": u.email}


async def _sqlite_reset_password(
    db: AsyncSession,
    student_id: uuid.UUID,
    payload: StudentAccountReset,
) -> None:
    from sqlalchemy import select

    from app.core.security import hash_password
    from app.models.student import Student
    from app.models.user import User as UserModel

    stmt = (
        select(Student, UserModel)
        .join(UserModel, UserModel.id == Student.user_id)
        .where(Student.id == student_id)
    )
    res = await db.execute(stmt)
    row = res.first()
    if not row:
        raise HTTPException(status_code=404, detail="Student not found")
    _, u = row
    u.hashed_password = hash_password(payload.password)
    await db.commit()


@router.post("", status_code=201)
async def create_student(
    payload: StudentCreate,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        return ok(data=await _sqlite_create_student(db, parent.id, payload), message="Student created")
    return ok(data=await StudentService().create(str(parent.id), payload), message="Student created")


@router.get("")
async def list_students(
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        return ok(data=await _sqlite_list_students(db, parent.id))
    return ok(data=await StudentService().list(str(parent.id)))


@router.get("/me")
async def my_student_profile(
    user: Annotated[User, Depends(get_current_student)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select

        from app.models.student import Student
        stmt = select(Student).where(Student.user_id == user.id)
        res = await db.execute(stmt)
        s = res.scalar_one_or_none()
        if not s:
            raise HTTPException(status_code=404, detail="Student profile not found")
        return ok(data={
            "id": str(s.id),
            "full_name": user.full_name,
            "grade": s.grade,
            "timezone": "Asia/Ho_Chi_Minh",
            "school_name": s.school_name,
            "has_login": True,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        })
    return ok(data=await StudentService().get_own(str(user.id)))


@router.get("/{student_id}")
async def get_student(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        return ok(data=await _sqlite_get_student(db, student_id))
    return ok(data=await StudentService().get(str(student_id), str(user.id)))


@router.patch("/{student_id}")
async def update_student(
    student_id: uuid.UUID,
    payload: StudentUpdate,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select

        from app.models.student import Student
        from app.models.user import User as UserModel
        stmt = (
            select(Student, UserModel)
            .join(UserModel, UserModel.id == Student.user_id)
            .where(Student.id == student_id)
        )
        res = await db.execute(stmt)
        row = res.first()
        if not row:
            raise HTTPException(status_code=404, detail="Student not found")
        s, u = row
        if payload.full_name:
            u.full_name = payload.full_name
        if payload.grade is not None:
            s.grade = payload.grade
        if payload.school_name is not None:
            s.school_name = payload.school_name
        await db.commit()
        has_login = not u.email.endswith("@local.studyplanner")
        return ok(data={
            "id": str(s.id),
            "full_name": u.full_name,
            "grade": s.grade,
            "timezone": payload.timezone or "Asia/Ho_Chi_Minh",
            "school_name": s.school_name,
            "has_login": has_login,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }, message="Student updated")
    return ok(data=await StudentService().update(str(student_id), str(parent.id), payload), message="Student updated")


@router.delete("/{student_id}")
async def archive_student(
    student_id: uuid.UUID,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select

        from app.models.student import Student
        stmt = select(Student).where(Student.id == student_id)
        res = await db.execute(stmt)
        s = res.scalar_one_or_none()
        if s:
            await db.delete(s)
            await db.commit()
        return ok(message="Student archived")
    await StudentService().archive(str(student_id), str(parent.id))
    return ok(message="Student archived")


@router.post("/{student_id}/account", status_code=201)
async def provision_student_account(
    student_id: uuid.UUID,
    payload: StudentAccountCreate,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        await _sqlite_provision_account(db, student_id, payload)
        return ok(message="Student account enabled")
    await StudentService().provision_account(str(student_id), str(parent.id), payload)
    return ok(message="Student account enabled")


@router.get("/{student_id}/account")
async def get_student_account(
    student_id: uuid.UUID,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        return ok(data=await _sqlite_get_account(db, student_id))
    return ok(data=await StudentService().account(str(student_id), str(parent.id)))


@router.post("/{student_id}/account/reset-password")
async def reset_student_password(
    student_id: uuid.UUID,
    payload: StudentAccountReset,
    parent: Annotated[User, Depends(get_current_parent)],
    db: AsyncSession = Depends(get_db),
):
    if settings.DATA_BACKEND != "d1":
        await _sqlite_reset_password(db, student_id, payload)
        return ok(message="Student password reset")
    await StudentService().reset_password(str(student_id), str(parent.id), payload)
    return ok(message="Student password reset")
