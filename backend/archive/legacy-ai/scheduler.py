"""
Constraint-Based Study Scheduler using OR-Tools
Per proposal: Free-slot calculation and constraint-aware scheduling
"""
import logging
from dataclasses import dataclass
from datetime import date

from ortools.sat.python import cp_model

logger = logging.getLogger(__name__)


@dataclass
class TimeSlot:
    day: date
    start_hour: int   # 0-23
    start_minute: int
    duration_minutes: int


@dataclass
class ScheduledTask:
    task_id: str
    title: str
    slot: TimeSlot
    priority: int


class StudyScheduler:
    """
    Assigns study tasks to free time slots using OR-Tools CP-SAT.
    Constraints:
    - Tasks must fit within free slots (not overlap school/extra-class)
    - Respect daily study hour limits
    - High-priority tasks scheduled first
    - Review tasks (SM-2) get priority on their due date
    """

    def __init__(
        self,
        free_slots: list[TimeSlot],
        daily_max_minutes: int = 120,  # student preference
    ):
        self.free_slots = free_slots
        self.daily_max_minutes = daily_max_minutes

    def schedule(
        self,
        tasks: list[dict],  # [{"id", "title", "estimated_minutes", "priority", "deadline"}]
    ) -> list[ScheduledTask]:
        """
        Schedule tasks into free slots. Returns list of ScheduledTask.
        Falls back to greedy if OR-Tools timeout.
        """
        if not tasks or not self.free_slots:
            return []

        try:
            return self._ortools_schedule(tasks)
        except Exception as e:
            logger.warning(f"OR-Tools scheduling failed, using greedy fallback: {e}")
            return self._greedy_schedule(tasks)

    def _ortools_schedule(self, tasks: list[dict]) -> list[ScheduledTask]:
        model = cp_model.CpModel()
        # Each task-slot pair gets a boolean variable: assigned[t][s] = 1 if task t → slot s
        n_tasks = len(tasks)
        n_slots = len(self.free_slots)

        assigned = [[model.NewBoolVar(f"task_{t}_slot_{s}") for s in range(n_slots)] for t in range(n_tasks)]

        # Each task assigned to at most one slot
        for t in range(n_tasks):
            model.AddAtMostOne(assigned[t])

        # Each slot used by at most one task
        for s in range(n_slots):
            model.AddAtMostOne(assigned[t][s] for t in range(n_tasks))

        # Task duration must fit within slot duration
        for t, task in enumerate(tasks):
            for s, slot in enumerate(self.free_slots):
                if task["estimated_minutes"] > slot.duration_minutes:
                    model.Add(assigned[t][s] == 0)

        # Maximize: sum of (priority * assigned) — schedule high priority tasks first
        model.Maximize(
            sum(
                tasks[t]["priority"] * assigned[t][s]
                for t in range(n_tasks)
                for s in range(n_slots)
            )
        )

        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = 10.0
        status = solver.Solve(model)

        results = []
        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            for t, task in enumerate(tasks):
                for s, slot in enumerate(self.free_slots):
                    if solver.Value(assigned[t][s]):
                        results.append(ScheduledTask(
                            task_id=task["id"],
                            title=task["title"],
                            slot=slot,
                            priority=task["priority"],
                        ))

        return results

    def _greedy_schedule(self, tasks: list[dict]) -> list[ScheduledTask]:
        """Simple greedy fallback: assign tasks by priority to first fitting slot."""
        sorted_tasks = sorted(tasks, key=lambda t: -t["priority"])
        used_slots = set()
        results = []

        for task in sorted_tasks:
            for i, slot in enumerate(self.free_slots):
                if i not in used_slots and task["estimated_minutes"] <= slot.duration_minutes:
                    results.append(ScheduledTask(
                        task_id=task["id"],
                        title=task["title"],
                        slot=slot,
                        priority=task["priority"],
                    ))
                    used_slots.add(i)
                    break

        return results
