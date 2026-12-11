import { prisma } from "@/lib/db/prisma";
import { getStudentProgress } from "@/lib/tools/progress.tool";
import { getWeakTopics } from "@/lib/tools/weak-topics.tool";
import { getAgentArtifacts } from "@/lib/tools/artifacts.tool";
import { getStudyPlan } from "@/lib/tools/study-plan.tool";
import { seedDatabase } from "../../../prisma/seed";
import type { StudentDashboardPayload, StudentSummary } from "@/types/student";

let ensureSeededPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  const count = await prisma.student.count();
  if (count > 0) return;

  if (!ensureSeededPromise) {
    ensureSeededPromise = seedDatabase(prisma).finally(() => {
      ensureSeededPromise = null;
    });
  }
  await ensureSeededPromise;
}

export async function listStudents(): Promise<StudentSummary[]> {
  await ensureSeeded();
  return prisma.student.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      semester: true,
      branch: true,
      university: true,
      avatar: true,
      weeklyReadingHours: true,
      weeklyReadingTarget: true,
      studyStreak: true,
    },
  });
}

export async function getStudentDashboard(studentId: string): Promise<StudentDashboardPayload | null> {
  await ensureSeeded();
  const exists = await prisma.student.findUnique({
    where: { id: studentId },
    select: { id: true },
  });
  if (!exists) return null;

  const [progressRes, weakRes, artifactsRes, studyPlanRes] = await Promise.all([
    getStudentProgress({ studentId }),
    getWeakTopics({ studentId }),
    getAgentArtifacts({ studentId }),
    getStudyPlan({ studentId, range: "week" }),
  ]);

  return {
    student: progressRes.data.student,
    aggregationMethod: progressRes.data.aggregationMethod,
    subjects: progressRes.data.subjects,
    weakTopics: weakRes.data,
    artifacts: artifactsRes.data.artifacts,
    studyPlan: {
      todayTasks: studyPlanRes.data.todayTasks,
      upcomingTasks: studyPlanRes.data.upcomingTasks,
      overdueTasks: studyPlanRes.data.overdueTasks,
      completedTasks: studyPlanRes.data.completedTasks,
      allTasks: studyPlanRes.data.allTasks,
    },
    exams: studyPlanRes.data.upcomingExams,
  };
}
