import { beforeAll, describe, expect, it, vi } from "vitest";
import { classifyIntent } from "@/lib/agent/intent";
import { prepareOrchestrationContext, runBhaiOrchestrator } from "@/lib/agent/orchestrator";
import { estimateCostUsd, normalizeTokenUsage } from "@/lib/ai/telemetry";
import { prisma } from "@/lib/db/prisma";
import * as weakTopicsTool from "@/lib/tools/weak-topics.tool";
import type { BhaiStreamEvent } from "@/types/agent";
import { seedDatabase } from "../prisma/seed";

describe("Orchestrator, Intent Routing & Reliability", () => {
  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  it("routes ATKT query to 4 tools + Uzi specialist", () => {
    const res = classifyIntent("How can I clear my ATKT in Operating Systems?", [
      "Operating Systems",
      "Computer Networks",
    ]);
    expect(res.intent).toBe("ATKT_RECOVERY");
    expect(res.specialist).toBe("UZI");
    expect(res.subjectFilter).toBe("Operating Systems");
    expect(res.toolsToRun).toEqual([
      "get_student_progress",
      "get_weak_topics",
      "get_agent_artifacts",
      "get_study_plan",
    ]);
  });

  it("routes QBank/IMP queries to Kabir and concept queries to Lilic", () => {
    const kabir = classifyIntent("Generate 20 important questions on Deadlocks.", [
      "Operating Systems",
    ]);
    expect(kabir.specialist).toBe("KABIR");
    expect(kabir.toolsToRun).toContain("get_agent_artifacts");

    const lilic = classifyIntent("Explain Memory Management paging step by step", [
      "Operating Systems",
    ]);
    expect(lilic.specialist).toBe("LILIC");

    const notesOnly = classifyIntent("What notes have I already created?", [
      "Operating Systems",
    ]);
    expect(notesOnly.specialist).toBe("NONE");
    expect(notesOnly.toolsToRun).toEqual(["get_agent_artifacts"]);
  });

  it("prepares grounded orchestration context with real DB metrics and specialist verification", async () => {
    const plan = await prepareOrchestrationContext({
      studentId: "rohan-sharma",
      query: "How can I clear my ATKT in Operating Systems?",
      history: [],
      simulateFallback: false,
    });

    expect(plan.specialistResult?.specialist).toBe("UZI");
    expect(plan.specialistResult?.requiresVerification).toBe(true);
    expect(plan.groundedContext).toContain("Overall 42%");
    expect(plan.groundedContext).toContain("Deadlocks: Quiz 30%");
    expect(plan.actions.some((a) => a.type === "SCHEDULE_REVISION")).toBe(true);
    expect(plan.actions.some((a) => a.type === "OPEN_PLUTO_NOTE")).toBe(true);
    expect(plan.actions.some((a) => a.type === "OPEN_KABIR_PACK")).toBe(true);
  });

  it("reports unavailable tokens honestly and computes cost when actual tokens exist", () => {
    const unavailable = normalizeTokenUsage(undefined);
    expect(unavailable.availability).toBe("unavailable");
    expect(estimateCostUsd("gemini-2.5-flash", unavailable).estimatedCostUsd).toBeNull();

    const actual = normalizeTokenUsage({ inputTokens: 1000, outputTokens: 500, totalTokens: 1500 });
    expect(actual.availability).toBe("actual");
    const cost = estimateCostUsd("gemini-2.5-flash", actual);
    expect(cost.estimatedCostUsd).toBeGreaterThan(0);
  });

  it("emits honest error and full DeveloperTrace when Gemini key is absent without fabricating text", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "";

    const events: BhaiStreamEvent[] = [];
    try {
      const trace = await runBhaiOrchestrator(
        {
          studentId: "rohan-sharma",
          query: "How can I clear my ATKT in Operating Systems?",
          history: [],
          simulateFallback: true,
        },
        (evt) => events.push(evt),
      );

      expect(trace.toolsCalled.length).toBeGreaterThanOrEqual(4);
      expect(trace.selectedSpecialist).toBe("UZI");
      expect(trace.fallbackTriggered).toBe(true);
      expect(trace.simulatedFallback).toBe(true);
      expect(trace.tokenUsage.availability).toBe("unavailable");
      expect(events.some((e) => e.type === "error")).toBe(true);
      expect(events.some((e) => e.type === "text-delta")).toBe(false);
      expect(events.some((e) => e.type === "actions")).toBe(true);
      expect(events.some((e) => e.type === "done")).toBe(true);
    } finally {
      process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it("handles individual tool failures gracefully without crashing orchestration", async () => {
    const spy = vi
      .spyOn(weakTopicsTool, "getWeakTopics")
      .mockRejectedValueOnce(new Error("Simulated weak-topics DB error"));

    const events: BhaiStreamEvent[] = [];
    try {
      const plan = await prepareOrchestrationContext(
        {
          studentId: "rohan-sharma",
          query: "What should I study first?",
          history: [],
          simulateFallback: false,
        },
        (evt) => events.push(evt),
      );

      const weakTrace = plan.toolsCalled.find((t) => t.toolName === "get_weak_topics");
      expect(weakTrace?.status).toBe("error");
      expect(weakTrace?.error).toContain("Simulated weak-topics DB error");
      expect(
        events.some(
          (e) =>
            e.type === "step" &&
            e.step.id === "step-get_weak_topics" &&
            e.step.status === "error",
        ),
      ).toBe(true);
      // Other tools still succeed
      expect(
        plan.toolsCalled.some(
          (t) => t.toolName === "get_student_progress" && t.status === "success",
        ),
      ).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });
});
