"use client";

import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Database, XCircle, Zap } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { ToolCallTrace } from "@/types/trace";

function ToolLogItem({ tool }: { tool: ToolCallTrace }) {
  const [showResult, setShowResult] = useState(false);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono font-medium text-slate-800">
          {tool.status === "success" ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-rose-600" />
          )}
          <span>{tool.toolName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {tool.cacheHit ? (
            <Badge variant="info">
              <Zap className="h-3 w-3" />
              cacheHit
            </Badge>
          ) : (
            <Badge variant="neutral">
              <Database className="h-3 w-3" />
              DB Query
            </Badge>
          )}
          <Badge variant={tool.status === "success" ? "success" : "danger"}>
            {tool.latencyMs}ms
          </Badge>
        </div>
      </div>
      <p className="mt-1 text-slate-600">{tool.summary}</p>
      <pre className="mt-1.5 overflow-x-auto rounded bg-slate-50 p-1.5 font-mono text-[11px] text-slate-600">
        args: {JSON.stringify(tool.args)}
      </pre>
      {tool.result !== undefined && (
        <div className="mt-1.5">
          <button
            type="button"
            onClick={() => setShowResult((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
          >
            {showResult ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
            {showResult ? "Hide Tool Output" : "View Tool Output"}
          </button>
          {showResult && (
            <pre className="mt-1 max-h-48 overflow-auto rounded bg-slate-50 p-2 font-mono text-[10px] text-slate-700 border border-slate-100">
              {JSON.stringify(tool.result, null, 2)}
            </pre>
          )}
        </div>
      )}
      {tool.error && <p className="mt-1 text-rose-600">Error: {tool.error}</p>}
    </div>
  );
}

export function ToolExecutionLog({ tools }: { tools: ToolCallTrace[] }) {
  if (tools.length === 0) {
    return (
      <p className="text-xs text-slate-500">No backend tools were invoked for this turn.</p>
    );
  }

  return (
    <div className="space-y-2">
      {tools.map((tool, index) => (
        <ToolLogItem key={`${tool.toolName}-${index}`} tool={tool} />
      ))}
    </div>
  );
}
