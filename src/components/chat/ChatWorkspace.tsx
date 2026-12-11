"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bot, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ChatInput } from "./ChatInput";
import { ChatMessage, type ChatMessageModel } from "./ChatMessage";
import { StarterPrompts } from "./StarterPrompts";
import type { MutateOrRecommendOutput } from "@/lib/schemas/action.schema";
import type { BhaiStreamEvent } from "@/types/agent";
import type { StudentDashboardPayload } from "@/types/student";
import type { DeveloperTrace } from "@/types/trace";

export function ChatWorkspace({
  dashboard,
  messages,
  onMessagesChange,
  simulateFallback,
  geminiConfigured,
  onActionExecuted,
  onTraceCaptured,
}: {
  dashboard: StudentDashboardPayload | null;
  messages: ChatMessageModel[];
  onMessagesChange: (
    studentId: string,
    updater: (prev: ChatMessageModel[]) => ChatMessageModel[],
  ) => void;
  simulateFallback: boolean;
  geminiConfigured: boolean;
  onActionExecuted: (output: MutateOrRecommendOutput) => void;
  onTraceCaptured: (studentId: string, trace: DeveloperTrace) => void;
}) {
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Abort any in-flight stream when switching student persona to prevent cross-persona leakage
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
      setIsStreaming(false);
    };
  }, [dashboard?.student.id]);

  const primarySubject =
    dashboard?.exams[0]?.subject ??
    dashboard?.subjects[0]?.subjectName ??
    "Operating Systems";

  async function sendQuery(queryText: string) {
    if (!dashboard || !queryText.trim() || isStreaming) return;
    const targetStudentId = dashboard.student.id;
    const trimmed = queryText.trim();
    setInput("");
    setIsStreaming(true);

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMsgId = `msg-user-${Date.now()}`;
    const assistantMsgId = `msg-assistant-${Date.now() + 1}`;

    const historyPayload = messages
      .filter((m) => m.content.trim().length > 0)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    onMessagesChange(targetStudentId, (prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: trimmed },
      {
        id: assistantMsgId,
        role: "assistant",
        content: "",
        steps: [],
        consultation: null,
        actions: [],
        trace: null,
        error: null,
        isStreaming: true,
      },
    ]);

    try {
      const response = await fetch("/api/bhai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          studentId: targetStudentId,
          query: trimmed,
          history: historyPayload,
          simulateFallback,
        }),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Request failed with status ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const rawEvent of events) {
          const line = rawEvent
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;
          const payloadStr = line.slice(6);
          let evt: BhaiStreamEvent;
          try {
            evt = JSON.parse(payloadStr) as BhaiStreamEvent;
          } catch {
            continue;
          }

          onMessagesChange(targetStudentId, (prev) =>
            prev.map((msg) => {
              if (msg.id !== assistantMsgId) return msg;

              if (evt.type === "step") {
                const existing = msg.steps ?? [];
                const idx = existing.findIndex((s) => s.id === evt.step.id);
                const nextSteps =
                  idx >= 0
                    ? existing.map((s, i) => (i === idx ? evt.step : s))
                    : [...existing, evt.step];
                return { ...msg, steps: nextSteps };
              }
              if (evt.type === "specialist") {
                return { ...msg, consultation: evt.consultation };
              }
              if (evt.type === "text-delta") {
                return { ...msg, content: msg.content + evt.delta };
              }
              if (evt.type === "actions") {
                return { ...msg, actions: evt.actions };
              }
              if (evt.type === "trace") {
                onTraceCaptured(targetStudentId, evt.trace);
                return { ...msg, trace: evt.trace };
              }
              if (evt.type === "error") {
                return { ...msg, error: evt.message };
              }
              if (evt.type === "done") {
                return { ...msg, isStreaming: false };
              }
              return msg;
            }),
          );
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        onMessagesChange(targetStudentId, (prev) =>
          prev.map((msg) =>
            msg.id === assistantMsgId ? { ...msg, isStreaming: false } : msg,
          ),
        );
        return;
      }
      const errMsg = err instanceof Error ? err.message : "Streaming interrupted.";
      onMessagesChange(targetStudentId, (prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId
            ? { ...msg, error: errMsg, isStreaming: false }
            : msg,
        ),
      );
    } finally {
      onMessagesChange(targetStudentId, (prev) =>
        prev.map((msg) =>
          msg.id === assistantMsgId ? { ...msg, isStreaming: false } : msg,
        ),
      );
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsStreaming(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Workspace Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Bhai Super Agent Workspace
            </div>
            <div className="text-[11px] text-slate-500">
              Orchestrates progress tools + Uzi, Kabir & Lilic
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!geminiConfigured && (
            <Badge variant="warning">
              <AlertTriangle className="h-3 w-3" />
              GEMINI_API_KEY not set
            </Badge>
          )}
          {simulateFallback && (
            <Badge variant="warning">Simulated Fallback Active</Badge>
          )}
          {messages.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={isStreaming}
              onClick={() => dashboard && onMessagesChange(dashboard.student.id, () => [])}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Chat History */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-2xl space-y-5 py-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <Badge variant="indigo">Brainheaters AI – Bhai</Badge>
              <h2 className="mt-2.5 text-lg font-semibold text-slate-900">
                Ready to plan your study path
                {dashboard ? `, ${dashboard.student.name.split(" ")[0]}` : ""}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Ask Bhai about your remaining BH Notes, weak modules, ATKT strategy, or
                existing Pluto/Kabir/Lilic resources. Every number is pulled live from your
                academic database.
              </p>
            </div>

            <StarterPrompts
              subjectName={primarySubject}
              disabled={isStreaming || !dashboard}
              onSelectPrompt={sendQuery}
            />
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.map((m) => (
              <ChatMessage
                key={m.id}
                message={m}
                studentId={dashboard?.student.id ?? ""}
                onActionExecuted={onActionExecuted}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Sticky Input Footer */}
      <div className="border-t border-slate-200 bg-slate-50/90 px-4 py-3">
        <div className="mx-auto max-w-3xl space-y-2">
          {messages.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {[
                `How can I clear my ATKT in ${primarySubject}?`,
                `Plan my next 3 days for ${primarySubject}.`,
                "Where am I weak right now and what should I fix first?",
              ].map((quick) => (
                <button
                  key={quick}
                  type="button"
                  disabled={isStreaming || !dashboard}
                  onClick={() => sendQuery(quick)}
                  className="shrink-0 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 hover:border-indigo-300 hover:text-indigo-800 cursor-pointer disabled:opacity-50"
                >
                  {quick}
                </button>
              ))}
            </div>
          )}
          <ChatInput
            value={input}
            onChange={setInput}
            onSubmit={() => sendQuery(input)}
            disabled={isStreaming || !dashboard}
          />
        </div>
      </div>
    </div>
  );
}
