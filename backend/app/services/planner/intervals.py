"""UTC half-open intervals used by the weekly constraint engine."""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone


@dataclass(frozen=True, order=True)
class Interval:
    start: datetime
    end: datetime

    def __post_init__(self) -> None:
        if self.start.tzinfo is None or self.end.tzinfo is None or self.start >= self.end:
            raise ValueError("Intervals require aware start < end")

    @property
    def minutes(self) -> int:
        return int((self.end - self.start).total_seconds() // 60)


def merge(intervals: list[Interval]) -> list[Interval]:
    ordered = sorted(intervals)
    if not ordered:
        return []
    result = [ordered[0]]
    for current in ordered[1:]:
        previous = result[-1]
        if current.start <= previous.end:
            result[-1] = Interval(previous.start, max(previous.end, current.end))
        else:
            result.append(current)
    return result


def subtract(available: list[Interval], blocked: list[Interval]) -> list[Interval]:
    """Remove the union of blocked periods from the union of available periods."""
    cuts = merge(blocked)
    result: list[Interval] = []
    for window in merge(available):
        cursor = window.start
        for cut in cuts:
            if cut.end <= cursor:
                continue
            if cut.start >= window.end:
                break
            if cut.start > cursor:
                result.append(Interval(cursor, min(cut.start, window.end)))
            cursor = max(cursor, cut.end)
            if cursor >= window.end:
                break
        if cursor < window.end:
            result.append(Interval(cursor, window.end))
    return result


def clip(window: Interval, bounds: Interval) -> Interval | None:
    start, end = max(window.start, bounds.start), min(window.end, bounds.end)
    return Interval(start, end) if start < end else None


def ceil_minute(value: datetime) -> datetime:
    value = value.astimezone(timezone.utc)
    floor = value.replace(second=0, microsecond=0)
    return floor if floor == value else floor + timedelta(minutes=1)
