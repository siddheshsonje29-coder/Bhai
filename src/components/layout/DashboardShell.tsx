"use client";

import { useCallback, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Cpu,
  ExternalLink,
  RefreshCw,
  Scale,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";
import { AppSidebar, type NavSection } from "./AppSidebar";
import { Topbar } from "./Topbar";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import type { ChatMessageModel } from "@/components/chat/ChatMessage";
import { StudentSnapshot } from "@/components/dashboard/StudentSnapshot";
import { StudyPlan } from "@/components/dashboard/StudyPlan";
import { SubjectProgress } from "@/components/dashboard/SubjectProgress";
import { WeakTopics } from "@/components/dashboard/WeakTopics";
import { TraceDrawer } from "@/components/trace/TraceDrawer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import type { MutateOrRecommendOutput } from "@/lib/schemas/action.schema";
import type {
  ArtifactItem,
  StudentDashboardPayload,
  StudentSummary,
  StudyTaskItem,
} from "@/types/student";
import type { DeveloperTrace } from "@/types/trace";

const PAGE_TITLES: Record<NavSection, string> = {
  dashboard: "Brainheaters AI – Bhai Workspace",
  chat: "Chat with Bhai",
  plan: "My Study Plan",
  resources: "My Saved Agent Resources",
  profile: "Student Academic Profile",
  developer: "Developer Tools & Fallback Controls",
};

export function DashboardShell({
  initialStudents,
  initialDashboard,
  initialRuntime,
}: {
  initialStudents: StudentSummary[];
  initialDashboard: StudentDashboardPayload | null;
  initialRuntime: {
    geminiConfigured: boolean;
    primaryModel: string;
    fallbackModel: string;
  };
}) {
  const [students] = useState<StudentSummary[]>(initialStudents);
  const [activeStudentId, setActiveStudentId] = useState<string>(
    initialDashboard?.student.id ?? initialStudents[0]?.id ?? "rohan-sharma",
  );
  const [dashboard, setDashboard] = useState<StudentDashboardPayload | null>(
    initialDashboard,
  );
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const [activeNav, setActiveNav] = useState<NavSection>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSnapshotOpen, setMobileSnapshotOpen] = useState(false);

  // Isolate chat history per student persona
  const [messagesByStudent, setMessagesByStudent] = useState<
    Record<string, ChatMessageModel[]>
  >({});
  const [tracesByStudent, setTracesByStudent] = useState<
    Record<string, DeveloperTrace[]>
  >({});
  const [simulateFallback, setSimulateFallback] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  // Modals for inspecting artifacts, running interactive quizzes, and Uzi rules
  const [activeArtifact, setActiveArtifact] = useState<ArtifactItem | null>(null);
  const [activeQuiz, setActiveQuiz] =
    useState<MutateOrRecommendOutput["quizSession"] | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [activeUzi, setActiveUzi] =
    useState<MutateOrRecommendOutput["uziConsultation"] | null>(null);

  const fetchDashboard = useCallback(async (studentId: string) => {
    setLoadingDashboard(true);
    setDashboardError(null);
    try {
      const res = await fetch(`/api/students/${encodeURIComponent(studentId)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load student data.");
      }
      setDashboard(json as StudentDashboardPayload);
    } catch (err) {
      setDashboardError(
        err instanceof Error ? err.message : "Failed to refresh student snapshot.",
      );
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  function handleSelectStudent(studentId: string) {
    if (studentId === activeStudentId) return;
    setActiveArtifact(null);
    setActiveQuiz(null);
    setActiveUzi(null);
    setActiveStudentId(studentId);
    void fetchDashboard(studentId);
  }

  async function handleToggleTask(task: StudyTaskItem) {
    if (!dashboard || updatingTaskId) return;
    const nextStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    setUpdatingTaskId(task.id);
    try {
      const res = await fetch("/api/actions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: dashboard.student.id,
          taskId: task.id,
          status: nextStatus,
        }),
      });
      if (res.ok) {
        await fetchDashboard(dashboard.student.id);
      }
    } finally {
      setUpdatingTaskId(null);
    }
  }

  function handleActionExecuted(output: MutateOrRecommendOutput) {
    if (output.actionType === "SCHEDULE_REVISION") {
      fetchDashboard(activeStudentId);
      return;
    }
    if (
      (output.actionType === "OPEN_PLUTO_NOTE" ||
        output.actionType === "OPEN_KABIR_PACK") &&
      output.artifact
    ) {
      setActiveArtifact(output.artifact);
      return;
    }
    if (output.actionType === "START_QUIZ" && output.quizSession) {
      setQuizAnswers({});
      setActiveQuiz(output.quizSession);
      return;
    }
    if (output.actionType === "ASK_UZI_RULE" && output.uziConsultation) {
      setActiveUzi(output.uziConsultation);
    }
  }

  const currentMessages = messagesByStudent[activeStudentId] ?? [];
  const currentTraces = tracesByStudent[activeStudentId] ?? [];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 text-slate-900">
      <AppSidebar
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        simulateFallback={simulateFallback}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Topbar
          pageTitle={PAGE_TITLES[activeNav]}
          students={students}
          activeStudent={dashboard?.student ?? null}
          onSelectStudent={handleSelectStudent}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onToggleSnapshot={() => setMobileSnapshotOpen(true)}
          simulateFallback={simulateFallback}
          loadingStudent={loadingDashboard}
        />

        {dashboardError && (
          <div className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800 flex items-center justify-between">
            <span>{dashboardError}</span>
            <button
              type="button"
              onClick={() => fetchDashboard(activeStudentId)}
              className="font-semibold underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Central Workspace */}
          <main className="min-w-0 flex-1 overflow-hidden flex flex-col">
            {(activeNav === "dashboard" || activeNav === "chat") && (
              <ChatWorkspace
                dashboard={dashboard}
                messages={currentMessages}
                onMessagesChange={(studentId, updater) =>
                  setMessagesByStudent((prev) => ({
                    ...prev,
                    [studentId]: updater(prev[studentId] ?? []),
                  }))
                }
                simulateFallback={simulateFallback}
                geminiConfigured={initialRuntime.geminiConfigured}
                onActionExecuted={handleActionExecuted}
                onTraceCaptured={(studentId, trace) =>
                  setTracesByStudent((prev) => ({
                    ...prev,
                    [studentId]: [trace, ...(prev[studentId] ?? [])],
                  }))
                }
              />
            )}

            {activeNav === "plan" && dashboard && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      My Study Plan — {dashboard.student.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Persistent SQLite/Turso tasks. Toggle completion or ask Bhai to
                      generate a multi-day recovery plan.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => fetchDashboard(activeStudentId)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Refresh
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setActiveNav("chat")}
                    >
                      Ask Bhai to Plan
                    </Button>
                  </div>
                </div>
                <StudyPlan
                  todayTasks={dashboard.studyPlan.todayTasks}
                  upcomingTasks={dashboard.studyPlan.upcomingTasks}
                  overdueTasks={dashboard.studyPlan.overdueTasks}
                  completedTasks={dashboard.studyPlan.completedTasks}
                  onToggleTask={handleToggleTask}
                  updatingTaskId={updatingTaskId}
                />
              </div>
            )}

            {activeNav === "resources" && dashboard && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Saved Agent Resources ({dashboard.artifacts.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Existing Pluto notes, Kabir QBanks/PYQ packs, and Lilic doubts reused
                      by Bhai.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {dashboard.artifacts.map((art) => (
                    <Card key={art.id} className="p-4 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="indigo">{art.agent}</Badge>
                          <span className="text-[11px] text-slate-500">{art.subject}</span>
                        </div>
                        <h3 className="mt-2 text-sm font-semibold text-slate-900">
                          {art.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {art.preview}
                        </p>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5">
                        <span className="text-[11px] text-slate-400">
                          {new Date(art.createdAt).toLocaleDateString()}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveArtifact(art)}
                        >
                          Open Resource
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeNav === "profile" && dashboard && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-700 text-base font-bold text-white">
                        {dashboard.student.avatar}
                      </div>
                      <div>
                        <h2 className="text-base font-semibold text-slate-900">
                          {dashboard.student.name}
                        </h2>
                        <p className="text-xs text-slate-500">
                          Semester {dashboard.student.semester} • {dashboard.student.branch} •{" "}
                          {dashboard.student.university}
                        </p>
                      </div>
                    </div>
                    <Badge variant="success">
                      {dashboard.student.studyStreak}-day streak
                    </Badge>
                  </div>
                </Card>

                <SubjectProgress
                  subjects={dashboard.subjects}
                  aggregationMethod={dashboard.aggregationMethod}
                />

                <Card className="p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700 mb-3">
                    Detailed Material Breakdown
                  </h3>
                  <div className="space-y-4">
                    {dashboard.subjects.map((subj) => (
                      <div key={subj.subjectId} className="space-y-1.5">
                        <div className="text-xs font-semibold text-slate-900">
                          {subj.subjectName} ({subj.code})
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {subj.materials.map((m) => (
                            <div
                              key={m.id}
                              className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                            >
                              <div className="min-w-0 pr-2">
                                <div className="truncate font-medium text-slate-800">
                                  {m.title}
                                </div>
                                <div className="text-[10px] text-slate-500">
                                  {m.type} • {m.readPages}/{m.totalPages} pages
                                </div>
                              </div>
                              <Badge variant={m.completionPercent >= 75 ? "success" : "neutral"}>
                                {m.completionPercent}%
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <WeakTopics modules={dashboard.weakTopics.weakestModules} />
              </div>
            )}

            {activeNav === "developer" && (
              <div className="flex-1 overflow-y-auto p-5 space-y-4">
                <Card className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Terminal className="h-4 w-4 text-indigo-700" />
                        <h2 className="text-base font-semibold text-slate-900">
                          Developer Mode & Reliability Controls
                        </h2>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Inspect Gemini configuration, verify fallback behavior through a
                        controlled simulation, and audit per-turn telemetry.
                      </p>
                    </div>
                    <Badge variant={initialRuntime.geminiConfigured ? "success" : "warning"}>
                      {initialRuntime.geminiConfigured ? "Gemini Key Configured" : "Key Missing"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-slate-500">Primary Model</div>
                      <div className="mt-1 font-mono font-semibold text-slate-900">
                        {initialRuntime.primaryModel}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-slate-500">Fallback Model</div>
                      <div className="mt-1 font-mono font-semibold text-slate-900">
                        {initialRuntime.fallbackModel}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="text-slate-500">Active Persona ID</div>
                      <div className="mt-1 font-mono font-semibold text-slate-900">
                        {activeStudentId}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                        <AlertTriangle className="h-4 w-4" />
                        Simulated Fallback Mode (Demo Control)
                      </div>
                      <p className="mt-0.5 text-xs text-amber-800">
                        Deliberately simulates a primary model outage/timeout so Bhai
                        triggers <code className="font-mono">{initialRuntime.fallbackModel}</code>{" "}
                        and logs <code className="font-mono">fallbackTriggered: true</code>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSimulateFallback((v) => !v)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        simulateFallback
                          ? "bg-amber-700 text-white hover:bg-amber-800"
                          : "border border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                      }`}
                    >
                      {simulateFallback ? "Simulation ON (Click to Disable)" : "Enable Simulated Fallback"}
                    </button>
                  </div>
                </Card>

                <Card className="p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-indigo-700" />
                    <h3 className="text-sm font-semibold text-slate-900">
                      Recent Turn Traces ({currentTraces.length})
                    </h3>
                  </div>
                  {currentTraces.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Send a query in Chat with Bhai to inspect live per-turn Developer
                      Traces here.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {currentTraces.map((t, idx) => (
                        <TraceDrawer key={idx} trace={t} />
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}
          </main>

          {/* Desktop Right-Side Student Snapshot Panel */}
          <aside className="hidden xl:block w-96 shrink-0 overflow-y-auto border-l border-slate-200 bg-slate-50/70">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-xs">
              <span className="text-xs font-semibold text-slate-800">
                Live Student Snapshot
              </span>
              <button
                type="button"
                onClick={() => fetchDashboard(activeStudentId)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loadingDashboard ? "animate-spin" : ""}`}
                />
                Sync
              </button>
            </div>
            <StudentSnapshot
              dashboard={dashboard}
              loading={loadingDashboard}
              onOpenArtifact={setActiveArtifact}
              onToggleTask={handleToggleTask}
              updatingTaskId={updatingTaskId}
            />
          </aside>
        </div>
      </div>

      {/* Mobile / Tablet Slide-Over Snapshot Drawer */}
      {mobileSnapshotOpen && (
        <div className="fixed inset-0 z-40 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileSnapshotOpen(false)}
          />
          <div className="relative z-50 h-full w-full max-w-md overflow-y-auto bg-slate-50 shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
              <span className="text-sm font-semibold text-slate-900">
                Student Snapshot & Plan
              </span>
              <button
                type="button"
                onClick={() => setMobileSnapshotOpen(false)}
                aria-label="Close snapshot"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <StudentSnapshot
              dashboard={dashboard}
              loading={loadingDashboard}
              onOpenArtifact={setActiveArtifact}
              onToggleTask={handleToggleTask}
              updatingTaskId={updatingTaskId}
            />
          </div>
        </div>
      )}

      {/* Modal: Saved Pluto / Kabir / Lilic Artifact */}
      <Modal
        open={Boolean(activeArtifact)}
        title={activeArtifact?.title ?? ""}
        subtitle={
          activeArtifact
            ? `${activeArtifact.agent} • ${activeArtifact.type} • ${activeArtifact.subject}`
            : undefined
        }
        onClose={() => setActiveArtifact(null)}
      >
        {activeArtifact && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Badge variant="indigo">Artifact ID: {activeArtifact.id}</Badge>
                <span>
                  Created {new Date(activeArtifact.createdAt).toLocaleDateString()}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setActiveArtifact(null);
                  setActiveNav("resources");
                }}
              >
                View in My Resources
              </Button>
            </div>
            <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
              {activeArtifact.content}
            </div>
          </div>
        )}
      </Modal>

      {/* Modal: Interactive Diagnostic Quiz */}
      <Modal
        open={Boolean(activeQuiz)}
        title={activeQuiz ? `${activeQuiz.module} — Practice Quiz` : ""}
        subtitle={activeQuiz ? `${activeQuiz.subject} • Diagnostic Drill` : undefined}
        onClose={() => setActiveQuiz(null)}
      >
        {activeQuiz && (
          <div className="space-y-4">
            {Object.keys(quizAnswers).length > 0 && (
              <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs text-indigo-900">
                <span>
                  Answered{" "}
                  <strong>
                    {Object.keys(quizAnswers).length}/{activeQuiz.questions.length}
                  </strong>
                </span>
                <span>
                  Score:{" "}
                  <strong>
                    {
                      activeQuiz.questions.filter(
                        (q, idx) => quizAnswers[idx] === q.answerIndex,
                      ).length
                    }
                    /{activeQuiz.questions.length}
                  </strong>
                </span>
              </div>
            )}
            {activeQuiz.questions.map((q, qIdx) => {
              const selected = quizAnswers[qIdx];
              const isAnswered = typeof selected === "number";
              return (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="text-xs font-semibold text-slate-900">
                    {q.question}
                  </div>
                  <div className="space-y-1.5">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = selected === oIdx;
                      const isCorrect = q.answerIndex === oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            isAnswered && isCorrect
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : isSelected && !isCorrect
                                ? "border-rose-300 bg-rose-50 text-rose-900"
                                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <span>{opt}</span>
                          {isAnswered && isCorrect && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {isAnswered && (
                    <p className="text-[11px] text-slate-600">{q.explanation}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Modal: Uzi Grounded Demo Rules */}
      <Modal
        open={Boolean(activeUzi)}
        title={activeUzi ? `Uzi Specialist — ${activeUzi.topic}` : ""}
        subtitle={activeUzi?.university}
        onClose={() => setActiveUzi(null)}
      >
        {activeUzi && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="warning">
                <Scale className="h-3 w-3" />
                {activeUzi.sourceLabel}
              </Badge>
              {activeUzi.requiresVerification && (
                <Badge variant="info">
                  <ShieldCheck className="h-3 w-3" />
                  Verify Official Circular
                </Badge>
              )}
            </div>
            <div className="whitespace-pre-line rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-800">
              {activeUzi.guidance}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                Note: This POC uses a clearly labelled demo fixture and is not
                affiliated with official university examination boards.
              </span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
