"use client";

import { CheckCircle2, Loader2, XCircle, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProgressStepItem } from "@/types/agent";

export function ToolProgress({ steps }: { steps: ProgressStepItem[] }) {
  if (steps.length === 0) return null;

  return (
    <div className="mb-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 space-y-1.5">
      {steps.map((step) => (
        <div
          key={step.id}
          className={cn(
            "flex items-center justify-between gap-2 text-xs",
            step.status === "error" ? "text-rose-700" : "text-slate-700",
          )}
        >
          <div className="flex items-center gap-2 min-w-0">
            {step.status === "running" && (
              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-600" />
            )}
            {step.status === "success" && (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            )}
            {step.status === "error" && (
              <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-600" />
            )}
            <span className="truncate font-medium">{step.label}</span>
            {step.detail && (
              <span
                className={cn(
                  "text-[11px] truncate",
                  step.status === "error"
                    ? "text-rose-600"
                    : "hidden sm:inline text-slate-400",
                )}
              >
                ({step.detail})
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {step.cacheHit && (
              <span className="inline-flex items-center gap-0.5 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                <Zap className="h-2.5 w-2.5" />
                cached
              </span>
            )}
            {typeof step.latencyMs === "number" && step.status === "success" && (
              <span className="font-mono text-[10px] text-slate-400">
                {step.latencyMs}ms
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
