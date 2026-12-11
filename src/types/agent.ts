import type { DeveloperTrace, ToolExecutionStatus } from "./trace";

export type IntentType =
  | "ATKT_RECOVERY"
  | "STUDY_PLANNING"
  | "WEAKNESS_DIAGNOSIS"
  | "ARTIFACT_LOOKUP"
  | "QUESTION_BANK_IMP"
  | "CONCEPT_EXPLANATION"
  | "UNIVERSITY_RULES"
  | "GENERAL_PROGRESS";

export type SpecialistName = "NONE" | "UZI" | "KABIR" | "LILIC";

export interface SpecialistConsultResult {
  specialist: Exclude<SpecialistName, "NONE">;
  status: "completed" | "error";
  headline: string;
  guidance: string;
  groundedSource: string;
  requiresVerification: boolean;
  latencyMs: number;
}

export type ActionCardType =
  | "SCHEDULE_REVISION"
  | "OPEN_PLUTO_NOTE"
  | "OPEN_KABIR_PACK"
  | "START_QUIZ"
  | "ASK_UZI_RULE";

export interface ActionCardData {
  id: string;
  type: ActionCardType;
  title: string;
  description: string;
  buttonLabel: string;
  badge?: string;
  payload: Record<string, unknown>;
}

export interface ProgressStepItem {
  id: string;
  kind: "intent" | "tool" | "specialist" | "synthesis";
  label: string;
  status: ToolExecutionStatus;
  detail?: string;
  latencyMs?: number;
  cacheHit?: boolean;
}

export type BhaiStreamEvent =
  | { type: "step"; step: ProgressStepItem }
  | { type: "specialist"; consultation: SpecialistConsultResult }
  | { type: "text-delta"; delta: string }
  | { type: "actions"; actions: ActionCardData[] }
  | { type: "trace"; trace: DeveloperTrace }
  | { type: "error"; message: string; recoverable: boolean }
  | { type: "done" };
