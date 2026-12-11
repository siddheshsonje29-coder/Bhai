import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import { ActionPayloadSchema } from "@/lib/schemas/action.schema";
import { ChatRequestSchema } from "@/lib/schemas/student.schema";
import { getAgentArtifacts } from "@/lib/tools/artifacts.tool";
import { mutateStudyPlanOrRecommendAction } from "@/lib/tools/actions.tool";
import { getStudentProgress } from "@/lib/tools/progress.tool";
import { getStudyPlan } from "@/lib/tools/study-plan.tool";
import { getWeakTopics } from "@/lib/tools/weak-topics.tool";
import { readCache } from "@/lib/utils/cache";
import { seedDatabase } from "../prisma/seed";

describe("Backend Agent Tools & Zod Schemas", () => {
  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  beforeEach(() => {
    readCache.clear();
  });

  it("validates ChatRequestSchema and ActionPayloadSchema properly", () => {
    expect(() =>
      ChatRequestSchema.parse({ studentId: "rohan-sharma", query: "How to clear ATKT?" }),
    ).not.toThrow();

    expect(() =>
      ChatRequestSchema.parse({ studentId: "../bad-id", query: "hello" }),
    ).toThrow();

    expect(() =>
      ActionPayloadSchema.parse({
        type: "OPEN_PLUTO_NOTE",
        artifactId: "art-rohan-pluto-os-banker",
      }),
    ).not.toThrow();

    expect(() =>
      ActionPayloadSchema.parse({
        type: "UNKNOWN_ACTION",
      }),
    ).toThrow();
  });

  it("get_student_progress returns exact seeded metrics and tracks cacheHit", async () => {
    const first = await getStudentProgress({
      studentId: "rohan-sharma",
      subject: "Operating Systems",
    });
    expect(first.cacheHit).toBe(false);
    expect(first.data.student.name).toBe("Rohan Sharma");
    expect(first.data.subjects).toHaveLength(1);

    const os = first.data.subjects[0];
    expect(os.overallProgressPercent).toBe(42);
    expect(os.bhNotesCompletionPercent).toBe(64);
    expect(os.bhNotesCompletedPages).toBe(32);
    expect(os.bhNotesRemainingPages).toBe(18);
    expect(os.completedPyqs).toBe(0);
    expect(os.totalPyqs).toBe(3);

    // Second read should hit short-TTL cache
    const second = await getStudentProgress({
      studentId: "rohan-sharma",
      subject: "Operating Systems",
    });
    expect(second.cacheHit).toBe(true);

    // Priya & Aarav percentages
    const priya = await getStudentProgress({
      studentId: "priya-patel",
      subject: "Data Structures",
    });
    expect(priya.data.subjects[0].overallProgressPercent).toBe(68);

    const aarav = await getStudentProgress({
      studentId: "aarav-mehta",
      subject: "Computer Networks",
    });
    expect(aarav.data.subjects[0].overallProgressPercent).toBe(90);
    expect(aarav.data.subjects[0].completedPyqs).toBe(3);
  });

  it("get_weak_topics identifies low-scoring modules accurately", async () => {
    const res = await getWeakTopics({
      studentId: "rohan-sharma",
      subject: "Operating Systems",
    });
    expect(res.data.weakestModules[0].module).toBe("Deadlocks");
    expect(res.data.weakestModules[0].quizScore).toBe(30);
    expect(res.data.weakestModules[0].weaknessLevel).toBe("CRITICAL");
    expect(res.data.weakestModules[1].module).toBe("Memory Management");
    expect(res.data.weakestModules[1].quizScore).toBe(45);
  });

  it("get_agent_artifacts retrieves Pluto, Kabir (QBank/Formula/VIVA IMP), Lilic, and Uzi work isolated per student", async () => {
    const res = await getAgentArtifacts({ studentId: "rohan-sharma" });
    expect(res.data.groupedCounts.plutoNotes).toBeGreaterThanOrEqual(1);
    expect(res.data.groupedCounts.kabirPacks).toBeGreaterThanOrEqual(2);
    expect(res.data.groupedCounts.lilicDoubts).toBeGreaterThanOrEqual(1);
    expect(res.data.groupedCounts.uziRules).toBeGreaterThanOrEqual(1);

    const types = res.data.artifacts.map((a) => a.type);
    expect(types).toContain("VIVA_IMP");
    expect(types).toContain("FORMULA_LIST");
    expect(types).toContain("RULE_GUIDE");

    const titles = res.data.artifacts.map((a) => a.title);
    expect(titles).toContain("Banker's Algorithm & Deadlock Avoidance Notes");
    expect(titles).toContain("Deadlocks Practice QBank");
    expect(titles).not.toContain("AVL Trees & Graph Traversal Cheat Sheet");
  });

  it("get_study_plan partitions today, 3days, and week ranges accurately", async () => {
    const todayRes = await getStudyPlan({ studentId: "rohan-sharma", range: "today" });
    expect(todayRes.data.range).toBe("today");
    expect(todayRes.data.todayTasks.length).toBeGreaterThanOrEqual(1);
    expect(todayRes.data.upcomingTasks).toHaveLength(0);

    const threeDayRes = await getStudyPlan({ studentId: "rohan-sharma", range: "3days" });
    expect(threeDayRes.data.range).toBe("3days");
    expect(threeDayRes.data.upcomingTasks.length).toBeGreaterThanOrEqual(1);

    const weekRes = await getStudyPlan({ studentId: "rohan-sharma", range: "week" });
    expect(weekRes.data.overdueTasks.length).toBeGreaterThanOrEqual(1);
    expect(weekRes.data.todayTasks.length).toBeGreaterThanOrEqual(1);
    expect(weekRes.data.completedTasks.length).toBeGreaterThanOrEqual(1);

    const osExam = weekRes.data.upcomingExams.find((e) => e.subject === "Operating Systems");
    expect(osExam).toBeDefined();
    expect(osExam?.examType).toBe("ATKT");
    expect(osExam?.daysRemaining).toBe(4);
  });

  it("mutate_study_plan_or_recommend_action persists StudyTask, invalidates cache, and opens real artifacts", async () => {
    // Prime cache first
    await getStudyPlan({ studentId: "rohan-sharma", range: "week" });

    const mutation = await mutateStudyPlanOrRecommendAction({
      studentId: "rohan-sharma",
      action: {
        type: "SCHEDULE_REVISION",
        tasks: [
          {
            title: "Vitest Persisted OS Recovery Drill",
            description: "Verify SQLite persistence and cache invalidation.",
            subject: "Operating Systems",
            dueDate: new Date(Date.now() + 86_400_000).toISOString(),
            priority: "HIGH",
          },
        ],
      },
    });

    expect(mutation.data.success).toBe(true);
    expect(mutation.data.createdTasks).toHaveLength(1);
    const createdId = mutation.data.createdTasks![0].id;

    // Cache should have been invalidated so cacheHit is false and new task appears
    const afterPlan = await getStudyPlan({ studentId: "rohan-sharma", range: "week" });
    expect(afterPlan.cacheHit).toBe(false);
    expect(afterPlan.data.allTasks.some((t) => t.id === createdId)).toBe(true);

    // Open real Pluto note
    const openPluto = await mutateStudyPlanOrRecommendAction({
      studentId: "rohan-sharma",
      action: {
        type: "OPEN_PLUTO_NOTE",
        artifactId: "art-rohan-pluto-os-banker",
      },
    });
    expect(openPluto.data.artifact?.id).toBe("art-rohan-pluto-os-banker");

    // Cross-student artifact access must fail
    await expect(
      mutateStudyPlanOrRecommendAction({
        studentId: "priya-patel",
        action: {
          type: "OPEN_PLUTO_NOTE",
          artifactId: "art-rohan-pluto-os-banker",
        },
      }),
    ).rejects.toThrow();

    // Missing student mutation must fail cleanly
    await expect(
      mutateStudyPlanOrRecommendAction({
        studentId: "non-existent-student",
        action: {
          type: "START_QUIZ",
          subject: "Operating Systems",
          module: "Deadlocks",
          questionCount: 5,
        },
      }),
    ).rejects.toThrow(/not found/i);

    // START_QUIZ returns grounded questions
    const quizRes = await mutateStudyPlanOrRecommendAction({
      studentId: "rohan-sharma",
      action: {
        type: "START_QUIZ",
        subject: "Operating Systems",
        module: "Deadlocks",
        questionCount: 3,
      },
    });
    expect(quizRes.data.quizSession?.questions).toHaveLength(3);
    expect(quizRes.data.quizSession?.questions[0].question).toContain("Coffman");

    // ASK_UZI_RULE returns grounded demo rule with verification flag
    const uziRes = await mutateStudyPlanOrRecommendAction({
      studentId: "rohan-sharma",
      action: {
        type: "ASK_UZI_RULE",
        university: "Mumbai University",
        topic: "ATKT Rules",
        question: "What are Mumbai University ATKT passing rules?",
      },
    });
    expect(uziRes.data.uziConsultation?.requiresVerification).toBe(true);
    expect(uziRes.data.uziConsultation?.sourceLabel).toContain("Demo");

    // Clean up test task
    await prisma.studyTask.delete({ where: { id: createdId } });
  });
});
