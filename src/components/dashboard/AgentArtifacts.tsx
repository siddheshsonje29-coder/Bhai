"use client";

import { ExternalLink, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { ArtifactItem } from "@/types/student";

function agentVariant(agent: string) {
  if (agent === "PLUTO") return "indigo" as const;
  if (agent === "KABIR") return "warning" as const;
  if (agent === "LILIC") return "info" as const;
  return "neutral" as const;
}

export function AgentArtifacts({
  artifacts,
  onOpenArtifact,
}: {
  artifacts: ArtifactItem[];
  onOpenArtifact: (artifact: ArtifactItem) => void;
}) {
  return (
    <Card className="p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-indigo-700" />
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Saved Agent Work
          </h4>
        </div>
        <span className="text-[11px] text-slate-400">{artifacts.length} items</span>
      </div>

      {artifacts.length === 0 ? (
        <p className="text-xs text-slate-500">No saved agent artifacts yet.</p>
      ) : (
        <div className="space-y-2">
          {artifacts.map((art) => (
            <div
              key={art.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 p-2.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={agentVariant(art.agent)}>{art.agent}</Badge>
                  <span className="text-[10px] text-slate-500">{art.subject}</span>
                </div>
                <div className="mt-1 truncate text-xs font-semibold text-slate-900">
                  {art.title}
                </div>
                <div className="mt-0.5 text-[10px] text-slate-400">
                  {new Date(art.createdAt).toLocaleDateString()}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenArtifact(art)}
                className="shrink-0 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 cursor-pointer"
              >
                Open
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
