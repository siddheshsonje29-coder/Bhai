"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Cpu,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ToolExecutionLog } from "./ToolExecutionLog";
import type { DeveloperTrace } from "@/types/trace";

export function TraceDrawer({ trace }: { trace: DeveloperTrace }) {
  const [open, setOpen] = useState(false);

  const inputTok =
    trace.tokenUsage.availability === "actual" && trace.tokenUsage.inputTokens !== null
      ? trace.tokenUsage.inputTokens.toLocaleString()
      : "Unavailable";
  const outputTok =
    trace.tokenUsage.availability === "actual" && trace.tokenUsage.outputTokens !== null
      ? trace.tokenUsage.outputTokens.toLocaleString()
      : "Unavailable";
  const totalTok =
    trace.tokenUsage.availability === "actual" && trace.tokenUsage.totalTokens !== null
      ? trace.tokenUsage.totalTokens.toLocaleString()
      : "Unavailable";

  const costSummary =
    trace.estimatedCostUsd !== null ? `$${trace.estimatedCostUsd.toFixed(6)}` : "Unavailable";

  return (
    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/80">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-100/70 rounded-xl cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-2">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
          )}
          <Terminal className="h-3.5 w-3.5 text-indigo-700" />
          <span>{open ? "Hide Execution Trace" : "View Execution Trace"}</span>
          <Badge variant="neutral">{trace.toolsCalled.length} tools</Badge>
          <Badge variant="indigo">{trace.totalLatencyMs}ms</Badge>
          {trace.selectedSpecialist !== "NONE" && (
            <Badge variant="info">Specialist: {trace.selectedSpecialist}</Badge>
          )}
          {trace.fallbackTriggered && (
            <Badge variant="warning">
              <AlertTriangle className="h-3 w-3" />
              {trace.simulatedFallback ? "Simulated Fallback" : "Fallback Used"}
            </Badge>
          )}
        </div>
        <span className="hidden sm:inline font-mono text-[11px] text-slate-500">
          {trace.selectedModel}
        </span>
      </button>

      {open && (
        <div className="border-t border-slate-200 px-3 py-3 space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="text-[11px] text-slate-500">Total Latency</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {trace.totalLatencyMs} ms
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="text-[11px] text-slate-500">Input Tokens</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {inputTok}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="text-[11px] text-slate-500">Output Tokens</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {outputTok}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="text-[11px] text-slate-500">Total Tokens</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {totalTok}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="text-[11px] text-slate-500">Est. API Cost</div>
              <div className="mt-0.5 font-mono font-semibold text-slate-900">
                {costSummary}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <div className="text-[11px] text-slate-500">Fallback Status</div>
              <div className="mt-0.5 font-semibold text-slate-900">
                {trace.fallbackTriggered
                  ? trace.simulatedFallback
                    ? "Simulated Triggered"
                    : "Triggered"
                  : "Primary OK"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600">
            <Cpu className="h-3.5 w-3.5 text-slate-500" />
            <span>
              <strong>Intent:</strong> {trace.intent}
            </span>
            <span>•</span>
            <span>
              <strong>Selected Model:</strong> {trace.selectedModel} (primary:{" "}
              {trace.primaryModel}, fallback: {trace.fallbackModel})
            </span>
            <span>•</span>
            <span>
              <strong>Specialist:</strong> {trace.selectedSpecialist}
            </span>
            <span>•</span>
            <span>
              <strong>Cache Hit:</strong> {trace.cacheHit ? "true" : "false"}
            </span>
          </div>

          {trace.errorInfo && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 text-[11px] text-amber-900">
              <strong>Diagnostic Note:</strong> {trace.errorInfo}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <Activity className="h-3 w-3" />
              Tool Executions (Args, Results & Latency)
            </div>
            <ToolExecutionLog tools={trace.toolsCalled} />
          </div>

          <p className="text-[11px] text-slate-500">{trace.costNote}</p>
        </div>
      )}
    </div>
  );
}
