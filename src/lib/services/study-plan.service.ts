import type { StudyTask } from "@prisma/client";
import type { StudyTaskItem } from "@/types/student";

export function startOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function calculateDaysRemaining(targetDate: Date, now = new Date()): number {
  const todayStart = startOfLocalDay(now).getTime();
  const targetStart = startOfLocalDay(targetDate).getTime();
  return Math.round((targetStart - todayStart) / (1000 * 60 * 60 * 24));
}

export function mapStudyTask(task: StudyTask, now = new Date()): StudyTaskItem {
  const todayStart = startOfLocalDay(now);
  const isCompleted = task.status === "COMPLETED";
  const isOverdue = !isCompleted && task.dueDate.getTime() < todayStart.getTime();

  return {
    id: task.id,
    title: task.title,
    description: task.description,
    subject: task.subject,
    dueDate: task.dueDate.toISOString(),
    status: task.status,
    priority: task.priority,
    isOverdue,
    createdAt: task.createdAt.toISOString(),
  };
}

export function partitionTasksByRange(
  tasks: StudyTask[],
  range: "today" | "3days" | "week",
  now = new Date(),
) {
  const todayStart = startOfLocalDay(now);
  const todayEnd = endOfLocalDay(now);

  const windowDays = range === "today" ? 0 : range === "3days" ? 3 : 7;
  const windowEndDate = new Date(todayEnd);
  windowEndDate.setDate(windowEndDate.getDate() + windowDays);

  const mapped = tasks.map((t) => mapStudyTask(t, now));

  const overdueTasks = mapped.filter((t) => t.isOverdue);
  const completedTasks = mapped.filter((t) => t.status === "COMPLETED");

  const todayTasks = mapped.filter((t) => {
    if (t.status === "COMPLETED" || t.isOverdue) return false;
    const due = new Date(t.dueDate).getTime();
    return due >= todayStart.getTime() && due <= todayEnd.getTime();
  });

  const upcomingTasks = mapped.filter((t) => {
    if (t.status === "COMPLETED" || t.isOverdue) return false;
    const due = new Date(t.dueDate).getTime();
    return due > todayEnd.getTime() && due <= windowEndDate.getTime();
  });

  return {
    windowStart: todayStart.toISOString(),
    windowEnd: windowEndDate.toISOString(),
    todayTasks,
    upcomingTasks,
    overdueTasks,
    completedTasks,
    allTasks: mapped,
  };
}
