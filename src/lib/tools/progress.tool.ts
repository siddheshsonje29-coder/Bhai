import { prisma } from "@/lib/db/prisma";
import {
  GetStudentProgressInputSchema,
  GetStudentProgressOutputSchema,
  type GetStudentProgressInput,
  type GetStudentProgressOutput,
} from "@/lib/schemas/tool.schema";
import { readCache } from "@/lib/utils/cache";

const SUBJECT_ALIASES: Record<string, string[]> = {
  "operating systems": ["os", "operating system", "operating systems"],
  "computer networks": ["cn", "network", "networks", "computer networks"],
  "database management systems": ["dbms", "database", "databases"],
  "data structures": ["ds", "dsa", "data structure", "data structures"],
  "digital logic & computer architecture": ["dlca", "digital logic", "computer architecture"],
  "theory of computation": ["toc", "automata", "theory of computation"],
};

export function matchesSubjectFilter(subjectName: string, filter?: string): boolean {
  if (!filter || filter.trim().length === 0) return true;
  const normName = subjectName.toLowerCase();
  const normFilter = filter.trim().toLowerCase();
  if (normName.includes(normFilter) || normFilter.includes(normName)) {
    return true;
  }
  const aliases = SUBJECT_ALIASES[normName] ?? [];
  return aliases.some((alias) => normFilter === alias || normFilter.includes(alias));
}

function safePercent(read: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((read / total) * 100)));
}

export async function getStudentProgress(
  rawInput: GetStudentProgressInput,
  options?: { bypassCache?: boolean },
): Promise<{ data: GetStudentProgressOutput; cacheHit: boolean; latencyMs: number }> {
  const startedAt = performance.now();
  const input = GetStudentProgressInputSchema.parse(rawInput);

  const cacheKey = `${input.studentId}:progress:${input.subject?.toLowerCase() ?? "all"}`;
  if (!options?.bypassCache) {
    const cached = readCache.get<GetStudentProgressOutput>(cacheKey);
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
    include: {
      subjects: {
        include: {
          materials: true,
        },
        orderBy: { name: "asc" },
      },
    },
  });

  if (!student) {
    throw new Error(`Student with id "${input.studentId}" was not found.`);
  }

  const filteredSubjects = student.subjects.filter((s) =>
    matchesSubjectFilter(s.name, input.subject),
  );

  const subjects = filteredSubjects.map((subject) => {
    const totalPages = subject.materials.reduce((acc, m) => acc + m.totalPages, 0);
    const completedPages = subject.materials.reduce((acc, m) => acc + m.readPages, 0);
    const remainingPages = Math.max(0, totalPages - completedPages);

    const pyqs = subject.materials.filter((m) => m.type === "PYQ");
    const totalPyqs = pyqs.length;
    const completedPyqs = pyqs.filter((m) => m.totalPages > 0 && m.readPages >= m.totalPages).length;
    const remainingPyqs = Math.max(0, totalPyqs - completedPyqs);

    const sumType = (type: string) => {
      const items = subject.materials.filter((m) => m.type === type);
      const tot = items.reduce((acc, m) => acc + m.totalPages, 0);
      const read = items.reduce((acc, m) => acc + m.readPages, 0);
      return { tot, read, pct: safePercent(read, tot) };
    };

    const bhNotes = sumType("BH_NOTES");
    const viva = sumType("VIVA");
    const qbank = sumType("QBANK");

    return {
      subjectId: subject.id,
      subjectName: subject.name,
      code: subject.code,
      overallProgressPercent: safePercent(completedPages, totalPages),
      totalPages,
      completedPages,
      remainingPages,
      completedPyqs,
      remainingPyqs,
      totalPyqs,
      vivaCompletionPercent: viva.pct,
      qbankCompletionPercent: qbank.pct,
      bhNotesCompletionPercent: bhNotes.pct,
      bhNotesCompletedPages: bhNotes.read,
      bhNotesRemainingPages: Math.max(0, bhNotes.tot - bhNotes.read),
      bhNotesTotalPages: bhNotes.tot,
      materials: subject.materials.map((m) => ({
        id: m.id,
        type: m.type,
        title: m.title,
        totalPages: m.totalPages,
        readPages: m.readPages,
        completionPercent: safePercent(m.readPages, m.totalPages),
        remainingPages: Math.max(0, m.totalPages - m.readPages),
      })),
    };
  });

  const payload: GetStudentProgressOutput = {
    student: {
      id: student.id,
      name: student.name,
      semester: student.semester,
      branch: student.branch,
      university: student.university,
      avatar: student.avatar,
      weeklyReadingHours: student.weeklyReadingHours,
      weeklyReadingTarget: student.weeklyReadingTarget,
      studyStreak: student.studyStreak,
    },
    aggregationMethod:
      "Page-weighted overall subject progress: sum(readPages) / sum(totalPages) * 100 across BH Notes, PYQs, VIVA, QBank, and LMR, reported alongside separate per-material percentages.",
    subjects,
  };

  const validated = GetStudentProgressOutputSchema.parse(payload);
  readCache.set(cacheKey, validated);

  return {
    data: validated,
    cacheHit: false,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
