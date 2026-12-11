"use client";

import { ProgressOverview } from "./ProgressOverview";
import { SubjectProgress } from "./SubjectProgress";
import { WeakTopics } from "./WeakTopics";
import { AgentArtifacts } from "./AgentArtifacts";
import { StudyPlan } from "./StudyPlan";
import { UpcomingExams } from "./UpcomingExams";
import type {
  ArtifactItem,
  StudentDashboardPayload,
  StudyTaskItem,
} from "@/types/student";

export function StudentSnapshot({
  dashboard,
  loading,
  onOpenArtifact,
  onToggleTask,
  updatingTaskId,
}: {
  dashboard: StudentDashboardPayload | null;
  loading: boolean;
  onOpenArtifact: (artifact: ArtifactItem) => void;
  onToggleTask: (task: StudyTaskItem) => void;
  updatingTaskId: string | null;
}) {
  if (loading && !dashboard) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="p-4 text-xs text-slate-500">
        Select a student persona to inspect live academic metrics.
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3.5">
      <ProgressOverview student={dashboard.student} />
      <UpcomingExams exams={dashboard.exams} />
      <StudyPlan
        todayTasks={dashboard.studyPlan.todayTasks}
        upcomingTasks={dashboard.studyPlan.upcomingTasks}
        overdueTasks={dashboard.studyPlan.overdueTasks}
        completedTasks={dashboard.studyPlan.completedTasks}
        onToggleTask={onToggleTask}
        updatingTaskId={updatingTaskId}
      />
      <SubjectProgress
        subjects={dashboard.subjects}
        aggregationMethod={dashboard.aggregationMethod}
      />
      <WeakTopics modules={dashboard.weakTopics.weakestModules} />
      <AgentArtifacts
        artifacts={dashboard.artifacts}
        onOpenArtifact={onOpenArtifact}
      />
    </div>
  );
}
