"""Release scope for curriculum used by the weekly planner."""

from fastapi import HTTPException

OUT_OF_SCOPE_CODES = frozenset({"FOREIGN_LANGUAGE_2", "ETHNIC_LANGUAGE"})


def require_supported_curriculum(subjects: list[dict], topics: list[dict]) -> None:
    excluded = [subject["name"] for subject in subjects
                if subject.get("code") in OUT_OF_SCOPE_CODES]
    if excluded:
        raise HTTPException(status_code=422, detail={
            "code": "SUBJECT_OUT_OF_SCOPE", "subjects": excluded,
        })
    topic_subject_ids = {topic["subject_id"] for topic in topics}
    missing = [subject["name"] for subject in subjects
               if subject["subject_id"] not in topic_subject_ids]
    if missing:
        raise HTTPException(status_code=422, detail={
            "code": "CURRICULUM_INCOMPLETE", "subjects": missing,
        })
