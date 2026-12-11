import { prisma } from "@/lib/db/prisma";
import { queryUziDemoRules } from "@/lib/agent/uzi-rules";
import {
  MutateOrRecommendInputSchema,
  MutateOrRecommendOutputSchema,
  type MutateOrRecommendInput,
  type MutateOrRecommendOutput,
} from "@/lib/schemas/action.schema";
import { mapStudyTask } from "@/lib/services/study-plan.service";
import { matchesSubjectFilter } from "@/lib/tools/progress.tool";
import { sanitizeAcademicContent } from "@/lib/utils";
import { readCache } from "@/lib/utils/cache";

function buildGroundedQuizQuestions(subject: string, module: string, count: number) {
  const key = `${subject} ${module}`.toLowerCase();

  let bank = [
    {
      question: `In ${subject} (${module}), which principle is most critical to verify first during problem analysis?`,
      options: [
        "Boundary & precondition constraints",
        "Random heuristic guessing",
        "Ignoring resource limits",
        "Skipping complexity bounds",
      ],
      answerIndex: 0,
      explanation: `Every standard university numerical in ${module} requires checking preconditions and state constraints first.`,
    },
    {
      question: `When solving an 8-mark university question on ${module}, what earns the highest step-marking credit?`,
      options: [
        "Definition + step-by-step trace/matrix + edge case",
        "Only final single-line answer",
        "Unlabeled diagram without explanation",
        "Repeating the question prompt",
      ],
      answerIndex: 0,
      explanation:
        "Engineering exam rubrics award step marks for structured definitions, intermediate state tables, and labeled diagrams.",
    },
    {
      question: `Which revision check best prevents common mistakes in ${module}?`,
      options: [
        "Cross-checking formulas against a worked example",
        "Memorizing only section titles",
        "Skipping previous year paper variations",
        "Leaving numericals unattempted",
      ],
      answerIndex: 0,
      explanation: `Tracing a worked ${module} example catches sign, indexing, and state-transition errors early.`,
    },
  ];

  if (key.includes("deadlock")) {
    bank = [
      {
        question: "Which set of 4 conditions (Coffman) must hold simultaneously for a deadlock to occur?",
        options: [
          "Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait",
          "Starvation, Aging, Thrashing, Paging",
          "Mutual Exclusion, Preemption, Semaphore, Compaction",
          "FCFS, SJF, Round Robin, Priority",
        ],
        answerIndex: 0,
        explanation: "All four Coffman conditions must hold simultaneously; breaking any one prevents deadlock.",
      },
      {
        question: "In Banker's Algorithm, how is the Need matrix computed?",
        options: [
          "Need = Max - Allocation",
          "Need = Allocation - Max",
          "Need = Available + Allocation",
          "Need = Max + Available",
        ],
        answerIndex: 0,
        explanation: "Need[i][j] = Max[i][j] - Allocation[i][j] represents remaining resources a process may request.",
      },
      {
        question: "A cycle in a Resource Allocation Graph (RAG) guarantees a deadlock ONLY when:",
        options: [
          "Each resource type has a single instance",
          "Each resource type has multiple instances",
          "Processes use preemptive scheduling",
          "Virtual memory is disabled",
        ],
        answerIndex: 0,
        explanation: "For multi-instance resources, a cycle is a necessary but not sufficient condition for deadlock.",
      },
    ];
  } else if (key.includes("memory")) {
    bank = [
      {
        question: "Which type of fragmentation is eliminated by fixed-size Paging?",
        options: [
          "External fragmentation",
          "Internal fragmentation completely",
          "TLB miss latency",
          "Page fault overhead",
        ],
        answerIndex: 0,
        explanation: "Paging allows non-contiguous frame allocation, eliminating external fragmentation.",
      },
      {
        question: "Which page replacement algorithm can suffer from Belady's Anomaly?",
        options: ["FIFO", "Optimal", "LRU", "LFU with stack property"],
        answerIndex: 0,
        explanation: "FIFO lacks the stack property, so adding frames can counterintuitively increase page faults.",
      },
      {
        question: "What causes Thrashing in an Operating System?",
        options: [
          "Processes spend more time paging/swapping than executing instructions",
          "CPU clock speed exceeds RAM bus speed",
          "All processes finish execution simultaneously",
          "TLB hit ratio reaches 100%",
        ],
        answerIndex: 0,
        explanation: "When the working set exceeds available frames, continuous page faults collapse CPU utilization.",
      },
    ];
  } else if (key.includes("graph") || key.includes("bfs") || key.includes("dfs")) {
    bank = [
      {
        question: "Which data structure does Breadth-First Search (BFS) use to explore vertices level by level?",
        options: ["Queue", "Stack", "Max-Heap", "Hash Table"],
        answerIndex: 0,
        explanation: "BFS uses a FIFO Queue to visit all neighbors at distance d before distance d+1.",
      },
      {
        question: "What is the time complexity of BFS/DFS on a graph stored as an adjacency list?",
        options: ["O(V + E)", "O(V^2)", "O(E log V)", "O(V * E)"],
        answerIndex: 0,
        explanation: "Every vertex and adjacency-list edge is inspected a constant number of times: O(V + E).",
      },
      {
        question: "Why does Dijkstra's algorithm fail with negative-weight edges?",
        options: [
          "Its greedy finalized distance assumption can be violated by a later negative edge",
          "It cannot run on directed graphs",
          "It requires a balanced BST",
          "It runs in exponential time",
        ],
        answerIndex: 0,
        explanation: "Use Bellman-Ford when negative edge weights exist.",
      },
    ];
  } else if (key.includes("tcp") || key.includes("congestion") || key.includes("network")) {
    bank = [
      {
        question: "In TCP Congestion Control, how does cwnd grow during Slow Start?",
        options: [
          "Exponentially (doubles every RTT until ssthresh)",
          "Linearly by 1 MSS per RTT",
          "Remains constant at 1 MSS",
          "Decreases multiplicatively",
        ],
        answerIndex: 0,
        explanation: "Slow Start increases cwnd by 1 MSS per ACK, effectively doubling cwnd every RTT.",
      },
      {
        question: "What triggers TCP Fast Retransmit before the retransmission timer expires?",
        options: [
          "3 duplicate ACKs",
          "1 SYN packet",
          "FIN-ACK handshake",
          "ICMP redirect",
        ],
        answerIndex: 0,
        explanation: "Receiving 3 duplicate ACKs signals packet loss and triggers Fast Retransmit + Fast Recovery.",
      },
      {
        question: "How many usable host addresses exist in a /26 IPv4 subnet?",
        options: ["62", "64", "30", "126"],
        answerIndex: 0,
        explanation: "2^(32 - 26) - 2 = 64 - 2 = 62 usable host addresses.",
      },
    ];
  }

  const questions = [];
  for (let i = 0; i < count; i++) {
    const template = bank[i % bank.length];
    questions.push({
      ...template,
      question: `Q${i + 1}: ${template.question}`,
    });
  }
  return questions;
}

export async function mutateStudyPlanOrRecommendAction(
  rawInput: MutateOrRecommendInput,
): Promise<{ data: MutateOrRecommendOutput; cacheHit: boolean; latencyMs: number }> {
  const startedAt = performance.now();
  const input = MutateOrRecommendInputSchema.parse(rawInput);

  const student = await prisma.student.findUnique({
    where: { id: input.studentId },
    select: { id: true, university: true },
  });
  if (!student) {
    throw new Error(`Student with id "${input.studentId}" was not found.`);
  }

  const { action } = input;
  let result: MutateOrRecommendOutput;

  switch (action.type) {
    case "SCHEDULE_REVISION": {
      const created = await prisma.$transaction(
        action.tasks.map((t) =>
          prisma.studyTask.create({
            data: {
              studentId: input.studentId,
              title: sanitizeAcademicContent(t.title),
              description: sanitizeAcademicContent(t.description),
              subject: sanitizeAcademicContent(t.subject),
              dueDate: new Date(t.dueDate),
              status: "PENDING",
              priority: t.priority,
            },
          }),
        ),
      );

      // Mutations must never serve stale cached study-plan reads
      readCache.invalidateStudent(input.studentId);

      const now = new Date();
      result = {
        success: true,
        actionType: "SCHEDULE_REVISION",
        message: `Persisted ${created.length} study task(s) to your Study Plan.`,
        createdTasks: created.map((row) => mapStudyTask(row, now)),
        destination: "/dashboard?view=plan",
      };
      break;
    }

    case "OPEN_PLUTO_NOTE":
    case "OPEN_KABIR_PACK": {
      const targetAgent = action.type === "OPEN_PLUTO_NOTE" ? "PLUTO" : "KABIR";
      const candidates = await prisma.agentArtifact.findMany({
        where: {
          studentId: input.studentId,
          agent: targetAgent,
          ...(action.artifactId ? { id: action.artifactId } : {}),
        },
        orderBy: { createdAt: "desc" },
      });

      const matched =
        candidates.find((a) => matchesSubjectFilter(a.subject, action.subject)) ?? candidates[0];

      if (!matched) {
        throw new Error(
          `No ${targetAgent} artifact found for student "${input.studentId}"${action.subject ? ` in ${action.subject}` : ""}.`,
        );
      }

      const cleanContent = sanitizeAcademicContent(matched.content);
      result = {
        success: true,
        actionType: action.type,
        message: `Opened ${targetAgent} resource: ${matched.title}`,
        artifact: {
          id: matched.id,
          agent: matched.agent,
          type: matched.type,
          title: sanitizeAcademicContent(matched.title),
          subject: matched.subject,
          content: cleanContent,
          preview:
            cleanContent.length > 160 ? `${cleanContent.slice(0, 157).trim()}...` : cleanContent,
          createdAt: matched.createdAt.toISOString(),
        },
        destination: `/dashboard?view=resources&artifactId=${matched.id}`,
      };
      break;
    }

    case "START_QUIZ": {
      const questions = buildGroundedQuizQuestions(
        action.subject,
        action.module,
        Math.min(action.questionCount, 5),
      );
      result = {
        success: true,
        actionType: "START_QUIZ",
        message: `Prepared ${action.questionCount}-question targeted drill for ${action.module} (${action.subject}).`,
        quizSession: {
          subject: action.subject,
          module: action.module,
          questionCount: action.questionCount,
          questions,
        },
      };
      break;
    }

    case "ASK_UZI_RULE": {
      const uzi = queryUziDemoRules(action.university || student.university, action.question);
      result = {
        success: true,
        actionType: "ASK_UZI_RULE",
        message: `Consulted Uzi on ${action.topic} (${action.university || student.university}).`,
        uziConsultation: {
          university: action.university || student.university,
          topic: action.topic,
          guidance: uzi.guidance,
          sourceLabel: uzi.sourceLabel,
          requiresVerification: uzi.requiresVerification,
        },
      };
      break;
    }
  }

  const validated = MutateOrRecommendOutputSchema.parse(result);
  return {
    data: validated,
    cacheHit: false,
    latencyMs: Math.max(1, Math.round(performance.now() - startedAt)),
  };
}
