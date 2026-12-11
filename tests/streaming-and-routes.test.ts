import { beforeAll, describe, expect, it, vi } from "vitest";
import { GET as getStudentsRoute } from "@/app/api/students/route";
import { GET as getStudentByIdRoute } from "@/app/api/students/[studentId]/route";
import { POST as postActionRoute, PATCH as patchActionRoute } from "@/app/api/actions/route";
import { POST as postBhaiRoute } from "@/app/api/bhai/route";
import { executeGeminiWithFallback } from "@/lib/ai/fallback";
import { prisma } from "@/lib/db/prisma";
import type { BhaiStreamEvent } from "@/types/agent";
import { seedDatabase } from "../prisma/seed";

describe("Gemini Fallback, SSE Streaming & API Route Handlers", () => {
  beforeAll(async () => {
    await seedDatabase(prisma);
  });

  it("recovers via fallback model when primary fails or times out and collects telemetry", async () => {
    const deltas: string[] = [];
    const mockRunner = vi.fn(async (params: {
      modelId: string;
      onTextDelta: (d: string) => void;
    }) => {
      if (!params.modelId.includes("lite")) {
        throw new Error("Primary model timed out after 15000ms.");
      }
      params.onTextDelta("Focus on ");
      params.onTextDelta("Deadlocks (30%) first.");
      return {
        text: "Focus on Deadlocks (30%) first.",
        usage: {
          inputTokens: 420,
          outputTokens: 120,
          totalTokens: 540,
          availability: "actual" as const,
        },
      };
    });

    const result = await executeGeminiWithFallback({
      system: "Test system",
      messages: [{ role: "user", content: "What should I fix first?" }],
      onTextDelta: (d) => deltas.push(d),
      streamRunner: mockRunner as never,
    });

    expect(mockRunner).toHaveBeenCalledTimes(2);
    expect(result.fallbackTriggered).toBe(true);
    expect(result.simulatedFallback).toBe(false);
    expect(result.selectedModel).toBe(result.fallbackModel);
    expect(result.errorInfo).toContain("timed out");
    expect(deltas.join("")).toBe("Focus on Deadlocks (30%) first.");
    expect(result.tokenUsage.totalTokens).toBe(540);
    expect(result.estimatedCostUsd).toBeGreaterThan(0);
  });

  it("executes simulated fallback cleanly using fallback model", async () => {
    const deltas: string[] = [];
    const mockRunner = vi.fn(async (params: {
      modelId: string;
      onTextDelta: (d: string) => void;
    }) => {
      params.onTextDelta("Simulated fallback response.");
      return {
        text: "Simulated fallback response.",
        usage: {
          inputTokens: 200,
          outputTokens: 50,
          totalTokens: 250,
          availability: "actual" as const,
        },
      };
    });

    const result = await executeGeminiWithFallback({
      system: "Test system",
      messages: [{ role: "user", content: "Plan my study" }],
      simulateFallback: true,
      onTextDelta: (d) => deltas.push(d),
      streamRunner: mockRunner as never,
    });

    expect(mockRunner).toHaveBeenCalledTimes(1);
    expect(result.fallbackTriggered).toBe(true);
    expect(result.simulatedFallback).toBe(true);
    expect(result.selectedModel).toBe(result.fallbackModel);
    expect(result.errorInfo).toContain("Simulated primary model outage");
  });

  it("enforces primary model timeout and fails gracefully if both models fail", async () => {
    const timeoutRunner = vi.fn(async (params: {
      modelId: string;
      timeoutMs: number;
      onTextDelta: (d: string) => void;
    }) => {
      if (!params.modelId.includes("lite")) {
        await new Promise((resolve) => setTimeout(resolve, params.timeoutMs + 40));
        throw new Error(`Model "${params.modelId}" timed out after ${params.timeoutMs}ms.`);
      }
      params.onTextDelta("Recovered after timeout.");
      return {
        text: "Recovered after timeout.",
        usage: {
          inputTokens: 100,
          outputTokens: 30,
          totalTokens: 130,
          availability: "actual" as const,
        },
      };
    });

    const recovered = await executeGeminiWithFallback({
      system: "Test timeout",
      messages: [{ role: "user", content: "Test timeout" }],
      primaryTimeoutMs: 25,
      onTextDelta: () => {},
      streamRunner: timeoutRunner as never,
    });
    expect(recovered.fallbackTriggered).toBe(true);
    expect(recovered.text).toBe("Recovered after timeout.");

    const bothFailRunner = vi.fn(async () => {
      throw new Error("Upstream 503 unavailable");
    });

    await expect(
      executeGeminiWithFallback({
        system: "Test both fail",
        messages: [{ role: "user", content: "Test both fail" }],
        onTextDelta: () => {},
        streamRunner: bothFailRunner as never,
      }),
    ).rejects.toThrow(/Primary .* failed: .* Fallback .* also failed:/);
  });

  it("streams structured SSE events from POST /api/bhai", async () => {
    const req = new Request("http://localhost:3000/api/bhai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: "rohan-sharma",
        query: "How can I clear my ATKT in Operating Systems?",
        history: [],
        simulateFallback: false,
      }),
    });

    const res = await postBhaiRoute(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/event-stream");
    expect(res.headers.get("X-Accel-Buffering")).toBe("no");

    const text = await res.text();
    const events: BhaiStreamEvent[] = text
      .split("\n\n")
      .map((chunk) => chunk.split("\n").find((l) => l.startsWith("data: ")))
      .filter((line): line is string => Boolean(line))
      .map((line) => JSON.parse(line.slice(6)) as BhaiStreamEvent);

    const stepEvents = events.filter((e) => e.type === "step");
    expect(stepEvents.length).toBeGreaterThanOrEqual(6);
    expect(events.some((e) => e.type === "specialist" && e.consultation.specialist === "UZI")).toBe(true);
    expect(events.some((e) => e.type === "actions" && e.actions.length >= 3)).toBe(true);

    const traceEvent = events.find((e) => e.type === "trace");
    expect(traceEvent).toBeDefined();
    if (traceEvent?.type === "trace") {
      expect(traceEvent.trace.toolsCalled.length).toBe(4);
      expect(traceEvent.trace.toolsCalled[0].result).toBeDefined();
    }
    expect(events[events.length - 1]?.type).toBe("done");
  });

  it("handles student listing, dashboard fetch, task persistence, and task toggling via HTTP route handlers", async () => {
    // 1. GET /api/students
    const listRes = await getStudentsRoute();
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.students).toHaveLength(3);

    // 2. GET /api/students/priya-patel (verify isolation)
    const priyaRes = await getStudentByIdRoute(
      new Request("http://localhost:3000/api/students/priya-patel"),
      { params: Promise.resolve({ studentId: "priya-patel" }) },
    );
    expect(priyaRes.status).toBe(200);
    const priyaJson = await priyaRes.json();
    expect(priyaJson.student.name).toBe("Priya Patel");
    expect(priyaJson.subjects[0].overallProgressPercent).toBe(68);

    // 3. POST /api/actions -> SCHEDULE_REVISION
    const createRes = await postActionRoute(
      new Request("http://localhost:3000/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: "priya-patel",
          action: {
            type: "SCHEDULE_REVISION",
            tasks: [
              {
                title: "HTTP Route Persisted Graph Drill",
                description: "Verify route handler persistence across refresh",
                subject: "Data Structures",
                dueDate: new Date().toISOString(),
                priority: "HIGH",
              },
            ],
          },
        }),
      }),
    );
    expect(createRes.status).toBe(200);
    const createJson = await createRes.json();
    const createdTaskId = createJson.createdTasks[0].id as string;

    // 4. PATCH /api/actions -> mark COMPLETED
    const patchRes = await patchActionRoute(
      new Request("http://localhost:3000/api/actions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: "priya-patel",
          taskId: createdTaskId,
          status: "COMPLETED",
        }),
      }),
    );
    expect(patchRes.status).toBe(200);

    // 5. Re-fetch GET /api/students/priya-patel (simulating browser refresh)
    const refreshRes = await getStudentByIdRoute(
      new Request("http://localhost:3000/api/students/priya-patel"),
      { params: Promise.resolve({ studentId: "priya-patel" }) },
    );
    const refreshJson = await refreshRes.json();
    const persisted = refreshJson.studyPlan.completedTasks.find(
      (t: { id: string }) => t.id === createdTaskId,
    );
    expect(persisted).toBeDefined();
    expect(persisted.status).toBe("COMPLETED");

    // 6. Verify Rohan does NOT see Priya's task
    const rohanRes = await getStudentByIdRoute(
      new Request("http://localhost:3000/api/students/rohan-sharma"),
      { params: Promise.resolve({ studentId: "rohan-sharma" }) },
    );
    const rohanJson = await rohanRes.json();
    expect(
      rohanJson.studyPlan.allTasks.some((t: { id: string }) => t.id === createdTaskId),
    ).toBe(false);

    // Clean up test task
    await prisma.studyTask.delete({ where: { id: createdTaskId } });
  });
});
