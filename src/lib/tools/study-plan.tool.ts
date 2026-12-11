import { prisma } from "@/lib/db/prisma";
import {
  GetStudyPlanInputSchema,
  GetStudyPlanOutputSchema,
  type GetStudyPlanInput,
  type GetStudyPlanOutput,
} from "@/lib/schemas/tool.schema";
import {
  calculateDaysRemaining,
  partitionTasksByRange,
} from "@/lib/services/study-plan.service";
import { readCache } from "@/lib/utils/cache";

export async function getStudyPlan(
  rawInput: GetStudyPlanInput,
  options?: { bypassCache?: boolean },
): Promise<{ data: GetStudyPlanOutput; cacheHit: boolean; latencyMs: number }> {
  const startedAt = performance.now();
  const input = GetStudyPlanInputSchema.parse(rawInput);

  const cacheKey = `${input.studentId}:study-plan:${input.range}`;
  if (!options?.bypassCache) {
    const cached = readCache.get<GetStudyPlanOutput>(cacheKey);
    if (cached.hit) {
      return {
        data: cached.value,
        cacheHit: true,
        latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      };
    }
  }

  const student = await prisma.student.findUnique({
    where: { id: input.studentId },
    select: { id: true, weeklyReadingHours: true, weeklyReadingTarget: true },
  });
  if (!student) {
    throw new Error(`Student with id "${input.studentId}" was not found.`);
  }

  const [tasks, exams] = await Promise.all([
    prisma.studyTask.findMany({
      where: { studentId: input.studentId },
      orderBy: { dueDate: "asc" },
    }),
    prisma.exam.findMany({
      where: { studentId: input.studentId },
      orderBy: { examDate: "asc" },
    }),
  ]);

  const now = new Date();
  const partitioned = partitionTasksByRange(tasks, input.range, now);

  const upcomingExams = exams.map((exam) => ({
    id: exam.id,
    subject: exam.subject,
    examDate: exam.examDate.toISOString(),
    examType: exam.examType,
    daysRemaining: calculateDaysRemaining(exam.examDate, now),
  }));

  const studyOpportunities: string[] = [];
  if (partitioned.overdueTasks.length > 0) {
    studyOpportunities.push(
      `Clear ${partitioned.overdueTasks.length} overdue high-priority task(s) first before adding new workload.`,
    );
  }
  const nearestExam = upcomingExams[0];
  if (nearestExam && nearestExam.daysRemaining <= 5) {
    studyOpportunities.push(
      `${nearestExam.subject} (${nearestExam.examType}) is in ${nearestExam.daysRemaining} day(s) — prioritize daily 2–3 hour focused blocks.`,
    );
  }
  const hoursGap = Math.max(
    0,
    Math.round((student.weeklyReadingTarget - student.weeklyReadingHours) * 10) / 10,
  );
  if (hoursGap > 0) {
    studyOpportunities.push(
      `${hoursGap}h remaining to reach your ${student.weeklyReadingTarget}h weekly reading target.`,
    );
  }

  const payload: GetStudyPlanOutput = {
    range: input.range,
    windowStart: partitioned.windowStart,
    windowEnd: partitioned.windowEnd,
    todayTasks: partitioned.todayTasks,
    upcomingTasks: partitioned.upcomingTasks,
    overdueTasks: partitioned.overdueTasks,
    completedTasks: partitioned.completedTasks,
    allTasks: partitioned.allTasks,
    upcomingExams,
    studyOpportunities,
  };

  const validated = GetStudyPlanOutputSchema.parse(payload);
  readCache.set(cacheKey, validated);

  return {
    data: validated,
    cacheHit: false,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
