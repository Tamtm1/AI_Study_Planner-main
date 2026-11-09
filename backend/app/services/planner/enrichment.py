"""Optional AI copy for already allocated planner tasks."""

import json
import logging
import time
import uuid
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.ai.gemini_client import gemini_client

try:
    from google.genai.errors import APIError
except ImportError:
    APIError = None

logger = logging.getLogger(__name__)

EnrichmentMethod = Literal[
    "active_recall", "worked_example", "practice_questions", "flashcards",
    "spaced_practice", "concept_map", "self_explanation",
]

METHODS = [
    "active_recall", "worked_example", "practice_questions", "flashcards",
    "spaced_practice", "concept_map", "self_explanation",
]


class TaskEnrichment(BaseModel):
    model_config = ConfigDict(extra="forbid")

    task_id: uuid.UUID
    method: EnrichmentMethod
    description: str = Field(min_length=12, max_length=400)
    reason: str = Field(min_length=5, max_length=180)


class EnrichmentResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tasks: list[TaskEnrichment] = Field(min_length=1, max_length=100)


REASONS = {
    "REVIEW_DUE": "Chủ đề đã đến hạn ôn tập.",
    "LOW_MASTERY": "Chủ đề cần thêm lượt luyện tập.",
    "WEAK_SUBJECT": "Môn này đang được ưu tiên củng cố.",
    "GOAL_SUBJECT": "Môn này gắn với mục tiêu đã đặt.",
    "LOW_STRENGTH": "Môn này cần thêm thời gian luyện tập.",
    "CURRICULUM_ORDER": "Tiếp tục theo thứ tự chương trình học.",
}


def _fallback(task: dict) -> dict:
    code = task["reason_code"]
    if code == "REVIEW_DUE":
        method = "spaced_practice"
        description = "Tự nhớ lại các ý chính trước, rồi làm một bài ngắn để kiểm tra phần còn quên."
    elif code == "LOW_MASTERY":
        method = "worked_example"
        description = "Xem lại một ví dụ mẫu, che lời giải và tự làm lại từng bước."
    elif code in {"WEAK_SUBJECT", "LOW_STRENGTH"}:
        method = "practice_questions"
        description = "Làm một câu cơ bản trước, kiểm tra lỗi, rồi thử một câu tương tự."
    elif code == "GOAL_SUBJECT":
        method = "self_explanation"
        description = "Giải thích chủ đề bằng lời của mình, sau đó nêu một ví dụ áp dụng."
    else:
        method = "active_recall"
        description = "Ghi lại điều đã nhớ về chủ đề, rồi đối chiếu với mục tiêu học tập."
    return {
        **task,
        "method": method,
        "description": description,
        "ai_reason": REASONS[code],
        "ai_status": "fallback",
    }


def _response_schema() -> dict:
    return {
        "type": "OBJECT",
        "properties": {
            "tasks": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "task_id": {"type": "STRING"},
                        "method": {"type": "STRING", "enum": METHODS},
                        "description": {"type": "STRING"},
                        "reason": {"type": "STRING"},
                    },
                    "required": ["task_id", "method", "description", "reason"],
                },
            },
        },
        "required": ["tasks"],
    }


async def enrich_tasks(tasks: list[dict], request_id: str | None = None,
                       allow_gemini: bool = True) -> list[dict]:
    """Enrich method and copy without allowing AI to change schedule or curriculum."""
    fallback = [_fallback(task) for task in tasks]
    if not tasks:
        return fallback
    if not gemini_client.configured():
        logger.info("gemini_enrichment request_id=%s status=fallback reason=unconfigured task_count=%d",
                    request_id or "-", len(tasks))
        return fallback
    if not allow_gemini:
        logger.info("gemini_enrichment request_id=%s status=fallback reason=quota task_count=%d",
                    request_id or "-", len(tasks))
        return fallback

    safe_input = [{
        "task_id": task["id"],
        "subject": task["subject_name"],
        "topic": task["topic_title"],
        "learning_objective": task["learning_objective"],
        "minutes": task["planned_minutes"],
        "reason_code": task["reason_code"],
        "learner_context": task.get("learner_context", {}),
    } for task in tasks]
    prompt = (
        "Viết gợi ý học tập ngắn bằng tiếng Việt cho từng task trong JSON đầu vào. "
        "Chỉ chọn method trong schema. description là một hướng dẫn cụ thể phù hợp thời lượng; "
        "reason giải thích ngắn reason_code. Giữ nguyên mọi task_id, trả đủ đúng một lần mỗi ID. "
        "Điều chỉnh độ khó, cách giải thích theo lớp, mức hiện tại/mục tiêu và phản hồi gần nhất trong learner_context. "
        "estimated_mastery là ước lượng từ tự đánh giá, không phải điểm kiểm tra. Giá trị null là chưa có dữ liệu. "
        "Không thêm task, không thay đổi môn, Topic, thời lượng, lịch hay mục tiêu. "
        "Chỉ trả JSON theo schema.\nINPUT:\n"
        + json.dumps(safe_input, ensure_ascii=False, separators=(",", ":"))
    )
    started = time.perf_counter()
    try:
        raw = await gemini_client.generate_json(prompt, _response_schema())
        result = EnrichmentResponse.model_validate(raw)
        expected_ids = [uuid.UUID(task["id"]) for task in tasks]
        actual_ids = [item.task_id for item in result.tasks]
        if len(actual_ids) != len(expected_ids) or set(actual_ids) != set(expected_ids):
            raise ValueError("Gemini changed, omitted, or duplicated task IDs")
        by_id = {str(item.task_id): item for item in result.tasks}
        normalized = {}
        for item in result.tasks:
            description = item.description.strip()
            reason = item.reason.strip()
            if len(description) < 12 or not reason:
                raise ValueError("Gemini returned empty task guidance")
            reason_code = reason.rstrip(".!?:").upper()
            if reason_code in REASONS:
                reason = REASONS[reason_code]
            normalized[str(item.task_id)] = (description, reason)
        enriched = [{
            **task,
            "method": by_id[task["id"]].method,
            "description": normalized[task["id"]][0],
            "ai_reason": normalized[task["id"]][1],
            "ai_status": "generated",
        } for task in tasks]
        logger.info("gemini_enrichment request_id=%s status=generated task_count=%d elapsed_ms=%.1f",
                    request_id or "-", len(tasks), (time.perf_counter() - started) * 1000)
        return enriched
    except Exception as exc:
        if APIError is not None and isinstance(exc, APIError):
            logger.warning("gemini_enrichment request_id=%s status=fallback task_count=%d elapsed_ms=%.1f "
                           "error=api_error http_status=%s api_status=%s",
                           request_id or "-", len(tasks), (time.perf_counter() - started) * 1000,
                           exc.code, exc.status)
        else:
            logger.warning("gemini_enrichment request_id=%s status=fallback task_count=%d "
                           "elapsed_ms=%.1f error=%s",
                           request_id or "-", len(tasks), (time.perf_counter() - started) * 1000,
                           type(exc).__name__)
        return fallback
