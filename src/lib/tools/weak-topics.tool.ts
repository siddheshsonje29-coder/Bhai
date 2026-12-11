import { prisma } from "@/lib/db/prisma";
import {
  GetWeakTopicsInputSchema,
  GetWeakTopicsOutputSchema,
  type GetWeakTopicsInput,
  type GetWeakTopicsOutput,
} from "@/lib/schemas/tool.schema";
import { matchesSubjectFilter } from "@/lib/tools/progress.tool";
import { readCache } from "@/lib/utils/cache";
import type { WeaknessLevel } from "@/types/student";

function classifyWeakness(quizScore: number, combinedScore: number): WeaknessLevel {
  if (quizScore < 40 || combinedScore < 50) return "CRITICAL";
  if (quizScore < 60 || combinedScore < 65) return "WEAK";
  if (combinedScore < 75) return "MODERATE";
  return "STRONG";
}

function buildNextStep(
  moduleName: string,
  subjectName: string,
  quizScore: number,
  labScore: number,
  level: WeaknessLevel,
): string {
  if (level === "CRITICAL") {
    return `Urgent: Review core concepts & solve high-yield numericals for ${moduleName} (${subjectName}) immediately — quiz score is ${quizScore}%.`;
  }
  if (level === "WEAK") {
    return `Practice module QBank and resolve concept doubts in ${moduleName} (quiz ${quizScore}%, lab ${labScore}%).`;
  }
  if (level === "MODERATE") {
    return `Consolidate ${moduleName} with timed PYQ questions to lift quiz score above 75%.`;
  }
  return `Maintain mastery in ${moduleName} with quick LMR revision before the exam.`;
}

export async function getWeakTopics(
  rawInput: GetWeakTopicsInput,
  options?: { bypassCache?: boolean },
): Promise<{ data: GetWeakTopicsOutput; cacheHit: boolean; latencyMs: number }> {
  const startedAt = performance.now();
  const input = GetWeakTopicsInputSchema.parse(rawInput);

  const cacheKey = `${input.studentId}:weak-topics:${input.subject?.toLowerCase() ?? "all"}`;
  if (!options?.bypassCache) {
    const cached = readCache.get<GetWeakTopicsOutput>(cacheKey);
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
    select: { id: true },
  });
  if (!student) {
    throw new Error(`Student with id "${input.studentId}" was not found.`);
  }

  const subjects = await prisma.subject.findMany({
    where: { studentId: input.studentId },
    include: { modules: true },
    orderBy: { name: "asc" },
  });

  const filtered = subjects.filter((s) => matchesSubjectFilter(s.name, input.subject));

  const modules = filtered.flatMap((subject) =>
    subject.modules.map((mod) => {
      const combinedScore = Math.round((0.65 * mod.quizScore + 0.35 * mod.labScore) * 10) / 10;
      const weaknessLevel = classifyWeakness(mod.quizScore, combinedScore);
      return {
        id: mod.id,
        subjectName: subject.name,
        module: mod.module,
        quizScore: mod.quizScore,
        labScore: mod.labScore,
        combinedScore,
        weaknessLevel,
        suggestedNextStep: buildNextStep(
          mod.module,
          subject.name,
          mod.quizScore,
          mod.labScore,
          weaknessLevel,
        ),
      };
    }),
  );

  const subjectSummaries = filtered.map((subject) => {
    const count = subject.modules.length;
    const avgQuiz =
      count > 0
        ? Math.round((subject.modules.reduce((acc, m) => acc + m.quizScore, 0) / count) * 10) / 10
        : 0;
    const avgLab =
      count > 0
        ? Math.round((subject.modules.reduce((acc, m) => acc + m.labScore, 0) / count) * 10) / 10
        : 0;
    const combinedScore = Math.round((0.65 * avgQuiz + 0.35 * avgLab) * 10) / 10;
    return {
      subjectName: subject.name,
      averageQuizScore: avgQuiz,
      averageLabScore: avgLab,
      combinedScore,
      weaknessLevel: classifyWeakness(avgQuiz, combinedScore),
    };
  });

  const weakestModules = [...modules].sort(
    (a, b) => a.quizScore - b.quizScore || a.combinedScore - b.combinedScore,
  );
  const weakestSubjects = [...subjectSummaries].sort(
    (a, b) => a.combinedScore - b.combinedScore,
  );

  const prioritizedRecommendations = weakestModules
    .filter((m) => m.weaknessLevel === "CRITICAL" || m.weaknessLevel === "WEAK")
    .slice(0, 4)
    .map(
      (m, idx) =>
        `P${idx + 1}: ${m.subjectName} — ${m.module} (${m.weaknessLevel}: Quiz ${m.quizScore}%, Lab ${m.labScore}%). ${m.suggestedNextStep}`,
    );

  if (prioritizedRecommendations.length === 0 && weakestModules.length > 0) {
    const lowest = weakestModules[0];
    prioritizedRecommendations.push(
      `No critical weaknesses detected. Focus polish on ${lowest.subjectName} — ${lowest.module} (Quiz ${lowest.quizScore}%, Lab ${lowest.labScore}%).`,
    );
  }

  const payload: GetWeakTopicsOutput = {
    weaknessFormula:
      "Combined Score = 0.65 * Quiz Score + 0.35 * Lab Score. CRITICAL: quiz < 40% or combined < 50%; WEAK: quiz < 60% or combined < 65%; MODERATE: combined < 75%; STRONG: combined >= 75%.",
    subjects: subjectSummaries,
    modules,
    weakestModules,
    weakestSubjects,
    prioritizedRecommendations,
  };

  const validated = GetWeakTopicsOutputSchema.parse(payload);
  readCache.set(cacheKey, validated);

  return {
    data: validated,
    cacheHit: false,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
