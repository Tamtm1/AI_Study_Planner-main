"""Release scope must hold even if old selections later acquire Topic rows."""

import pytest
from fastapi import HTTPException

from app.services.planner.curriculum_scope import require_supported_curriculum


@pytest.mark.parametrize("code", ["FOREIGN_LANGUAGE_2", "ETHNIC_LANGUAGE"])
def test_optional_language_stays_out_of_scope_when_topics_exist(code: str):
    subjects = [{"subject_id": "subject-1", "code": code, "name": "Optional language"}]
    topics = [{"subject_id": "subject-1"}]

    with pytest.raises(HTTPException) as error:
        require_supported_curriculum(subjects, topics)

    assert error.value.status_code == 422
    assert error.value.detail["code"] == "SUBJECT_OUT_OF_SCOPE"


def test_english_remains_supported():
    subjects = [{"subject_id": "english-1", "code": "FOREIGN_LANGUAGE_1", "name": "Tiếng Anh"}]
    require_supported_curriculum(subjects, [{"subject_id": "english-1"}])
