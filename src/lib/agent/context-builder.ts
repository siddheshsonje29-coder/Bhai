import type { ActionCardData, SpecialistConsultResult } from "@/types/agent";
import type {
  GetAgentArtifactsOutput,
  GetStudentProgressOutput,
  GetStudyPlanOutput,
  GetWeakTopicsOutput,
} from "@/lib/schemas/tool.schema";

export interface GroundedContextParts {
  studentName: string;
  university: string;
  semester: number;
  subjectFocus?: string;
  progress?: GetStudentProgressOutput;
  weakTopics?: GetWeakTopicsOutput;
  artifacts?: GetAgentArtifactsOutput;
  studyPlan?: GetStudyPlanOutput;
  specialist?: SpecialistConsultResult | null;
}

function isoDaysFromNow(days: number, hour = 18): string {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function buildGroundedContextPrompt(parts: GroundedContextParts): string {
  const sections: string[] = [];

  sections.push(
    `STUDENT PROFILE:\n- Name: ${parts.studentName}\n- Semester: ${parts.semester}\n- University: ${parts.university}${parts.subjectFocus ? `\n- Focus Subject: ${parts.subjectFocus}` : ""}`,
  );

  if (parts.progress) {
    const { student, aggregationMethod, subjects } = parts.progress;
    const subjLines = subjects.map(
      (s) =>
        `  * ${s.subjectName} (${s.code}): Overall ${s.overallProgressPercent}% (${s.completedPages}/${s.totalPages} pages, ${s.remainingPages} remaining) | BH Notes ${s.bhNotesCompletionPercent}% (${s.bhNotesCompletedPages}/${s.bhNotesTotalPages} pages, ${s.bhNotesRemainingPages} remaining) | PYQs ${s.completedPyqs}/${s.totalPyqs} completed | VIVA ${s.vivaCompletionPercent}% | QBank ${s.qbankCompletionPercent}%`,
    );
    sections.push(
      `PROGRESS DATA (${aggregationMethod}):\n- Weekly Reading: ${student.weeklyReadingHours}h / ${student.weeklyReadingTarget}h target | Streak: ${student.studyStreak} days\n${subjLines.join("\n")}`,
    );
  }

  if (parts.weakTopics) {
    const modLines = parts.weakTopics.weakestModules.map(
      (m) =>
        `  * [${m.weaknessLevel}] ${m.subjectName} -> ${m.module}: Quiz ${m.quizScore}%, Lab ${m.labScore}% (Combined ${m.combinedScore}%)`,
    );
    sections.push(
      `WEAKNESS ANALYSIS (${parts.weakTopics.weaknessFormula}):\n${modLines.join("\n")}\n- Top Recommendations:\n${parts.weakTopics.prioritizedRecommendations.map((r) => `  - ${r}`).join("\n")}`,
    );
  }

  if (parts.artifacts) {
    const artLines = parts.artifacts.artifacts.map(
      (a) => `  * [${a.agent} | ${a.type}] id="${a.id}" | "${a.title}" (${a.subject}) — Preview: ${a.preview}`,
    );
    sections.push(
      `SAVED AGENT ARTIFACTS (${parts.artifacts.totalCount} total):\n${artLines.length > 0 ? artLines.join("\n") : "  * None found for this filter."}`,
    );
  }

  if (parts.studyPlan) {
    const examLines = parts.studyPlan.upcomingExams.map(
      (e) => `  * ${e.subject} (${e.examType}) in ${e.daysRemaining} day(s)`,
    );
    const overdueLines = parts.studyPlan.overdueTasks.map(
      (t) => `  * [OVERDUE | ${t.priority}] ${t.title} (${t.subject})`,
    );
    const todayLines = parts.studyPlan.todayTasks.map(
      (t) => `  * [TODAY | ${t.priority}] ${t.title} (${t.subject})`,
    );
    const upcomingLines = parts.studyPlan.upcomingTasks.map(
      (t) => `  * [UPCOMING | ${t.priority}] ${t.title} (${t.subject})`,
    );
    sections.push(
      `STUDY PLAN & EXAMS:\n- Upcoming Exams:\n${examLines.join("\n") || "  * None"}\n- Overdue Tasks:\n${overdueLines.join("\n") || "  * None"}\n- Today's Tasks:\n${todayLines.join("\n") || "  * None"}\n- Upcoming Window Tasks:\n${upcomingLines.join("\n") || "  * None"}`,
    );
  }

  if (parts.specialist) {
    sections.push(
      `SPECIALIST CONSULTATION (${parts.specialist.specialist}):\n- Source: ${parts.specialist.groundedSource}\n- Requires Official Verification: ${parts.specialist.requiresVerification}\n- Guidance:\n${parts.specialist.guidance}`,
    );
  }

  return sections.join("\n\n");
}

export function buildRecommendedActions(parts: GroundedContextParts): ActionCardData[] {
  const actions: ActionCardData[] = [];

  const targetSubject =
    parts.subjectFocus ||
    parts.progress?.subjects[0]?.subjectName ||
    parts.weakTopics?.weakestSubjects[0]?.subjectName ||
    "Academic Revision";

  const weakestModule =
    parts.weakTopics?.weakestModules.find((m) =>
      parts.subjectFocus
        ? m.subjectName.toLowerCase().includes(parts.subjectFocus.toLowerCase())
        : true,
    ) ?? parts.weakTopics?.weakestModules[0];

  const subjectProgress = parts.progress?.subjects.find((s) =>
    s.subjectName.toLowerCase().includes(targetSubject.toLowerCase()),
  );

  const matchingExam = parts.studyPlan?.upcomingExams.find((e) =>
    e.subject.toLowerCase().includes(targetSubject.toLowerCase()),
  );

  const isAtkt = matchingExam?.examType.toUpperCase().includes("ATKT") ?? false;
  const shortSubj =
    targetSubject === "Operating Systems"
      ? "OS"
      : targetSubject === "Data Structures"
        ? "DS"
        : targetSubject === "Computer Networks"
          ? "CN"
          : targetSubject;

  // 1. Persisted 3-Day Recovery / Revision Plan card
  if (parts.progress || parts.weakTopics || parts.studyPlan) {
    const modName = weakestModule?.module ?? "Core High-Weightage Modules";
    const remainingNotes = subjectProgress?.bhNotesRemainingPages ?? 10;
    const remainingPyqs = subjectProgress?.remainingPyqs ?? 1;

    const tasks = [
      {
        title: `Day 1: Fix ${modName} & Clear Overdue Revision`,
        description: `Review core concepts & solve targeted numericals in ${modName} (${targetSubject}).`,
        subject: targetSubject,
        dueDate: isoDaysFromNow(0, 20),
        priority: "HIGH" as const,
      },
      {
        title: `Day 2: Finish ${remainingNotes} Remaining BH Notes Pages`,
        description: `Complete remaining BH Notes and practice QBank questions for ${targetSubject}.`,
        subject: targetSubject,
        dueDate: isoDaysFromNow(1, 18),
        priority: "HIGH" as const,
      },
      {
        title:
          remainingPyqs > 0
            ? `Day 3: Solve ${Math.min(2, remainingPyqs)} Timed ${shortSubj} PYQ Paper(s)`
            : `Day 3: Final LMR & VIVA Rapid Recall for ${shortSubj}`,
        description:
          remainingPyqs > 0
            ? `Attempt ${shortSubj} previous year paper under exam conditions and check weak areas.`
            : `Run rapid LMR formula and VIVA recall before exam day.`,
        subject: targetSubject,
        dueDate: isoDaysFromNow(2, 17),
        priority: "HIGH" as const,
      },
    ];

    actions.push({
      id: `action-plan-${shortSubj.toLowerCase()}`,
      type: "SCHEDULE_REVISION",
      title: isAtkt
        ? `Add 3-Day ${shortSubj} ATKT Recovery Plan`
        : `Add 3-Day ${shortSubj} Revision Plan`,
      description: `Creates 3 prioritized study tasks in My Study Plan targeting ${modName} and remaining ${shortSubj} gaps.`,
      buttonLabel: isAtkt
        ? `+ Add 3-Day ${shortSubj} ATKT Recovery Plan`
        : `+ Add 3-Day ${shortSubj} Revision Plan`,
      badge: "Persists to DB",
      payload: {
        type: "SCHEDULE_REVISION",
        tasks,
      },
    });
  }

  // 2. Open actual Pluto note if one exists
  const plutoNote = parts.artifacts?.artifacts.find(
    (a) =>
      a.agent === "PLUTO" &&
      (!parts.subjectFocus ||
        a.subject.toLowerCase().includes(parts.subjectFocus.toLowerCase())),
  ) ?? parts.artifacts?.artifacts.find((a) => a.agent === "PLUTO");

  if (plutoNote) {
    actions.push({
      id: `action-pluto-${plutoNote.id}`,
      type: "OPEN_PLUTO_NOTE",
      title: `Open Saved Pluto Note: ${plutoNote.title}`,
      description: `Reuses your existing ${plutoNote.subject} note instead of generating a duplicate.`,
      buttonLabel: "Open Pluto Note",
      badge: "Saved Pluto",
      payload: {
        type: "OPEN_PLUTO_NOTE",
        artifactId: plutoNote.id,
        subject: plutoNote.subject,
      },
    });
  }

  // 3. Open actual Kabir pack if one exists
  const kabirPack = parts.artifacts?.artifacts.find(
    (a) =>
      a.agent === "KABIR" &&
      (!parts.subjectFocus ||
        a.subject.toLowerCase().includes(parts.subjectFocus.toLowerCase())),
  ) ?? parts.artifacts?.artifacts.find((a) => a.agent === "KABIR");

  if (kabirPack) {
    actions.push({
      id: `action-kabir-${kabirPack.id}`,
      type: "OPEN_KABIR_PACK",
      title: `Open Kabir Pack: ${kabirPack.title}`,
      description: `Practice high-yield exam questions from your saved ${kabirPack.subject} Kabir pack.`,
      buttonLabel: "Open Kabir Pack",
      badge: "Saved Kabir",
      payload: {
        type: "OPEN_KABIR_PACK",
        artifactId: kabirPack.id,
        subject: kabirPack.subject,
      },
    });
  }

  // 4. Start Practice Quiz on weakest module
  if (weakestModule) {
    actions.push({
      id: `action-quiz-${weakestModule.id}`,
      type: "START_QUIZ",
      title: `Start ${weakestModule.module} Practice Quiz`,
      description: `Current quiz score is ${weakestModule.quizScore}%. Run a quick diagnostic drill.`,
      buttonLabel: "Start Practice Quiz",
      badge: `${weakestModule.quizScore}% Quiz`,
      payload: {
        type: "START_QUIZ",
        subject: weakestModule.subjectName,
        module: weakestModule.module,
        questionCount: 5,
      },
    });
  }

  // 5. Consult Uzi on university rules
  if (isAtkt || parts.specialist?.specialist === "UZI") {
    actions.push({
      id: `action-uzi-${shortSubj.toLowerCase()}`,
      type: "ASK_UZI_RULE",
      title: `Consult Uzi on ${parts.university} ATKT Rules`,
      description: `View grounded demo passing & ATKT criteria for ${parts.university}.`,
      buttonLabel: "View Uzi Rule Card",
      badge: "Demo Rules",
      payload: {
        type: "ASK_UZI_RULE",
        university: parts.university,
        topic: `${shortSubj} ATKT & Passing Criteria`,
        question: `What are the ATKT and passing criteria for ${parts.university}?`,
      },
    });
  }

  return actions;
}
