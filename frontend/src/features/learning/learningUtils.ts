import type { StudyTask } from "@/types";
import type { Answer } from "./api/learningApi";
export const interactiveTask = (task: StudyTask) => Boolean(task.learningUnitVersionId) || ["interactive", "assessment", "assessment_required", "activity_evidence", "evidence_required", "evidence_v2"].includes(task.completionPolicy ?? "");
export function hasAnswer(value: Answer | undefined): boolean {
  if (value === undefined || value === "" || value == null) return false;
  if (typeof value === "string") return Boolean(value.trim());
  if (typeof value === "number") return Number.isFinite(value);
  if (Array.isArray(value)) return value.length > 0;
  return Object.values(value).length > 0 && Object.values(value).every(Boolean);
}
