"""
Legacy/reference SM-2. Runtime learning uses evidence-v2, not this module.
Reference: https://www.supermemo.com/en/blog/application-of-a-computer-to-improve-the-results-obtained-in-working-with-the-supermemo-method
"""
from dataclasses import dataclass
from datetime import date, timedelta
from math import ceil, isfinite


@dataclass
class SM2Result:
    interval: int          # days until next review
    repetitions: int       # number of successful reviews
    ease_factor: float     # difficulty multiplier (min 1.3)
    next_review_date: date


def calculate_sm2(
    quality: int,          # 0-5: student rating of how well they recalled (5=perfect)
    repetitions: int,      # current repetition count
    ease_factor: float,    # current ease factor (default 2.5)
    interval: int,         # current interval in days
    reference_date: date | None = None,
) -> SM2Result:
    """
    SM-2 algorithm:
    - quality 0-2: failed → reset to beginning
    - quality 3-5: passed → increase interval
    """
    if type(quality) is not int or not 0 <= quality <= 5:
        raise ValueError("quality must be an integer from 0 to 5")
    if type(repetitions) is not int or repetitions < 0:
        raise ValueError("repetitions must be a nonnegative integer")
    if type(interval) is not int or interval < 0 or (repetitions >= 2 and interval < 1):
        raise ValueError("interval must be nonnegative and positive after two reviews")
    if isinstance(ease_factor, bool) or not isinstance(ease_factor, (int, float)) or not isfinite(ease_factor) or ease_factor < 1.3:
        raise ValueError("ease_factor must be finite and at least 1.3")
    if reference_date is not None and type(reference_date) is not date:
        raise ValueError("reference_date must be a date")
    if quality < 3:
        # Failed recall — restart from beginning
        new_repetitions = 0
        new_interval = 1
        new_ease_factor = ease_factor  # don't change ease on failure
    else:
        # Successful recall
        new_repetitions = repetitions + 1
        if repetitions == 0:
            new_interval = 1
        elif repetitions == 1:
            new_interval = 6
        else:
            new_interval = ceil(interval * ease_factor)

        # Update ease factor: EF' = EF + (0.1 - (5-q)*(0.08 + (5-q)*0.02))
        new_ease_factor = ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
        new_ease_factor = max(1.3, new_ease_factor)  # minimum ease factor is 1.3

    next_review = (reference_date or date.today()) + timedelta(days=new_interval)

    return SM2Result(
        interval=new_interval,
        repetitions=new_repetitions,
        ease_factor=round(new_ease_factor, 2),
        next_review_date=next_review,
    )


def difficulty_to_quality(difficulty_rating: int) -> int:
    """
    Convert student's 1-5 difficulty rating to SM-2 quality score (0-5).
    difficulty 1 (very easy) → quality 5 (perfect recall)
    difficulty 5 (very hard) → quality 1 (barely recalled)
    """
    if type(difficulty_rating) is not int or not 1 <= difficulty_rating <= 5:
        raise ValueError("difficulty_rating must be an integer from 1 to 5")
    return 6 - difficulty_rating
