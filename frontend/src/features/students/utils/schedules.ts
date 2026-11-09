import type { ScheduleKind } from "../api/plannerInputsApi";

export const scheduleLabels: Record<ScheduleKind, string> = { "school-schedule": "Lịch học ở trường", "extra-classes": "Lớp học thêm", availability: "Thời gian có thể học", "blocked-times": "Ăn, nghỉ và việc khác" };
