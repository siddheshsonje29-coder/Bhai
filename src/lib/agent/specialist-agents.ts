import { queryUziDemoRules } from "@/lib/agent/uzi-rules";
import type { SpecialistConsultResult, SpecialistName } from "@/types/agent";
import type {
  GetAgentArtifactsOutput,
  GetStudentProgressOutput,
  GetStudyPlanOutput,
  GetWeakTopicsOutput,
} from "@/lib/schemas/tool.schema";

export interface SpecialistContextInput {
  specialist: Exclude<SpecialistName, "NONE">;
  query: string;
  university: string;
  subject?: string;
  progress?: GetStudentProgressOutput;
  weakTopics?: GetWeakTopicsOutput;
  artifacts?: GetAgentArtifactsOutput;
  studyPlan?: GetStudyPlanOutput;
}

export async function consultSpecialist(
  input: SpecialistContextInput,
): Promise<SpecialistConsultResult> {
  const startedAt = performance.now();

  if (input.specialist === "UZI") {
    const nearestExam = input.studyPlan?.upcomingExams.find((e) =>
      input.subject ? e.subject.toLowerCase().includes(input.subject.toLowerCase()) : true,
    );
    const uzi = queryUziDemoRules(input.university, input.query);

    const examNote = nearestExam
      ? `Exam window context: ${nearestExam.subject} (${nearestExam.examType}) in ${nearestExam.daysRemaining} day(s).`
      : "No imminent exam window matched in slice.";

    return {
      specialist: "UZI",
      status: "completed",
      headline: `Uzi consulted for ${input.university} rules & eligibility`,
      guidance: `${uzi.guidance}\n- ${examNote}`,
      groundedSource: uzi.sourceLabel,
      requiresVerification: uzi.requiresVerification,
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  if (input.specialist === "KABIR") {
    const existingKabir = (input.artifacts?.artifacts ?? []).filter(
      (a) => a.agent === "KABIR",
    );
    const weakFocus = (input.weakTopics?.weakestModules ?? []).slice(0, 2);
    const subjectProgress = input.progress?.subjects[0];

    const existingLine =
      existingKabir.length > 0
        ? `Existing Kabir packs to reuse before generating duplicates: ${existingKabir
            .map((a) => `"${a.title}" (${a.subject})`)
            .join(", ")}.`
        : "No existing Kabir packs found for this topic; safe to generate a targeted IMP set.";

    const weakLine =
      weakFocus.length > 0
        ? `Priority weak modules for IMP targeting: ${weakFocus
            .map((m) => `${m.module} (Quiz ${m.quizScore}%)`)
            .join(", ")}.`
        : "No weak module slice available.";

    const pyqLine = subjectProgress
      ? `PYQ status in ${subjectProgress.subjectName}: ${subjectProgress.completedPyqs}/${subjectProgress.totalPyqs} papers completed.`
      : "";

    return {
      specialist: "KABIR",
      status: "completed",
      headline: `Kabir consulted for QBank, PYQ & high-yield IMPs`,
      guidance: [existingLine, weakLine, pyqLine].filter(Boolean).join("\n"),
      groundedSource: "Brainheaters Kabir QBank & PYQ Analysis Slice",
      requiresVerification: false,
      latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
    };
  }

  // LILIC
  const existingLilic = (input.artifacts?.artifacts ?? []).filter(
    (a) => a.agent === "LILIC" || a.agent === "PLUTO",
  );
  const weakModules = (input.weakTopics?.weakestModules ?? []).slice(0, 2);

  const scaffold = [
    existingLilic.length > 0
      ? `Related saved notes/doubts to build upon: ${existingLilic
          .map((a) => `[${a.agent}] "${a.title}"`)
          .join(", ")}.`
      : "No prior Lilic doubt logged for this topic.",
    weakModules.length > 0
      ? `Student mastery context: ${weakModules
          .map((m) => `${m.module} (Quiz ${m.quizScore}%, Lab ${m.labScore}%)`)
          .join("; ")}.`
      : "",
    "Teaching plan: 1) Intuitive analogy -> 2) Core mechanism/formula -> 3) Worked exam numerical -> 4) Common trap to avoid.",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    specialist: "LILIC",
    status: "completed",
    headline: `Lilic consulted for step-by-step concept breakdown`,
    guidance: scaffold,
    groundedSource: "Brainheaters Lilic Concept Pedagogy & Student Doubt Slice",
    requiresVerification: false,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
