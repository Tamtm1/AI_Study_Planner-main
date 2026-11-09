"""
Unit tests — SM-2 Spaced Repetition Algorithm
"""
from datetime import date

import pytest

from app.ai.spaced_repetition import calculate_sm2, difficulty_to_quality


def test_first_successful_review():
    result = calculate_sm2(quality=4, repetitions=0, ease_factor=2.5, interval=1)
    assert result.interval == 1
    assert result.repetitions == 1
    assert result.ease_factor >= 1.3


def test_second_successful_review():
    result = calculate_sm2(quality=4, repetitions=1, ease_factor=2.5, interval=1)
    assert result.interval == 6
    assert result.repetitions == 2


def test_failed_review_resets():
    result = calculate_sm2(quality=2, repetitions=5, ease_factor=2.5, interval=20)
    assert result.interval == 1
    assert result.repetitions == 0


def test_ease_factor_minimum():
    # Very hard answers should not drop ease factor below 1.3
    result = calculate_sm2(quality=3, repetitions=3, ease_factor=1.4, interval=6)
    assert result.ease_factor >= 1.3


def test_difficulty_to_quality_mapping():
    assert difficulty_to_quality(1) == 5  # very easy → perfect recall
    assert difficulty_to_quality(5) == 1  # very hard → barely recalled
    assert difficulty_to_quality(3) == 3  # medium


def test_ceil_interval_and_reference_day():
    result = calculate_sm2(4, 2, 2.4, 6, reference_date=date(2030, 1, 1))
    assert result.interval == 15
    assert result.next_review_date == date(2030, 1, 16)


@pytest.mark.parametrize("args", [(-1, 0, 2.5, 1), (6, 0, 2.5, 1),
                                  (True, 0, 2.5, 1), (4, -1, 2.5, 1),
                                  (4, 2, float("nan"), 6), (4, 2, 1.2, 6), (4, 2, 2.5, 0)])
def test_invalid_reference_state(args):
    with pytest.raises(ValueError):
        calculate_sm2(*args)
