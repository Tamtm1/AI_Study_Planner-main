import asyncio
import uuid
from unittest.mock import AsyncMock, patch

import pytest
from fastapi import HTTPException

from app.api.v1.timetable_import import (
    ApplyTimetablePayload,
    apply_timetable,
    scan_timetable_image,
)
from app.core.permissions import UserRole
from app.models.user import User
from app.schemas.planner_inputs import SchoolOrExtraSlot
from app.services.timetable_ocr_service import (
    ExtractedSlot,
    TimetableExtractionResult,
    TimetableOcrError,
    TimetableOcrService,
    normalize_subject_name,
    provider_error_diagnostic,
)


def test_normalize_subject_name():
    # Common abbreviations
    assert normalize_subject_name("LT & Câu") == "Tiếng Việt (Luyện từ và câu)"
    assert normalize_subject_name("TL Văn") == "Tiếng Việt (Tập làm văn)"
    assert normalize_subject_name("Tập đọc") == "Tiếng Việt (Tập đọc)"
    assert normalize_subject_name("Toán") == "Toán"
    assert normalize_subject_name("(Thể Dục)") == "Giáo dục thể chất"
    assert normalize_subject_name("GDTT*") == "Giáo dục tập thể"
    assert normalize_subject_name("Kĩ Thuật") == "Công nghệ"

    # Ignored cells (break, empty, 'N-G-H-I')
    assert normalize_subject_name("N") is None
    assert normalize_subject_name("G") is None
    assert normalize_subject_name("H") is None
    assert normalize_subject_name("Ỉ") is None
    assert normalize_subject_name("nghỉ") is None
    assert normalize_subject_name("") is None
    assert normalize_subject_name("-") is None


def test_extracted_slot_model():
    slot = ExtractedSlot(
        weekday=0,
        session="morning",
        period=1,
        start_time="07:15",
        end_time="08:00",
        subject_name="Chào Cờ",
        raw_text="Chào Cờ",
    )
    assert slot.weekday == 0
    assert slot.period == 1
    assert slot.subject_name == "Chào Cờ"


@pytest.mark.parametrize(("message", "expected"), [
    ("API key not valid. private-secret", "key_invalid"),
    ("API key expired. private-secret", "key_expired"),
    ("Your API key was reported as leaked", "key_blocked"),
    ("User location is not supported for the API use.", "location_unsupported"),
    ("Invalid response_schema parameter", "invalid_schema"),
    ("Unable to process input image", "invalid_image"),
    ("private-image-content", "unknown"),
])
def test_provider_diagnostic_never_logs_raw_message(message, expected):
    error = RuntimeError("private-secret")
    error.message = message
    assert provider_error_diagnostic(error) == expected


def test_build_result_from_ai_data():
    service = TimetableOcrService()
    sample_data = {
        "title": "THỜI KHÓA BIỂU LỚP 4A",
        "grade": 4,
        "class_name": "4A",
        "school_year": "2008 - 2009",
        "slots": [
            {
                "weekday": 0,
                "session": "morning",
                "period": 1,
                "subject_name": "Chào Cờ",
            },
            {
                "weekday": 0,
                "session": "morning",
                "period": 2,
                "subject_name": "Tập đọc",
            },
            {
                "weekday": 4,
                "session": "morning",
                "period": 1,
                "subject_name": "N",
            },
        ],
    }
    result = service._build_result_from_ai_data(sample_data)
    assert result.class_name == "4A"
    assert result.grade == 4
    # The 'N' (Nghỉ) slot should be filtered out by normalize_subject_name
    assert len(result.slots) == 2
    assert result.slots[0].subject_name == "Chào cờ"
    assert result.slots[1].subject_name == "Tiếng Việt (Tập đọc)"


@pytest.mark.asyncio
async def test_scan_unconfigured_never_returns_sample():
    with patch("app.services.timetable_ocr_service.gemini_client.configured", return_value=False):
        with pytest.raises(TimetableOcrError) as caught:
            await TimetableOcrService().extract_from_image_bytes(b"uploaded-image")
    assert caught.value.code == "OCR_NOT_CONFIGURED"
    assert caught.value.status_code == 503


@pytest.mark.asyncio
@pytest.mark.parametrize("provider_error", [RuntimeError("provider failed"), TimeoutError()])
async def test_scan_provider_failure_never_returns_sample(provider_error):
    with (
        patch("app.services.timetable_ocr_service.gemini_client.configured", return_value=True),
        patch("app.services.timetable_ocr_service.gemini_client.generate_json", new_callable=AsyncMock,
              side_effect=provider_error),
    ):
        with pytest.raises(TimetableOcrError) as caught:
            await TimetableOcrService().extract_from_image_bytes(b"uploaded-image")
    assert caught.value.code == "OCR_PROVIDER_FAILED"


@pytest.mark.asyncio
async def test_scan_uses_uploaded_image_and_preserves_detected_class():
    data = {"class_name": "3A3", "grade": 3, "school_year": "2026-2027", "subjects": ["Math", "Art"], "days": [
        {"weekday": 0, "morning": [None, None, None, None, 0], "afternoon": []},
        {"weekday": 4, "morning": [], "afternoon": [None, None, None, 1]},
    ]}
    with (
        patch("app.services.timetable_ocr_service.gemini_client.configured", return_value=True),
        patch("app.services.timetable_ocr_service.gemini_client.generate_json", new_callable=AsyncMock,
              return_value=data) as generate,
    ):
        result = await TimetableOcrService().extract_from_image_bytes(b"new-image", "image/jpeg")
    assert generate.call_args.kwargs["image_bytes"] == b"new-image"
    assert generate.call_args.kwargs["mime_type"] == "image/jpeg"
    assert generate.call_args.kwargs["stream"] is True
    assert result.class_name == "3A3"
    assert result.school_year == "2026-2027"
    assert len(result.slots) == 2
    assert result.slots[0].start_time == "10:45"
    assert result.slots[1].start_time == "16:35"


def test_compact_grid_preserves_blank_periods_and_normalization():
    result = TimetableOcrService()._build_result_from_ai_data({"days": [
        {"weekday": 0, "morning": ["Toán", None, "N", "Tin học"], "afternoon": [None, "Tiếng Anh"]},
    ]})
    assert [(slot.session, slot.period, slot.subject_name) for slot in result.slots] == [
        ("morning", 1, "Toán"), ("morning", 4, "Tin học"), ("afternoon", 2, "Tiếng Anh"),
    ]


@pytest.mark.parametrize("subjects, cell", [
    (["Toán"], 1), (["Toán"], -1), (["Toán"], True), (["Toán"], "0"),
    ([], 0), ([""], 0), ([None], 0), ("Toán", 0),
])
def test_dictionary_grid_rejects_invalid_references(subjects, cell):
    with pytest.raises(ValueError):
        TimetableOcrService()._build_result_from_ai_data({"subjects": subjects, "days": [
            {"weekday": 0, "morning": [cell], "afternoon": []},
        ]})


def test_dictionary_grid_matches_all_45_cells_of_3a3_sample():
    morning = [
        ["Chào cờ", "Toán", "Tiếng Việt", "Tiếng Anh", "Tự nhiên và Xã hội"],
        ["Tiếng Việt", "Tiếng Anh", "Toán", "Tiếng Việt", "Âm nhạc"],
        ["Toán", "Tiếng Việt", "Khoa học", "Tin học", "Mĩ thuật"],
        ["Tiếng Việt", "Toán", "Tiếng Anh", "Khoa học", "Thể dục"],
        ["Toán", "Tiếng Việt", "Tự nhiên và Xã hội", "Đạo đức", "Thư viện"],
    ]
    afternoon = [
        ["Luyện Toán", "Mĩ thuật", "Hoạt động trải nghiệm", "Sinh hoạt lớp"],
        ["Kĩ năng sống", "Thể dục", "Đọc sách thư viện", "Ôn tập"],
        ["Luyện Tiếng Việt", "Âm nhạc", "STEM", "Sinh hoạt lớp"],
        ["Luyện Toán", "Tin học", "Kĩ năng sống", "Ôn tập"],
        ["Hoạt động tập thể", "Luyện Tiếng Việt", "Câu lạc bộ", "Sinh hoạt lớp"],
    ]
    subjects = list(dict.fromkeys(name for rows in (morning, afternoon) for row in rows for name in row))
    days = [{"weekday": day, "morning": morning[day], "afternoon": afternoon[day]} for day in range(5)]
    indexed_days = [{"weekday": day["weekday"],
                     "morning": [subjects.index(name) for name in day["morning"]],
                     "afternoon": [subjects.index(name) for name in day["afternoon"]]} for day in days]
    service = TimetableOcrService()
    expected = service._build_result_from_ai_data({"days": days})
    actual = service._build_result_from_ai_data({"subjects": subjects, "days": indexed_days})
    assert len(actual.slots) == 45
    assert actual == expected


@pytest.mark.parametrize("days", [
    [{"weekday": 0, "morning": ["Math"] * 6, "afternoon": []}],
    [{"weekday": 0, "morning": [], "afternoon": []}] * 2,
    [{"weekday": 7, "morning": [], "afternoon": []}],
    [{"weekday": 0, "morning": [42], "afternoon": []}],
])
def test_compact_grid_rejects_invalid_cells(days):
    with pytest.raises(ValueError):
        TimetableOcrService()._build_result_from_ai_data({"days": days})


@pytest.mark.asyncio
async def test_scan_overlaps_upload_and_ocr_and_keeps_response_contract():
    from io import BytesIO

    from starlette.datastructures import Headers, UploadFile

    upload_started, ocr_started = asyncio.Event(), asyncio.Event()
    image = UploadFile(file=BytesIO(b"same-image"), filename="new.jpg",
                       headers=Headers({"content-type": "image/jpeg"}))
    slot = ExtractedSlot(weekday=0, session="morning", period=1, start_time="07:15",
                         end_time="08:00", subject_name="Math")

    async def upload(**kwargs):
        assert kwargs["file_bytes"] == b"same-image"
        upload_started.set()
        await ocr_started.wait()
        return {"secure_url": "https://example.com/new.jpg", "public_id": "new"}

    async def ocr(**kwargs):
        assert kwargs["image_bytes"] == b"same-image"
        ocr_started.set()
        await upload_started.wait()
        return TimetableExtractionResult(class_name="3A3", slots=[slot])

    with (
        patch("app.api.v1.timetable_import.cloudinary_service.upload_image", side_effect=upload),
        patch("app.api.v1.timetable_import.timetable_ocr_service.extract_from_image_bytes", side_effect=ocr),
    ):
        result = await asyncio.wait_for(scan_timetable_image(uuid.uuid4(), image, parent=None), timeout=2)
    assert result["success"] is True
    assert result["data"]["class_name"] == "3A3"
    assert result["data"]["slots"][0]["subject_name"] == "Math"
    assert result["data"]["image_url"] == "https://example.com/new.jpg"


@pytest.mark.asyncio
async def test_scan_cancels_ocr_if_upload_fails():
    from io import BytesIO

    from starlette.datastructures import Headers, UploadFile

    ocr_started, ocr_cancelled = asyncio.Event(), asyncio.Event()
    image = UploadFile(file=BytesIO(b"image"), filename="new.jpg",
                       headers=Headers({"content-type": "image/jpeg"}))

    async def upload(**kwargs):
        await ocr_started.wait()
        raise RuntimeError("upload failed")

    async def ocr(**kwargs):
        ocr_started.set()
        try:
            await asyncio.Event().wait()
        finally:
            ocr_cancelled.set()

    with (
        patch("app.api.v1.timetable_import.cloudinary_service.upload_image", side_effect=upload),
        patch("app.api.v1.timetable_import.timetable_ocr_service.extract_from_image_bytes", side_effect=ocr),
    ):
        with pytest.raises(HTTPException) as caught:
            await asyncio.wait_for(scan_timetable_image(uuid.uuid4(), image, parent=None), timeout=2)
    assert caught.value.status_code == 502
    assert ocr_cancelled.is_set()


@pytest.mark.asyncio
@pytest.mark.parametrize("slots", [[], [
    {"weekday": 0, "session": "morning", "period": 9, "subject_name": "Math"},
]])
async def test_scan_rejects_empty_or_unsupported_result(slots):
    with (
        patch("app.services.timetable_ocr_service.gemini_client.configured", return_value=True),
        patch("app.services.timetable_ocr_service.gemini_client.generate_json", new_callable=AsyncMock,
              return_value={"slots": slots}),
    ):
        with pytest.raises(TimetableOcrError) as caught:
            await TimetableOcrService().extract_from_image_bytes(b"image")
    assert caught.value.status_code == 422


@pytest.mark.asyncio
async def test_scan_api_returns_error_when_ocr_fails():
    from io import BytesIO

    from starlette.datastructures import Headers, UploadFile

    image = UploadFile(file=BytesIO(b"image"), filename="new.jpg",
                       headers=Headers({"content-type": "image/jpeg"}))
    with (
        patch("app.api.v1.timetable_import.cloudinary_service.upload_image", new_callable=AsyncMock,
              return_value={"secure_url": "https://example.com/new.jpg", "public_id": "new"}),
        patch("app.api.v1.timetable_import.timetable_ocr_service.extract_from_image_bytes",
              new_callable=AsyncMock, side_effect=TimetableOcrError("OCR_PROVIDER_FAILED", "OCR failed")),
        patch("app.api.v1.timetable_import.d1_adapter.call", new_callable=AsyncMock) as db_call,
    ):
        with pytest.raises(HTTPException) as caught:
            await scan_timetable_image(uuid.uuid4(), image, parent=None)
    assert caught.value.status_code == 502
    assert caught.value.headers["X-OCR-Error"] == "OCR_PROVIDER_FAILED"
    db_call.assert_not_awaited()


@pytest.mark.asyncio
async def test_gemini_sdk_receives_image_bytes_and_closes_transport():
    from types import SimpleNamespace
    from unittest.mock import MagicMock

    from app.ai.gemini_client import gemini_client

    transport = SimpleNamespace(
        models=SimpleNamespace(generate_content=AsyncMock(return_value=SimpleNamespace(text='{"slots": []}'))),
        aclose=AsyncMock(),
    )
    sdk_client = MagicMock(return_value=SimpleNamespace(aio=transport))
    with (
        patch.object(gemini_client, "configured", return_value=True),
        patch("app.ai.gemini_client.genai.Client", sdk_client),
    ):
        await gemini_client.generate_json("Read this image", {"type": "OBJECT"},
                                          image_bytes=b"actual-upload", mime_type="image/jpeg")
    content = transport.models.generate_content.call_args.kwargs["contents"]
    assert content[0].inline_data.data == b"actual-upload"
    assert content[0].inline_data.mime_type == "image/jpeg"
    assert content[1] == "Read this image"
    transport.aclose.assert_awaited_once()


@pytest.mark.asyncio
async def test_apply_timetable_old_worker_fails_without_per_slot_fallback():
    student_id = uuid.uuid4()
    parent = User(
        id=uuid.uuid4(),
        email="p@example.com",
        full_name="Parent",
        role=UserRole.PARENT,
        is_active=True,
        hashed_password="x",
    )
    payload = ApplyTimetablePayload(
        mode="replace",
        slots=[
            SchoolOrExtraSlot(
                weekday=0,
                start_time="07:15",
                end_time="08:00",
                subject_name="Toán",
            ),
        ],
    )

    calls = []

    async def mock_call(path, data):
        calls.append((path, data))
        if path == "/internal/schedules/school/import":
            raise HTTPException(status_code=404, detail="Not found")
        if path == "/internal/schedules/school/list":
            return {"slots": [{"id": "old-1"}]}
        if path == "/internal/schedules/school/delete":
            return {"id": data["id"]}
        if path == "/internal/schedules/school/create":
            return {"id": data["id"]}
        return {}

    with (
        patch("app.api.v1.timetable_import.settings") as mock_settings,
        patch("app.api.v1.timetable_import.d1_adapter") as mock_d1,
    ):
        mock_settings.DATA_BACKEND = "d1"
        mock_d1.call = AsyncMock(side_effect=mock_call)
        with pytest.raises(HTTPException) as caught:
            await apply_timetable(student_id=student_id, payload=payload, parent=parent, db=None)
        assert caught.value.status_code == 503
        paths = [c[0] for c in calls]
        assert paths == ["/internal/schedules/school/import"]
