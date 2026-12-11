"use client";

import { BookOpenCheck, Scale, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { SpecialistConsultResult } from "@/types/agent";

export function AgentHandoff({
  consultation,
}: {
  consultation: SpecialistConsultResult;
}) {
  const icon =
    consultation.specialist === "UZI" ? (
      <Scale className="h-4 w-4 text-amber-700" />
    ) : consultation.specialist === "KABIR" ? (
      <BookOpenCheck className="h-4 w-4 text-indigo-700" />
    ) : (
      <Sparkles className="h-4 w-4 text-sky-700" />
    );

  const badgeVariant =
    consultation.specialist === "UZI"
      ? "warning"
      : consultation.specialist === "KABIR"
        ? "indigo"
        : "info";

  return (
    <div className="mb-3 rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-xs font-semibold text-slate-900">
            {consultation.headline}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant={badgeVariant}>Specialist: {consultation.specialist}</Badge>
          {consultation.requiresVerification && (
            <Badge variant="warning">Verify Official Circular</Badge>
          )}
        </div>
      </div>

      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-700">
        {consultation.guidance}
      </p>
      <div className="mt-1.5 text-[10px] text-slate-500">
        Source: {consultation.groundedSource} • {consultation.latencyMs}ms
      </div>
    </div>
  );
}
