"""
Timetable Image Upload & AI OCR Import API
Routes:
  POST /api/v1/students/{student_id}/timetable/scan  - Upload image to Cloudinary and OCR via Gemini
  POST /api/v1/students/{student_id}/timetable/apply - Apply/overwrite scanned slots to school_schedules
  GET  /api/v1/students/{student_id}/timetable/image - Get last active timetable image metadata
"""
import asyncio
import logging
import time
import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_parent, get_current_user
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import get_db
from app.models.timetable import DayOfWeek, TimetableSlot
from app.models.user import User
from app.schemas.planner_inputs import SchoolOrExtraSlot
from app.services.cloudinary_service import cloudinary_service
from app.services.timetable_ocr_service import (
    ExtractedSlot,
    TimetableOcrError,
    timetable_ocr_service,
)
from app.utils.response import ok

router = APIRouter(prefix="/students/{student_id}/timetable", tags=["Timetable Import"])
logger = logging.getLogger(__name__)

DAY_MAP = {
    0: DayOfWeek.MONDAY,
    1: DayOfWeek.TUESDAY,
    2: DayOfWeek.WEDNESDAY,
    3: DayOfWeek.THURSDAY,
    4: DayOfWeek.FRIDAY,
    5: DayOfWeek.SATURDAY,
    6: DayOfWeek.SUNDAY,
}


class TimetableScanResponse(BaseModel):
    image_url: str
    public_id: str
    title: str = "Thời khóa biểu"
    grade: int | None = None
    class_name: str | None = None
    school_year: str | None = None
    slots: list[ExtractedSlot]


class ApplyTimetablePayload(BaseModel):
    mode: Literal["replace", "merge"] = "replace"
    image_url: str | None = None
    public_id: str | None = None
    title: str | None = None
    class_name: str | None = None
    school_year: str | None = None
    slots: list[SchoolOrExtraSlot] = Field(min_length=1)


@router.post("/scan")
async def scan_timetable_image(
    student_id: uuid.UUID,
    file: UploadFile = File(...),
    parent: User = Depends(get_current_parent),
):
    """
    Upload timetable photo to Cloudinary and run Gemini Vision OCR
    to extract timetable slots.
    """
    # Validate file extension / content type
    allowed_types = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
    content_type = file.content_type or "image/png"
    if content_type.lower() not in allowed_types and not file.filename.lower().endswith((".jpg", ".jpeg", ".png", ".webp")):
        raise HTTPException(
            status_code=400,
            detail="Định dạng ảnh không hợp lệ. Vui lòng tải file ảnh JPG, PNG hoặc WebP."
        )

    file_bytes = await file.read()
    if len(file_bytes) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Kích thước ảnh vượt quá giới hạn 10MB.")

    # OCR uses the uploaded bytes directly; it does not depend on Cloudinary.
    scan_id = uuid.uuid4().hex
    started = time.perf_counter()

    async def upload_image():
        stage_started = time.perf_counter()
        try:
            return await cloudinary_service.upload_image(
                file_bytes=file_bytes, filename=file.filename or "timetable.png",
                folder=settings.CLOUDINARY_FOLDER,
            )
        except Exception as exc:
            raise HTTPException(status_code=502, detail="Không tải được ảnh lên Cloudinary. Vui lòng thử lại.") from exc
        finally:
            logger.info("timetable_scan scan_id=%s stage=cloudinary elapsed_ms=%.1f",
                        scan_id, (time.perf_counter() - stage_started) * 1000)

    async def extract_image():
        stage_started = time.perf_counter()
        try:
            return await timetable_ocr_service.extract_from_image_bytes(
                image_bytes=file_bytes, mime_type=content_type,
            )
        except TimetableOcrError as exc:
            raise HTTPException(status_code=exc.status_code, detail=str(exc),
                                headers={"X-OCR-Error": exc.code}) from exc
        finally:
            logger.info("timetable_scan scan_id=%s stage=ocr elapsed_ms=%.1f",
                        scan_id, (time.perf_counter() - stage_started) * 1000)

    operations = [asyncio.create_task(upload_image()), asyncio.create_task(extract_image())]
    outcome = "error"
    try:
        cloudinary_res, ocr_result = await asyncio.gather(*operations)
        outcome = "success"
    except BaseException:
        # Cancel local work and close its transport after either stage fails.
        for operation in operations:
            operation.cancel()
        await asyncio.gather(*operations, return_exceptions=True)
        raise
    finally:
        logger.info("timetable_scan scan_id=%s stage=total status=%s bytes=%d elapsed_ms=%.1f",
                    scan_id, outcome, len(file_bytes), (time.perf_counter() - started) * 1000)

    return ok(data=TimetableScanResponse(
        image_url=cloudinary_res["secure_url"],
        public_id=cloudinary_res["public_id"],
        title=ocr_result.title,
        grade=ocr_result.grade,
        class_name=ocr_result.class_name,
        school_year=ocr_result.school_year,
        slots=ocr_result.slots,
    ).model_dump(mode="json"))


@router.post("/apply")
async def apply_timetable(
    student_id: uuid.UUID,
    payload: ApplyTimetablePayload,
    parent: User = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db),
    response: Response = None,
):
    """
    Save approved timetable slots into school_schedules.
    With mode="replace", all existing school slots are wiped and replaced.
    """
    started = time.perf_counter()
    import_id = uuid.uuid4().hex
    slots_data = [slot.model_dump(mode="json") for slot in payload.slots]

    def record_timing(outcome: str):
        elapsed_ms = (time.perf_counter() - started) * 1000
        logger.info("timetable_apply import_id=%s backend=%s mode=%s slots=%d status=%s elapsed_ms=%.1f",
                    import_id, settings.DATA_BACKEND, payload.mode, len(slots_data), outcome, elapsed_ms)
        if response is not None:
            response.headers["Server-Timing"] = f"timetable_apply;dur={elapsed_ms:.1f}"
            response.headers["X-Timetable-Import-ID"] = import_id

    if settings.DATA_BACKEND != "d1":
        # SQLite fallback
        from sqlalchemy import delete
        if payload.mode == "replace":
            await db.execute(delete(TimetableSlot).where(
                TimetableSlot.student_id == student_id,
                TimetableSlot.slot_type == "school",
            ))

        for slot_item in slots_data:
            day_enum = DAY_MAP.get(slot_item["weekday"], DayOfWeek.MONDAY)
            slot_obj = TimetableSlot(
                student_id=student_id,
                day_of_week=day_enum,
                start_time=slot_item["start_time"],
                end_time=slot_item["end_time"],
                subject_name=slot_item.get("subject_name") or slot_item.get("label", ""),
                slot_type="school",
            )
            db.add(slot_obj)
        await db.commit()

        record_timing("success")

        return ok(data={
            "success": True,
            "count": len(slots_data),
            "mode": payload.mode,
            "image_url": payload.image_url,
        }, message=f"Đã lưu thành công {len(slots_data)} tiết học vào thời khóa biểu.")

    # One Worker round trip and one atomic D1 batch for both modes and image metadata.
    # Do not fall back to per-slot requests: that is slow and can leave half a timetable.
    try:
        await d1_adapter.call("/internal/schedules/school/import", {
            "student_id": str(student_id),
            "actor_id": str(parent.id),
            **payload.model_dump(mode="json"),
        })
    except HTTPException as exc:
        record_timing("error")
        if exc.status_code == 404:
            raise HTTPException(status_code=503, detail="D1 Worker chưa hỗ trợ import theo lô. Cần cập nhật Worker cùng phiên bản backend; lịch cũ chưa bị thay đổi.") from exc
        raise
    record_timing("success")

    return ok(data={
        "success": True,
        "count": len(slots_data),
        "mode": payload.mode,
        "image_url": payload.image_url,
    }, message=f"Đã lưu thành công {len(slots_data)} tiết học vào thời khóa biểu.")


@router.get("/image")
async def get_timetable_image(
    student_id: uuid.UUID,
    user: Annotated[User, Depends(get_current_user)],
):
    """
    Get the currently active timetable image metadata for the student.
    """
    if settings.DATA_BACKEND != "d1":
        return ok(data=None)

    try:
        data = await d1_adapter.call(
            "/internal/schedules/timetable/image",
            {
                "student_id": str(student_id),
                "actor_id": str(user.id),
            },
        )
        return ok(data=data)
    except HTTPException as exc:
        if exc.status_code == 404:
            return ok(data=None)
        raise
