import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CreateGoalPayload, DayOfWeek, ExtraClass, Goal, StudyPlan, StudyTask, TimetableSlot } from "@/types";
import { initialMockGoals } from "../data/mockGoals";
import { mockActiveStudyPlan } from "../data/mockPlans";
import { initialMockTasks } from "../data/mockTasks";
import { initialMockExtraClasses, initialMockSchoolSchedule } from "../data/mockTimetable";

/**
 * Mock Data Interactive Zustand Store with Drag & Drop Reschedule & AI Plan Creator
 * Strictly < 200 lines.
 */
interface MockDataState {
  isMockMode: boolean;
  goals: Goal[];
  tasks: StudyTask[];
  plan: StudyPlan;
  schoolSchedule: TimetableSlot[];
  extraClasses: ExtraClass[];

  // Actions
  toggleMockMode: () => void;
  completeTaskWithSm2: (taskId: string, rating: number, feedbackNote?: string) => void;
  updateTaskStatus: (taskId: string, status: StudyTask["status"]) => void;
  rescheduleTask: (taskId: string, targetDay: DayOfWeek) => void;
  addCustomTask: (task: Omit<StudyTask, "id">) => void;
  createNewPlanWithAi: (title: string, subjects: string[], weeklyHours: number) => void;
  addGoal: (payload: CreateGoalPayload) => void;
  deleteGoal: (goalId: string) => void;
  addExtraClass: (payload: Omit<ExtraClass, "id">) => void;
  deleteExtraClass: (classId: string) => void;
  resetToDefaults: () => void;
}

export const useMockStore = create<MockDataState>()(
  persist(
    (set) => ({
      isMockMode: true,
      goals: initialMockGoals,
      tasks: initialMockTasks,
      plan: mockActiveStudyPlan,
      schoolSchedule: initialMockSchoolSchedule,
      extraClasses: initialMockExtraClasses,

      toggleMockMode: () => set((state) => ({ isMockMode: !state.isMockMode })),

      completeTaskWithSm2: (taskId, rating, feedbackNote) => {
        set((state) => {
          const updatedTasks = state.tasks.map((task) => {
            if (task.id !== taskId) return task;
            const prevReps = task.sm2Repetitions || 0;
            const prevEase = task.sm2EaseFactor || 2.5;
            const newEase = Math.max(1.3, prevEase + (0.1 - (5 - rating) * (0.08 + (5 - rating) * 0.02)));
            const newReps = rating >= 3 ? prevReps + 1 : 0;
            const newInterval = newReps <= 1 ? 1 : newReps === 2 ? 6 : Math.round((task.sm2IntervalDays || 6) * newEase);
            const nextDate = new Date();
            nextDate.setDate(nextDate.getDate() + newInterval);

            return {
              ...task,
              status: "completed" as const,
              difficultyRating: rating,
              feedbackNote: feedbackNote || "Hoàn thành theo kế hoạch",
              sm2Repetitions: newReps,
              sm2EaseFactor: Number(newEase.toFixed(2)),
              sm2IntervalDays: newInterval,
              nextReviewDate: nextDate.toISOString().split("T")[0],
            };
          });

          const completedTask = state.tasks.find((t) => t.id === taskId);
          const hoursAdded = (completedTask?.estimatedMinutes || 45) / 60;
          return {
            tasks: updatedTasks,
            plan: { ...state.plan, completedHours: Number((state.plan.completedHours + hoursAdded).toFixed(1)) },
          };
        });
      },

      updateTaskStatus: (taskId, status) => {
        set((state) => ({ tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)) }));
      },

      rescheduleTask: (taskId, targetDay) => {
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, dayKey: targetDay } : t)),
        }));
      },

      addCustomTask: (taskData) => {
        const newTask: StudyTask = { ...taskData, id: `task-${Date.now()}` };
        set((state) => ({ tasks: [newTask, ...state.tasks] }));
      },

      createNewPlanWithAi: (title, subjects, weeklyHours) => {
        set((state) => ({
          plan: {
            ...state.plan,
            title,
            totalPlannedHours: weeklyHours * 4,
            completedHours: 0,
            aiGenerated: true,
            generationNotes: `Kế hoạch tạo bởi Gemini 1.5 Flash tối ưu cho các môn: ${subjects.join(", ")} với cường độ ${weeklyHours}h/tuần.`,
          },
        }));
      },

      addGoal: (payload) => {
        const newGoal: Goal = {
          id: `goal-${Date.now()}`,
          studentId: "std-001",
          title: payload.title,
          description: payload.description,
          subject: payload.subject,
          priority: payload.priority,
          status: "active",
          targetDate: payload.targetDate,
          weeklyHoursTarget: payload.weeklyHoursTarget,
          currentHours: 0,
          progressPercent: 0,
          createdDate: new Date().toISOString().split("T")[0],
        };
        set((state) => ({ goals: [newGoal, ...state.goals] }));
      },

      deleteGoal: (goalId) => {
        set((state) => ({ goals: state.goals.filter((g) => g.id !== goalId) }));
      },

      addExtraClass: (payload) => {
        const newClass: ExtraClass = { ...payload, id: `extra-${Date.now()}` };
        set((state) => ({ extraClasses: [...state.extraClasses, newClass] }));
      },

      deleteExtraClass: (classId) => {
        set((state) => ({ extraClasses: state.extraClasses.filter((c) => c.id !== classId) }));
      },

      resetToDefaults: () => {
        set({
          goals: initialMockGoals,
          tasks: initialMockTasks,
          plan: mockActiveStudyPlan,
          schoolSchedule: initialMockSchoolSchedule,
          extraClasses: initialMockExtraClasses,
        });
      },
    }),
    { name: "ai-study-mock-storage" },
  ),
);
