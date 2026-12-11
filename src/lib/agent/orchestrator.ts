import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { executeGeminiWithFallback } from "@/lib/ai/fallback";
import { getGeminiConfig } from "@/lib/ai/gemini";
import { ChatRequestSchema, type ChatRequestInput } from "@/lib/schemas/student.schema";
import { ensureSeeded } from "@/lib/services/student.service";
import { getAgentArtifacts } from "@/lib/tools/artifacts.tool";
import { getStudentProgress } from "@/lib/tools/progress.tool";
import { getStudyPlan } from "@/lib/tools/study-plan.tool";
import { getWeakTopics } from "@/lib/tools/weak-topics.tool";
import { buildGroundedContextPrompt, buildRecommendedActions } from "./context-builder";
import { classifyIntent, type IntentClassification, type ToolKey } from "./intent";
import { BHAI_SYSTEM_PROMPT } from "./prompts";
import { consultSpecialist } from "./specialist-agents";
import type {
  ActionCardData,
  BhaiStreamEvent,
  SpecialistConsultResult,
} from "@/types/agent";
import type {
  GetAgentArtifactsOutput,
  GetStudentProgressOutput,
  GetStudyPlanOutput,
  GetWeakTopicsOutput,
} from "@/lib/schemas/tool.schema";
import type { DeveloperTrace, ToolCallTrace } from "@/types/trace";

export interface OrchestratorPlanResult {
  classification: IntentClassification;
  student: {
    id: string;
    name: string;
    semester: number;
    university: string;
    subjects: string[];
  };
  progress?: GetStudentProgressOutput;
  weakTopics?: GetWeakTopicsOutput;
  artifacts?: GetAgentArtifactsOutput;
  studyPlan?: GetStudyPlanOutput;
  specialistResult: SpecialistConsultResult | null;
  toolsCalled: ToolCallTrace[];
  groundedContext: string;
  actions: ActionCardData[];
  cacheHit: boolean;
}

const TOOL_LABELS: Record<ToolKey, string> = {
  get_student_progress: "Checking subject & material progress",
  get_weak_topics: "Analyzing quiz and lab scores",
  get_agent_artifacts: "Retrieving Pluto notes, Kabir QBanks & Lilic doubts",
  get_study_plan: "Loading study tasks and exam countdown",
};

export async function prepareOrchestrationContext(
  rawInput: ChatRequestInput,
  emit?: (event: BhaiStreamEvent) => void,
): Promise<OrchestratorPlanResult> {
  const input = ChatRequestSchema.parse(rawInput);
  await ensureSeeded();

  const student = await prisma.student.findUnique({
    where: { id: input.studentId },
    include: { subjects: { select: { name: true }, orderBy: { name: "asc" } } },
  });

  if (!student) {
    throw new Error(`Student "${input.studentId}" does not exist.`);
  }

  const subjectNames = student.subjects.map((s) => s.name);

  // Step 1: Intent Detection
  emit?.({
    type: "step",
    step: {
      id: "step-intent",
      kind: "intent",
      label: "Understanding your academic query",
      status: "running",
    },
  });

  const classification = classifyIntent(input.query, subjectNames);

  emit?.({
    type: "step",
    step: {
      id: "step-intent",
      kind: "intent",
      label: "Understanding your academic query",
      status: "success",
      detail: `${classification.intent}${classification.subjectFilter ? ` (${classification.subjectFilter})` : ""}`,
    },
  });

  // Step 2: Execute selected backend tools
  const toolsCalled: ToolCallTrace[] = [];
  let progress: GetStudentProgressOutput | undefined;
  let weakTopics: GetWeakTopicsOutput | undefined;
  let artifacts: GetAgentArtifactsOutput | undefined;
  let studyPlan: GetStudyPlanOutput | undefined;

  for (const toolKey of classification.toolsToRun) {
    const label = classification.subjectFilter
      ? TOOL_LABELS[toolKey].replace("subject", classification.subjectFilter)
      : TOOL_LABELS[toolKey];
    const stepId = `step-${toolKey}`;

    emit?.({
      type: "step",
      step: {
        id: stepId,
        kind: "tool",
        label,
        status: "running",
      },
    });

    try {
      if (toolKey === "get_student_progress") {
        const args = {
          studentId: input.studentId,
          ...(classification.subjectFilter ? { subject: classification.subjectFilter } : {}),
        };
        const res = await getStudentProgress(args);
        progress = res.data;
        toolsCalled.push({
          toolName: "get_student_progress",
          label,
          args,
          status: "success",
          latencyMs: res.latencyMs,
          summary: `${res.data.subjects.length} subject(s) loaded`,
          result: {
            subjects: res.data.subjects.map((s) => ({
              subjectName: s.subjectName,
              overallProgressPercent: s.overallProgressPercent,
              bhNotesCompletionPercent: s.bhNotesCompletionPercent,
              completedPyqs: s.completedPyqs,
              totalPyqs: s.totalPyqs,
              remainingPages: s.remainingPages,
            })),
          },
          cacheHit: res.cacheHit,
        });
        emit?.({
          type: "step",
          step: {
            id: stepId,
            kind: "tool",
            label,
            status: "success",
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
        });
      } else if (toolKey === "get_weak_topics") {
        const args = {
          studentId: input.studentId,
          ...(classification.subjectFilter ? { subject: classification.subjectFilter } : {}),
        };
        const res = await getWeakTopics(args);
        weakTopics = res.data;
        toolsCalled.push({
          toolName: "get_weak_topics",
          label,
          args,
          status: "success",
          latencyMs: res.latencyMs,
          summary: `${res.data.weakestModules.length} module(s) evaluated`,
          result: {
            weakestModules: res.data.weakestModules.slice(0, 5).map((m) => ({
              subject: m.subjectName,
              module: m.module,
              quizScore: m.quizScore,
              labScore: m.labScore,
              weaknessLevel: m.weaknessLevel,
            })),
          },
          cacheHit: res.cacheHit,
        });
        emit?.({
          type: "step",
          step: {
            id: stepId,
            kind: "tool",
            label,
            status: "success",
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
        });
      } else if (toolKey === "get_agent_artifacts") {
        const args = {
          studentId: input.studentId,
          ...(classification.subjectFilter ? { subject: classification.subjectFilter } : {}),
        };
        const res = await getAgentArtifacts(args);
        artifacts = res.data;
        toolsCalled.push({
          toolName: "get_agent_artifacts",
          label,
          args,
          status: "success",
          latencyMs: res.latencyMs,
          summary: `${res.data.totalCount} saved artifact(s) retrieved`,
          result: {
            groupedCounts: res.data.groupedCounts,
            artifacts: res.data.artifacts.map((a) => ({
              id: a.id,
              agent: a.agent,
              type: a.type,
              title: a.title,
              subject: a.subject,
            })),
          },
          cacheHit: res.cacheHit,
        });
        emit?.({
          type: "step",
          step: {
            id: stepId,
            kind: "tool",
            label,
            status: "success",
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
        });
      } else if (toolKey === "get_study_plan") {
        const args = {
          studentId: input.studentId,
          range: classification.studyPlanRange,
        };
        const res = await getStudyPlan(args);
        studyPlan = res.data;
        toolsCalled.push({
          toolName: "get_study_plan",
          label,
          args,
          status: "success",
          latencyMs: res.latencyMs,
          summary: `${res.data.overdueTasks.length} overdue, ${res.data.todayTasks.length} today, ${res.data.upcomingExams.length} exam(s)`,
          result: {
            overdueCount: res.data.overdueTasks.length,
            todayCount: res.data.todayTasks.length,
            upcomingCount: res.data.upcomingTasks.length,
            completedCount: res.data.completedTasks.length,
            upcomingExams: res.data.upcomingExams.map((e) => ({
              subject: e.subject,
              examType: e.examType,
              daysRemaining: e.daysRemaining,
            })),
          },
          cacheHit: res.cacheHit,
        });
        emit?.({
          type: "step",
          step: {
            id: stepId,
            kind: "tool",
            label,
            status: "success",
            latencyMs: res.latencyMs,
            cacheHit: res.cacheHit,
          },
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toolsCalled.push({
        toolName: toolKey,
        label,
        args: { studentId: input.studentId },
        status: "error",
        latencyMs: 0,
        summary: message,
        cacheHit: false,
        error: message,
      });
      emit?.({
        type: "step",
        step: {
          id: stepId,
          kind: "tool",
          label,
          status: "error",
          detail: message,
        },
      });
    }
  }

  // Step 3: Specialist Delegation (only receives relevant slice)
  let specialistResult: SpecialistConsultResult | null = null;
  if (classification.specialist !== "NONE") {
    const specLabel =
      classification.specialist === "UZI"
        ? `Consulting Uzi for ${student.university} rules & ATKT guidance`
        : classification.specialist === "KABIR"
          ? "Consulting Kabir for QBank, PYQ & IMP question strategy"
          : "Consulting Lilic for step-by-step concept breakdown";

    emit?.({
      type: "step",
      step: {
        id: "step-specialist",
        kind: "specialist",
        label: specLabel,
        status: "running",
      },
    });

    specialistResult = await consultSpecialist({
      specialist: classification.specialist,
      query: input.query,
      university: student.university,
      subject: classification.subjectFilter,
      progress,
      weakTopics,
      artifacts,
      studyPlan,
    });

    emit?.({
      type: "specialist",
      consultation: specialistResult,
    });

    emit?.({
      type: "step",
      step: {
        id: "step-specialist",
        kind: "specialist",
        label: specLabel,
        status: "success",
        latencyMs: specialistResult.latencyMs,
      },
    });
  }

  const groundedContext = buildGroundedContextPrompt({
    studentName: student.name,
    university: student.university,
    semester: student.semester,
    subjectFocus: classification.subjectFilter,
    progress,
    weakTopics,
    artifacts,
    studyPlan,
    specialist: specialistResult,
  });

  const actions = buildRecommendedActions({
    studentName: student.name,
    university: student.university,
    semester: student.semester,
    subjectFocus: classification.subjectFilter,
    progress,
    weakTopics,
    artifacts,
    studyPlan,
    specialist: specialistResult,
  });

  const cacheHit = toolsCalled.some((t) => t.cacheHit);

  return {
    classification,
    student: {
      id: student.id,
      name: student.name,
      semester: student.semester,
      university: student.university,
      subjects: subjectNames,
    },
    progress,
    weakTopics,
    artifacts,
    studyPlan,
    specialistResult,
    toolsCalled,
    groundedContext,
    actions,
    cacheHit,
  };
}

export async function runBhaiOrchestrator(
  rawInput: ChatRequestInput,
  emit: (event: BhaiStreamEvent) => void,
): Promise<DeveloperTrace> {
  const startedAt = performance.now();
  const config = getGeminiConfig();

  const plan = await prepareOrchestrationContext(rawInput, emit);

  // Emit synthesis step
  emit({
    type: "step",
    step: {
      id: "step-synthesis",
      kind: "synthesis",
      label: "Preparing personalized study recommendations",
      status: "running",
    },
  });

  // Bind studentId-scoped AI SDK tools so Gemini can run additional read queries safely if needed
  const scopedTools = {
    get_student_progress: tool({
      description: "Fetch detailed material-wise and subject-wise progress for this student.",
      inputSchema: z.object({
        subject: z.string().optional().describe("Optional subject filter"),
      }),
      execute: async ({ subject }) => {
        const res = await getStudentProgress({ studentId: plan.student.id, subject });
        return res.data;
      },
    }),
    get_weak_topics: tool({
      description: "Fetch quiz/lab scores and weakest modules for this student.",
      inputSchema: z.object({
        subject: z.string().optional(),
      }),
      execute: async ({ subject }) => {
        const res = await getWeakTopics({ studentId: plan.student.id, subject });
        return res.data;
      },
    }),
    get_agent_artifacts: tool({
      description: "Fetch existing Pluto notes, Kabir QBanks, and Lilic doubts for this student.",
      inputSchema: z.object({
        subject: z.string().optional(),
      }),
      execute: async ({ subject }) => {
        const res = await getAgentArtifacts({ studentId: plan.student.id, subject });
        return res.data;
      },
    }),
    get_study_plan: tool({
      description: "Fetch today's, upcoming, and overdue study tasks and exam dates.",
      inputSchema: z.object({
        range: z.enum(["today", "3days", "week"]).default("3days"),
      }),
      execute: async ({ range }) => {
        const res = await getStudyPlan({ studentId: plan.student.id, range });
        return res.data;
      },
    }),
  };

  const systemPrompt = `${BHAI_SYSTEM_PROMPT}\n\n=== GROUNDED STUDENT CONTEXT ===\n${plan.groundedContext}`;
  const messages: Array<{ role: "user" | "assistant"; content: string }> = [
    ...rawInput.history.slice(-8),
    { role: "user", content: rawInput.query },
  ];

  let trace: DeveloperTrace;

  try {
    const modelRes = await executeGeminiWithFallback({
      system: systemPrompt,
      messages,
      tools: scopedTools,
      simulateFallback: rawInput.simulateFallback,
      onTextDelta: (delta) => {
        emit({ type: "text-delta", delta });
      },
      onAdditionalToolCall: (toolName, args) => {
        const alreadyRecorded = plan.toolsCalled.some((t) => t.toolName === toolName);
        if (!alreadyRecorded) {
          plan.toolsCalled.push({
            toolName,
            label: `Model follow-up tool: ${toolName}`,
            args: { studentId: plan.student.id, ...args },
            status: "success",
            latencyMs: 0,
            summary: "Invoked autonomously by Gemini during synthesis",
            cacheHit: false,
          });
        }
      },
    });

    emit({
      type: "step",
      step: {
        id: "step-synthesis",
        kind: "synthesis",
        label: "Preparing personalized study recommendations",
        status: "success",
      },
    });

    trace = {
      toolsCalled: plan.toolsCalled,
      totalLatencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      tokenUsage: modelRes.tokenUsage,
      estimatedCostUsd: modelRes.estimatedCostUsd,
      costNote: modelRes.costNote,
      fallbackTriggered: modelRes.fallbackTriggered,
      simulatedFallback: modelRes.simulatedFallback,
      selectedModel: modelRes.selectedModel,
      primaryModel: modelRes.primaryModel,
      fallbackModel: modelRes.fallbackModel,
      selectedSpecialist: plan.classification.specialist,
      cacheHit: plan.cacheHit,
      errorInfo: modelRes.errorInfo,
      intent: plan.classification.intent,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);

    emit({
      type: "step",
      step: {
        id: "step-synthesis",
        kind: "synthesis",
        label: "Preparing personalized study recommendations",
        status: "error",
        detail: errMsg,
      },
    });

    emit({
      type: "error",
      message: errMsg,
      recoverable: true,
    });

    trace = {
      toolsCalled: plan.toolsCalled,
      totalLatencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
      tokenUsage: {
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        availability: "unavailable",
      },
      estimatedCostUsd: null,
      costNote: "Token usage unavailable because Gemini model generation did not complete.",
      fallbackTriggered: Boolean(rawInput.simulateFallback),
      simulatedFallback: Boolean(rawInput.simulateFallback),
      selectedModel: "none (error)",
      primaryModel: config.primaryModel,
      fallbackModel: config.fallbackModel,
      selectedSpecialist: plan.classification.specialist,
      cacheHit: plan.cacheHit,
      errorInfo: errMsg,
      intent: plan.classification.intent,
    };
  }

  emit({ type: "actions", actions: plan.actions });
  emit({ type: "trace", trace });
  emit({ type: "done" });

  return trace;
}
