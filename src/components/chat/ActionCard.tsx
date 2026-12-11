"use client";

import { useState } from "react";
import {
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  Scale,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { MutateOrRecommendOutput } from "@/lib/schemas/action.schema";
import type { ActionCardData } from "@/types/agent";

export function ActionCard({
  action,
  studentId,
  onExecuted,
}: {
  action: ActionCardData;
  studentId: string;
  onExecuted: (output: MutateOrRecommendOutput) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [completedMsg, setCompletedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isMutation = action.type === "SCHEDULE_REVISION";
  const isLocked = isMutation && Boolean(completedMsg);

  async function handleClick() {
    if (loading || isLocked) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          action: action.payload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Action execution failed.");
      }
      const output = json as MutateOrRecommendOutput;
      setCompletedMsg(output.message);
      onExecuted(output);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to execute action.");
    } finally {
      setLoading(false);
    }
  }

  const Icon =
    action.type === "SCHEDULE_REVISION"
      ? CalendarPlus
      : action.type === "OPEN_PLUTO_NOTE"
        ? FileText
        : action.type === "OPEN_KABIR_PACK"
          ? BookOpen
          : action.type === "START_QUIZ"
            ? HelpCircle
            : Scale;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs flex flex-col justify-between gap-2.5">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <Icon className="h-4 w-4" />
            </div>
            <h5 className="text-xs font-semibold text-slate-900">{action.title}</h5>
          </div>
          {action.badge && <Badge variant="indigo">{action.badge}</Badge>}
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
          {action.description}
        </p>
      </div>

      <div>
        <Button
          type="button"
          size="sm"
          variant={isLocked ? "outline" : isMutation ? "primary" : "outline"}
          disabled={loading || isLocked}
          onClick={handleClick}
          className="w-full justify-center"
        >
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Executing...
            </>
          ) : isLocked ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Added to My Plan
            </>
          ) : (
            action.buttonLabel
          )}
        </Button>
        {completedMsg && !isMutation && (
          <p className="mt-1 text-[10px] text-emerald-700">{completedMsg}</p>
        )}
        {completedMsg && isMutation && (
          <p className="mt-1 text-[10px] text-emerald-700">{completedMsg}</p>
        )}
        {errorMsg && <p className="mt-1 text-[10px] text-rose-600">{errorMsg}</p>}
      </div>
    </div>
  );
}
