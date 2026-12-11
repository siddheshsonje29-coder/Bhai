import { beforeAll, describe, expect, it } from "vitest";
import { prepareOrchestrationContext } from "@/lib/agent/orchestrator";
import { prisma } from "@/lib/db/prisma";
import { ActionPayloadSchema } from "@/lib/schemas/action.schema";
import { mutateStudyPlanOrRecommendAction } from "@/lib/tools/actions.tool";
import { seedDatabase } from "../prisma/seed";

interface EvalCase {
  name: string;
  studentId: string;
  query: string;
  expectedTools: string[];
  expectedSpecialist: "NONE" | "UZI" | "KABIR" | "LILIC";
  mustContainContext: string[];
  mustNotContainContext: string[];
}

const EVALUATION_CASES: EvalCase[] = [
  {
    name: "1. Rohan ATKT Recovery in OS",
    studentId: "rohan-sharma",
    query: "How can I clear my ATKT in Operating Systems?",
    expectedTools: [
      "get_student_progress",
      "get_weak_topics",
      "get_agent_artifacts",
      "get_study_plan",
    ],
    expectedSpecialist: "UZI",
    mustContainContext: ["42%", "32/50", "Deadlocks", "30%"],
    mustNotContainContext: ["Priya Patel", "Aarav Mehta", "Data Structures"],
  },
  {
    name: "2. Rohan 3-Day OS Study Plan",
    studentId: "rohan-sharma",
    query: "Plan my next 3 days for Operating Systems.",
    expectedTools: [
      "get_student_progress",
      "get_weak_topics",
      "get_agent_artifacts",
      "get_study_plan",
    ],
    expectedSpecialist: "NONE",
    mustContainContext: ["Operating Systems", "ATKT", "OVERDUE"],
    mustNotContainContext: ["Priya Patel", "Aarav Mehta"],
  },
  {
    name: "3. Rohan Artifact Lookup Only",
    studentId: "rohan-sharma",
    query: "What notes have I already created?",
    expectedTools: ["get_agent_artifacts"],
    expectedSpecialist: "NONE",
    mustContainContext: ["Banker's Algorithm", "Deadlocks Practice QBank"],
    mustNotContainContext: ["AVL Trees", "TCP Congestion Control"],
  },
  {
    name: "4. Rohan Kabir IMP Generation",
    studentId: "rohan-sharma",
    query: "Generate 20 important questions on Deadlocks.",
    expectedTools: ["get_student_progress", "get_weak_topics", "get_agent_artifacts"],
    expectedSpecialist: "KABIR",
    mustContainContext: ["Deadlocks Practice QBank", "Deadlocks"],
    mustNotContainContext: ["Priya Patel", "Gujarat University"],
  },
  {
    name: "5. Rohan Lilic Concept Explanation",
    studentId: "rohan-sharma",
    query: "Explain Memory Management paging vs segmentation step by step",
    expectedTools: ["get_weak_topics", "get_agent_artifacts"],
    expectedSpecialist: "LILIC",
    mustContainContext: ["Memory Management", "45%"],
    mustNotContainContext: ["Aarav Mehta", "Pune University"],
  },
  {
    name: "6. Priya Exam-Week Weakness Diagnosis",
    studentId: "priya-patel",
    query: "Where am I weak right now and what should I fix first?",
    expectedTools: ["get_weak_topics", "get_student_progress", "get_study_plan"],
    expectedSpecialist: "NONE",
    mustContainContext: ["Priya Patel", "Graphs & Traversals", "48%", "68%"],
    mustNotContainContext: ["Rohan Sharma", "Operating Systems", "Aarav Mehta"],
  },
  {
    name: "7. Priya Saved Resources Check",
    studentId: "priya-patel",
    query: "What notes or Kabir packs have I already made for Data Structures?",
    expectedTools: ["get_agent_artifacts"],
    expectedSpecialist: "NONE",
    mustContainContext: ["AVL Trees & Graph Traversal Cheat Sheet", "Graphs & Trees Exam-Week IMP Pack"],
    mustNotContainContext: ["Banker's Algorithm", "Computer Networks Full-Syllabus"],
  },
  {
    name: "8. Aarav High-Performer CN Check",
    studentId: "aarav-mehta",
    query: "How much should I study for Computer Networks?",
    expectedTools: [
      "get_student_progress",
      "get_weak_topics",
      "get_agent_artifacts",
      "get_study_plan",
    ],
    expectedSpecialist: "NONE",
    mustContainContext: ["Aarav Mehta", "90%", "3/3", "Pune University"],
    mustNotContainContext: ["Rohan Sharma", "ATKT", "Priya Patel"],
  },
];

describe("Prompt & Tool Evaluation Suite (8 Sample Prompts)", () => {
  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  for (const tc of EVALUATION_CASES) {
    it(tc.name, async () => {
      const plan = await prepareOrchestrationContext({
        studentId: tc.studentId,
        query: tc.query,
        history: [],
        simulateFallback: false,
      });

      // 1. Correct tool selection
      expect(plan.toolsCalled.map((t) => t.toolName)).toEqual(tc.expectedTools);

      // 2. Correct specialist routing
      expect(plan.classification.specialist).toBe(tc.expectedSpecialist);

      // 3. No hallucinated scores / grounded facts present
      for (const token of tc.mustContainContext) {
        expect(plan.groundedContext).toContain(token);
      }

      // 4. Strict student isolation
      for (const forbidden of tc.mustNotContainContext) {
        expect(plan.groundedContext).not.toContain(forbidden);
      }

      // 5. Validated action payloads & real artifact IDs
      for (const action of plan.actions) {
        expect(() => ActionPayloadSchema.parse(action.payload)).not.toThrow();
        if (
          action.type === "OPEN_PLUTO_NOTE" ||
          action.type === "OPEN_KABIR_PACK"
        ) {
          const artifactId = action.payload.artifactId as string;
          const dbRow = await prisma.agentArtifact.findUnique({
            where: { id: artifactId },
          });
          expect(dbRow).not.toBeNull();
          expect(dbRow?.studentId).toBe(tc.studentId);
        }
      }
    });
  }

  it("executes end-to-end SCHEDULE_REVISION mutation from an evaluated Action Card", async () => {
    const plan = await prepareOrchestrationContext({
      studentId: "priya-patel",
      query: "Plan my next 3 days for Data Structures.",
      history: [],
      simulateFallback: false,
    });

    const scheduleCard = plan.actions.find((a) => a.type === "SCHEDULE_REVISION");
    expect(scheduleCard).toBeDefined();

    const result = await mutateStudyPlanOrRecommendAction({
      studentId: "priya-patel",
      action: ActionPayloadSchema.parse(scheduleCard!.payload),
    });

    expect(result.data.success).toBe(true);
    expect(result.data.createdTasks?.length).toBe(3);

    // Clean up created tasks to keep seed state pristine
    for (const task of result.data.createdTasks ?? []) {
      await prisma.studyTask.delete({ where: { id: task.id } });
    }
  });
});
