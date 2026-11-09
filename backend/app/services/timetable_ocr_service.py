"""
Timetable OCR & Extraction Service using Gemini Vision
"""
import logging
import re
from typing import Any, Literal

from pydantic import BaseModel, Field

from app.ai.gemini_client import gemini_client
from app.core.config import settings

logger = logging.getLogger(__name__)

# Standard school period timings in Vietnam
DEFAULT_PERIOD_TIMINGS = {
    "morning": {
        1: ("07:15", "08:00"),
        2: ("08:05", "08:50"),
        3: ("09:05", "09:50"),
        4: ("09:55", "10:40"),
        5: ("10:45", "11:30"),
    },
    "afternoon": {
        1: ("14:00", "14:45"),
        2: ("14:50", "15:35"),
        3: ("15:45", "16:30"),
        4: ("16:35", "17:20"),
    },
}

# Normalization dictionary for common Vietnamese abbreviations
SUBJECT_ALIASES: dict[str, str] = {
    "lt & câu": "Tiếng Việt (Luyện từ và câu)",
    "lt&câu": "Tiếng Việt (Luyện từ và câu)",
    "luyện từ & câu": "Tiếng Việt (Luyện từ và câu)",
    "luyện từ và câu": "Tiếng Việt (Luyện từ và câu)",
    "tl văn": "Tiếng Việt (Tập làm văn)",
    "tlvăn": "Tiếng Việt (Tập làm văn)",
    "tập làm văn": "Tiếng Việt (Tập làm văn)",
    "tập đọc": "Tiếng Việt (Tập đọc)",
    "chính tả": "Tiếng Việt (Chính tả)",
    "kể chuyện": "Tiếng Việt (Kể chuyện)",
    "lt - th": "Tiếng Việt (Thực hành)",
    "lt-th": "Tiếng Việt (Thực hành)",
    "gdtt": "Giáo dục tập thể",
    "gdtt*": "Giáo dục tập thể",
    "chào cờ": "Chào cờ",
    "toán": "Toán",
    "khoa học": "Khoa học",
    "đạo đức": "Đạo đức",
    "âm nhạc": "Âm nhạc",
    "mĩ thuật": "Mĩ thuật",
    "mỹ thuật": "Mĩ thuật",
    "địa lí": "Lịch sử và Địa lí",
    "lịch sử": "Lịch sử và Địa lí",
    "tiếng anh": "Tiếng Anh",
    "tin học": "Tin học",
    "thể dục": "Giáo dục thể chất",
    "kĩ thuật": "Công nghệ",
    "kỹ thuật": "Công nghệ",
    "tiếng việt": "Tiếng Việt",
}

IGNORE_KEYWORDS = {"n", "g", "h", "ỉ", "nghỉ", "nghi", "nghỉ học", "-", "--", ""}


class ExtractedSlot(BaseModel):
    weekday: int = Field(ge=0, le=6, description="0: Thứ 2, 1: Thứ 3, ..., 5: Thứ 7, 6: CN")
    session: Literal["morning", "afternoon"] = Field(description="morning hoặc afternoon")
    period: int = Field(ge=1, le=10, description="Tiết số mấy")
    start_time: str = Field(description="HH:mm")
    end_time: str = Field(description="HH:mm")
    subject_name: str = Field(description="Tên môn học chuẩn")
    raw_text: str | None = None


class TimetableExtractionResult(BaseModel):
    title: str = "Thời khóa biểu"
    grade: int | None = None
    class_name: str | None = None
    school_year: str | None = None
    slots: list[ExtractedSlot] = Field(default_factory=list)


def normalize_subject_name(raw: str) -> str | None:
    cleaned = raw.strip()
    # Strip parentheses e.g. "(Thể Dục)" -> "Thể Dục"
    cleaned = re.sub(r"^[(\[]\s*|\s*[)\]]$", "", cleaned).strip()
    lower = cleaned.lower()
    if lower in IGNORE_KEYWORDS:
        return None
    return SUBJECT_ALIASES.get(lower, cleaned)


class TimetableOcrError(RuntimeError):
    def __init__(self, code: str, message: str, status_code: int = 502):
        super().__init__(message)
        self.code = code
        self.status_code = status_code


def provider_error_diagnostic(exc: Exception) -> str:
    """Only emit known diagnostic categories, never provider text or image data."""
    message = str(getattr(exc, "message", "")).lower()
    checks = (
        ("key_expired", ("api key expired", "api_key_expired")),
        ("key_invalid", ("api key not valid", "api_key_invalid", "invalid api key")),
        ("key_blocked", ("reported as leaked", "api_key_service_blocked", "api key was blocked")),
        ("location_unsupported", ("user location is not supported", "not available in your country")),
        ("billing_required", ("billing", "paid plan")),
        ("invalid_schema", ("response_schema", "response_json_schema", "json schema")),
        ("invalid_image", ("unable to process input image", "invalid image", "mime_type", "mime type")),
        ("invalid_parameter", ("invalid argument", "invalid parameter", "not supported")),
    )
    for category, phrases in checks:
        if any(phrase in message for phrase in phrases):
            return category
    return "unknown"


class TimetableOcrService:
    async def extract_from_image_bytes(
        self,
        image_bytes: bytes,
        mime_type: str = "image/png",
    ) -> TimetableExtractionResult:
        if not gemini_client.configured():
            logger.warning("timetable_ocr status=error code=OCR_NOT_CONFIGURED")
            raise TimetableOcrError(
                "OCR_NOT_CONFIGURED",
                "Chưa cấu hình Gemini để đọc ảnh. Vui lòng kiểm tra API key và model trên server.",
                503,
            )

        prompt = """Read the school timetable in the image. Return only JSON matching the schema.
Copy the Vietnamese subject names exactly; do not invent subjects, classes or dates.
Put each distinct subject name once in subjects. Each timetable cell is its zero-based index in subjects.
Read title, numeric grade, class_name and school_year only if visible; use null for missing metadata.
Return days in weekday order: Monday=0 through Sunday=6. Include only days in the timetable.
For each day, morning and afternoon are arrays of subject indices in PERIOD order, starting at period 1.
Preserve empty/rest/unreadable cells as null so later periods never shift position.
Morning supports periods 1-5, afternoon 1-4. Do not combine cells or repeat subject text in extra fields.
Return subjects=[] and days=[] if the image is not a readable timetable. No explanations or markdown."""

        subject_cell = {"type": "INTEGER", "minimum": 0, "maximum": 62, "nullable": True}
        schema = {
            "type": "OBJECT",
            "properties": {
                "title": {"type": "STRING", "nullable": True},
                "grade": {"type": "INTEGER", "nullable": True},
                "class_name": {"type": "STRING", "nullable": True},
                "school_year": {"type": "STRING", "nullable": True},
                "subjects": {"type": "ARRAY", "maxItems": 63, "items": {"type": "STRING"}},
                "days": {"type": "ARRAY", "maxItems": 7, "items": {
                    "type": "OBJECT",
                    "properties": {
                        "weekday": {"type": "INTEGER", "minimum": 0, "maximum": 6},
                        "morning": {"type": "ARRAY", "maxItems": 5, "items": subject_cell},
                        "afternoon": {"type": "ARRAY", "maxItems": 4, "items": subject_cell},
                    },
                    "required": ["weekday", "morning", "afternoon"],
                }},
            },
            "required": ["subjects", "days"],
        }
        try:
            # Other Gemini models may not support MINIMAL; preserve their defaults.
            fast_thinking = ({"thinking_level": "minimal"}
                             if settings.GEMINI_MODEL.strip() == "gemini-3.5-flash-lite" else {})
            data = await gemini_client.generate_json(
                prompt, schema, max_output_tokens=4096, image_bytes=image_bytes, mime_type=mime_type,
                stream=True,
                **fast_thinking,
            )
        except Exception as exc:
            # Never log provider text: it may contain credentials or image content.
            provider_code = getattr(exc, "code", None)
            logger.warning("timetable_ocr status=error category=%s provider_code=%s diagnostic=%s model=%s",
                           type(exc).__name__, provider_code if isinstance(provider_code, int) else "unknown",
                           provider_error_diagnostic(exc), settings.GEMINI_MODEL)
            raise TimetableOcrError(
                "OCR_PROVIDER_FAILED",
                "Không đọc được ảnh qua Gemini. Vui lòng thử lại; nếu lỗi tiếp diễn, kiểm tra log và cấu hình Gemini trên server.",
            ) from exc
        try:
            result = self._build_result_from_ai_data(data)
            if not result.slots:
                raise ValueError("No timetable slots detected")
        except (ValueError, TypeError, AttributeError, KeyError) as exc:
            logger.warning("timetable_ocr status=error code=OCR_INVALID_RESULT category=%s", type(exc).__name__)
            raise TimetableOcrError(
                "OCR_INVALID_RESULT",
                "Không nhận diện được lịch học hợp lệ trong ảnh. Vui lòng chọn ảnh rõ hơn hoặc nhập lịch thủ công.",
                422,
            ) from exc
        logger.info("timetable_ocr status=success slots=%d", len(result.slots))
        return result

    @staticmethod
    def _expand_days(days: list[dict], subjects: list[str] | None = None) -> list[dict]:
        """Expand compact provider output without shifting empty timetable cells."""
        if not isinstance(days, list) or len(days) > 7:
            raise ValueError("Invalid timetable days")
        if subjects is not None and (
            not isinstance(subjects, list) or len(subjects) > 63
            or any(not isinstance(name, str) or not name.strip() for name in subjects)
        ):
            raise ValueError("Invalid subject dictionary")
        slots = []
        seen = set()
        for day in days:
            weekday = day["weekday"]
            if type(weekday) is not int or not 0 <= weekday <= 6 or weekday in seen:
                raise ValueError("Invalid or duplicate weekday")
            seen.add(weekday)
            for session, timings in DEFAULT_PERIOD_TIMINGS.items():
                cells = day[session]
                if not isinstance(cells, list) or len(cells) > len(timings):
                    raise ValueError("Unsupported period count")
                for period, subject in enumerate(cells, 1):
                    if subject is None:
                        continue
                    if subjects is not None:
                        if type(subject) is not int or not 0 <= subject < len(subjects):
                            raise ValueError("Unknown subject index")
                        subject = subjects[subject]
                    if not isinstance(subject, str):
                        raise ValueError("Invalid subject cell")
                    slots.append({"weekday": weekday, "session": session,
                                  "period": period, "subject_name": subject})
        return slots

    def _build_result_from_ai_data(self, data: dict[str, Any]) -> TimetableExtractionResult:
        title = data.get("title") or "Thời khóa biểu"
        grade = data.get("grade")
        class_name = data.get("class_name")
        school_year = data.get("school_year")

        raw_slots = (self._expand_days(data["days"], data.get("subjects"))
                     if "days" in data else data.get("slots", []))
        validated_slots: list[ExtractedSlot] = []

        for item in raw_slots:
            weekday = item.get("weekday")
            session = item.get("session", "morning").lower()
            period = item.get("period", 1)
            raw_name = item.get("subject_name", "")

            if not isinstance(weekday, int) or weekday < 0 or weekday > 6:
                raise ValueError("Invalid weekday")

            normalized_name = normalize_subject_name(raw_name)
            if not normalized_name:
                continue

            if session not in DEFAULT_PERIOD_TIMINGS or period not in DEFAULT_PERIOD_TIMINGS[session]:
                raise ValueError("Unsupported session or period; cannot assign default times")
            if any(s.weekday == weekday and s.session == session and s.period == period for s in validated_slots):
                raise ValueError("Duplicate timetable cell")
            start_time, end_time = DEFAULT_PERIOD_TIMINGS[session][period]

            validated_slots.append(
                ExtractedSlot(
                    weekday=weekday,
                    session=session,
                    period=period,
                    start_time=start_time,
                    end_time=end_time,
                    subject_name=normalized_name,
                    raw_text=raw_name,
                )
            )

        # Sort slots chronologically
        validated_slots.sort(key=lambda s: (s.weekday, s.start_time, s.period))

        return TimetableExtractionResult(
            title=title,
            grade=grade,
            class_name=class_name,
            school_year=school_year,
            slots=validated_slots,
        )
timetable_ocr_service = TimetableOcrService()
