import type { IntentType, SpecialistName } from "@/types/agent";

export type ToolKey =
  | "get_student_progress"
  | "get_weak_topics"
  | "get_agent_artifacts"
  | "get_study_plan";

export interface IntentClassification {
  intent: IntentType;
  toolsToRun: ToolKey[];
  specialist: SpecialistName;
  subjectFilter?: string;
  studyPlanRange: "today" | "3days" | "week";
  reason: string;
}

const ALIAS_MAP: Array<{ subject: string; patterns: string[] }> = [
  { subject: "Operating Systems", patterns: ["operating systems", "operating system", " os ", "os?"] },
  { subject: "Data Structures", patterns: ["data structures", "data structure", "dsa", " ds "] },
  { subject: "Computer Networks", patterns: ["computer networks", "computer network", " cn "] },
  { subject: "Database Management Systems", patterns: ["database management", "dbms"] },
  { subject: "Digital Logic & Computer Architecture", patterns: ["digital logic", "dlca", "computer architecture"] },
  { subject: "Theory of Computation", patterns: ["theory of computation", "toc", "automata", "turing"] },
];

export function extractSubjectFilter(
  query: string,
  studentSubjects: string[],
): string | undefined {
  const padded = ` ${query.toLowerCase()} `;

  // First prefer exact or partial match against student's enrolled subjects
  for (const subj of studentSubjects) {
    if (padded.includes(subj.toLowerCase())) {
      return subj;
    }
  }

  for (const entry of ALIAS_MAP) {
    const enrolled = studentSubjects.find(
      (s) => s.toLowerCase() === entry.subject.toLowerCase(),
    );
    if (!enrolled) continue;
    if (entry.patterns.some((p) => padded.includes(p.trim()) && (p.includes(" ") ? padded.includes(p) : true))) {
      return enrolled;
    }
  }

  // Fallback check on module-to-subject hints
  if (padded.includes("deadlock") || padded.includes("banker") || padded.includes("paging")) {
    return studentSubjects.find((s) => s.toLowerCase().includes("operating"));
  }
  if (padded.includes("avl") || padded.includes("dijkstra") || padded.includes("bfs") || padded.includes("graph")) {
    return studentSubjects.find((s) => s.toLowerCase().includes("data structures"));
  }
  if (padded.includes("tcp") || padded.includes("bgp") || padded.includes("ospf") || padded.includes("subnet")) {
    return studentSubjects.find((s) => s.toLowerCase().includes("computer networks"));
  }

  return undefined;
}

export function classifyIntent(
  query: string,
  studentSubjects: string[],
): IntentClassification {
  const q = query.toLowerCase();
  const subjectFilter = extractSubjectFilter(query, studentSubjects);
  const studyPlanRange: "today" | "3days" | "week" =
    q.includes("today")
      ? "today"
      : q.includes("week") || q.includes("7 day")
        ? "week"
        : "3days";

  const mentionsAtkt = /\b(atkt|kt|backlog|carry forward|clear my|re-exam|reexam)\b/.test(q);
  const mentionsRules =
    /\b(rule|rules|grace|passing|eligibility|criteria|ordinance|university|condonation|revaluation)\b/.test(
      q,
    );
  const mentionsQbank =
    /\b(question bank|qbank|important questions|imps?|pyq|previous year|viva|formula|generate \d+ questions|practice questions)\b/.test(
      q,
    );
  const mentionsExplain =
    /\b(explain|concept|how does|what is|difference between|step by step|understand|doubt|breakdown|teach me|why does)\b/.test(
      q,
    );
  const mentionsArtifactsOnly =
    /\b(notes?|kabir|pluto|lilic|created|already made|saved|existing|resources|packs)\b/.test(q) &&
    !mentionsAtkt &&
    !mentionsQbank &&
    !q.includes("plan") &&
    !q.includes("study first");
  const mentionsWeakness =
    /\b(weak|weakness|weakest|score|scores|quiz|lab|fix first|struggling|study first|priority|prioritize)\b/.test(
      q,
    );
  const mentionsPlan =
    /\b(plan|schedule|next \d+ days|3 days|today|this week|how much should i study|hours|timeline|days left)\b/.test(
      q,
    );

  if (mentionsAtkt) {
    return {
      intent: "ATKT_RECOVERY",
      toolsToRun: [
        "get_student_progress",
        "get_weak_topics",
        "get_agent_artifacts",
        "get_study_plan",
      ],
      specialist: "UZI",
      subjectFilter,
      studyPlanRange,
      reason: "ATKT recovery query requires full progress, weaknesses, existing artifacts, study schedule, and Uzi eligibility guidance.",
    };
  }

  if (mentionsRules) {
    return {
      intent: "UNIVERSITY_RULES",
      toolsToRun: ["get_student_progress", "get_study_plan"],
      specialist: "UZI",
      subjectFilter,
      studyPlanRange,
      reason: "University policy/passing query routed to Uzi with relevant student academic context.",
    };
  }

  if (mentionsQbank) {
    return {
      intent: "QUESTION_BANK_IMP",
      toolsToRun: ["get_student_progress", "get_weak_topics", "get_agent_artifacts"],
      specialist: "KABIR",
      subjectFilter,
      studyPlanRange,
      reason: "IMP/QBank/PYQ/VIVA request routed to Kabir after checking existing packs and weak topics.",
    };
  }

  if (mentionsExplain) {
    return {
      intent: "CONCEPT_EXPLANATION",
      toolsToRun: ["get_weak_topics", "get_agent_artifacts"],
      specialist: "LILIC",
      subjectFilter,
      studyPlanRange,
      reason: "Concept explanation request routed to Lilic with existing doubts and module scores.",
    };
  }

  if (mentionsArtifactsOnly) {
    return {
      intent: "ARTIFACT_LOOKUP",
      toolsToRun: ["get_agent_artifacts"],
      specialist: "NONE",
      subjectFilter,
      studyPlanRange,
      reason: "Resource/artifact lookup requires only get_agent_artifacts.",
    };
  }

  if (mentionsWeakness && !mentionsPlan) {
    return {
      intent: "WEAKNESS_DIAGNOSIS",
      toolsToRun: ["get_weak_topics", "get_student_progress", "get_study_plan"],
      specialist: "NONE",
      subjectFilter,
      studyPlanRange,
      reason: "Weakness diagnosis prioritizes module quiz/lab scores, material gaps, and task load.",
    };
  }

  if (mentionsPlan) {
    return {
      intent: "STUDY_PLANNING",
      toolsToRun: [
        "get_student_progress",
        "get_weak_topics",
        "get_agent_artifacts",
        "get_study_plan",
      ],
      specialist: "NONE",
      subjectFilter,
      studyPlanRange,
      reason: "Study planning requires remaining material counts, weak modules, existing notes, and upcoming deadlines.",
    };
  }

  return {
    intent: "GENERAL_PROGRESS",
    toolsToRun: ["get_student_progress", "get_weak_topics", "get_study_plan"],
    specialist: "NONE",
    subjectFilter,
    studyPlanRange,
    reason: "General academic check retrieves progress, weak topics, and study plan.",
  };
}
