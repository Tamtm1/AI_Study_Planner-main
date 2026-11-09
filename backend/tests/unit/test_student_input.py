import pytest
from pydantic import ValidationError

from app.schemas.auth import RegisterRequest
from app.schemas.planner_inputs import StudentSettings
from app.schemas.student import StudentAccountReset, StudentCreate, StudentUpdate


def test_student_grade_and_timezone_are_validated():
    assert StudentCreate(full_name="Child", grade=7, timezone="Asia/Ho_Chi_Minh").timezone == "Asia/Ho_Chi_Minh"
    for grade in (5, 10):
        with pytest.raises(ValidationError):
            StudentCreate(full_name="Child", grade=grade)
    with pytest.raises(ValidationError):
        StudentCreate(full_name="Child", grade=7, timezone="Invalid/Timezone")


def test_patch_rejects_null_required_fields_and_blank_name():
    for payload in ({"grade": None}, {"timezone": None}, {"full_name": "   "}):
        with pytest.raises(ValidationError):
            StudentUpdate.model_validate(payload)


def test_password_byte_limit_prevents_bcrypt_truncation():
    with pytest.raises(ValidationError):
        RegisterRequest(
            email="parent@example.com",
            password="đ" * 40,
            full_name="Parent",
            role="parent",
        )


def test_child_password_reset_uses_the_same_password_limits():
    assert StudentAccountReset(password="New-password-123!").password == "New-password-123!"
    for password in ("short", "đ" * 40):
        with pytest.raises(ValidationError):
            StudentAccountReset(password=password)


def test_saved_sleep_times_are_validated():
    assert StudentSettings.model_validate({"sleep_start": "22:00", "sleep_end": "06:30"}).sleep_start == "22:00"
    with pytest.raises(ValidationError):
        StudentSettings.model_validate({"sleep_start": "24:00"})
    with pytest.raises(ValidationError):
        StudentSettings.model_validate({"sleep_start": "22:00", "sleep_end": "22:00"})
