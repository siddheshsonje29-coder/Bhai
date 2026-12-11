"use client";

import { CalendarCheck, CheckSquare, Square } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { StudyTaskItem } from "@/types/student";

function TaskGroup({
  title,
  tasks,
  badgeVariant,
  onToggleTask,
  updatingTaskId,
}: {
  title: string;
  tasks: StudyTaskItem[];
  badgeVariant: "danger" | "indigo" | "neutral" | "success";
  onToggleTask: (task: StudyTaskItem) => void;
  updatingTaskId: string | null;
}) {
  if (tasks.length === 0) return null;

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-600">{title}</span>
        <Badge variant={badgeVariant}>{tasks.length}</Badge>
      </div>
      <div className="space-y-1.5">
        {tasks.map((task) => {
          const isCompleted = task.status === "COMPLETED";
          const isBusy = updatingTaskId === task.id;
          return (
            <div
              key={task.id}
              className={cn(
                "flex items-start gap-2 rounded-lg border p-2 transition-colors",
                task.isOverdue
                  ? "border-rose-200 bg-rose-50/50"
                  : isCompleted
                    ? "border-slate-100 bg-slate-50/60 opacity-75"
                    : "border-slate-100 bg-white",
              )}
            >
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onToggleTask(task)}
                aria-label={`Mark "${task.title}" as ${isCompleted ? "pending" : "completed"}`}
                className="mt-0.5 shrink-0 text-indigo-700 hover:text-indigo-900 cursor-pointer disabled:opacity-50"
              >
                {isCompleted ? (
                  <CheckSquare className="h-4 w-4 text-emerald-600" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <div
                  className={cn(
                    "text-xs font-medium text-slate-900",
                    isCompleted && "line-through text-slate-500",
                  )}
                >
                  {task.title}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                  <span>{task.subject}</span>
                  <span>•</span>
                  <span>Due {new Date(task.dueDate).toLocaleDateString()}</span>
                  <Badge
                    variant={
                      task.priority === "HIGH"
                        ? "danger"
                        : task.priority === "MEDIUM"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {task.priority}
                  </Badge>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StudyPlan({
  todayTasks,
  upcomingTasks,
  overdueTasks,
  completedTasks,
  onToggleTask,
  updatingTaskId,
}: {
  todayTasks: StudyTaskItem[];
  upcomingTasks: StudyTaskItem[];
  overdueTasks: StudyTaskItem[];
  completedTasks: StudyTaskItem[];
  onToggleTask: (task: StudyTaskItem) => void;
  updatingTaskId: string | null;
}) {
  const total =
    todayTasks.length +
    upcomingTasks.length +
    overdueTasks.length +
    completedTasks.length;

  return (
    <Card className="p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <CalendarCheck className="h-3.5 w-3.5 text-indigo-700" />
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            My Study Plan
          </h4>
        </div>
        <span className="text-[11px] text-slate-400">{total} tasks</span>
      </div>

      {total === 0 ? (
        <p className="text-xs text-slate-500">No study tasks scheduled yet.</p>
      ) : (
        <div className="space-y-3">
          <TaskGroup
            title="Overdue"
            tasks={overdueTasks}
            badgeVariant="danger"
            onToggleTask={onToggleTask}
            updatingTaskId={updatingTaskId}
          />
          <TaskGroup
            title="Today"
            tasks={todayTasks}
            badgeVariant="indigo"
            onToggleTask={onToggleTask}
            updatingTaskId={updatingTaskId}
          />
          <TaskGroup
            title="Upcoming (Next 7 Days)"
            tasks={upcomingTasks}
            badgeVariant="neutral"
            onToggleTask={onToggleTask}
            updatingTaskId={updatingTaskId}
          />
          <TaskGroup
            title="Completed"
            tasks={completedTasks}
            badgeVariant="success"
            onToggleTask={onToggleTask}
            updatingTaskId={updatingTaskId}
          />
        </div>
      )}
    </Card>
  );
}
