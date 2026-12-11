"use client";

import { AlertTriangle, Bot, User } from "lucide-react";
import { ActionCard } from "./ActionCard";
import { AgentHandoff } from "./AgentHandoff";
import { ToolProgress } from "./ToolProgress";
import { TraceDrawer } from "@/components/trace/TraceDrawer";
import type { MutateOrRecommendOutput } from "@/lib/schemas/action.schema";
import type {
  ActionCardData,
  ProgressStepItem,
  SpecialistConsultResult,
} from "@/types/agent";
import type { DeveloperTrace } from "@/types/trace";

export interface ChatMessageModel {
  id: string;
  role: "user" | "assistant";
  content: string;
  steps?: ProgressStepItem[];
  consultation?: SpecialistConsultResult | null;
  actions?: ActionCardData[];
  trace?: DeveloperTrace | null;
  error?: string | null;
  isStreaming?: boolean;
}

function FormattedProse({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={i} className="pt-1 text-sm font-semibold text-slate-900">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3 key={i} className="pt-1.5 text-base font-semibold text-slate-900">
              {trimmed.slice(3)}
            </h3>
          );
        }
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
              <span>{renderInlineBold(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineBold(trimmed)}</p>;
      })}
    </div>
  );
}

function renderInlineBold(text: string) {
  const segments = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return segments.map((seg, idx) => {
    if (seg.startsWith("**") && seg.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (seg.startsWith("`") && seg.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs text-indigo-800"
        >
          {seg.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{seg}</span>;
  });
}

export function ChatMessage({
  message,
  studentId,
  onActionExecuted,
}: {
  message: ChatMessageModel;
  studentId: string;
  onActionExecuted: (output: MutateOrRecommendOutput) => void;
}) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end gap-2.5">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-700 px-4 py-2.5 text-sm text-white shadow-xs">
          {message.content}
        </div>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
          <User className="h-4 w-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-white shadow-xs">
        <Bot className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-slate-200 bg-white p-4 shadow-2xs">
        {message.steps && message.steps.length > 0 && (
          <ToolProgress steps={message.steps} />
        )}

        {message.consultation && (
          <AgentHandoff consultation={message.consultation} />
        )}

        {message.error && (
          <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-700" />
              Gemini Model Notice
            </div>
            <p className="mt-1 leading-relaxed">{message.error}</p>
            <p className="mt-1.5 text-[11px] text-amber-800">
              Backend database tools, specialist consultation, and Action Cards above/below
              still ran against live database records without fabricating an AI response.
            </p>
          </div>
        )}

        {message.content ? (
          <FormattedProse text={message.content} />
        ) : message.isStreaming && !message.error ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-indigo-600" />
            Orchestrating tools & streaming response...
          </div>
        ) : null}

        {message.actions && message.actions.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Recommended Actions
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {message.actions.map((action) => (
                <ActionCard
                  key={action.id}
                  action={action}
                  studentId={studentId}
                  onExecuted={onActionExecuted}
                />
              ))}
            </div>
          </div>
        )}

        {message.trace && <TraceDrawer trace={message.trace} />}
      </div>
    </div>
  );
}
