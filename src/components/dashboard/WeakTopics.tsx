"use client";

import { useState } from "react";
import { AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { ModuleWeaknessItem } from "@/types/student";

function weaknessVariant(level: ModuleWeaknessItem["weaknessLevel"]) {
  switch (level) {
    case "CRITICAL":
      return "danger" as const;
    case "WEAK":
      return "warning" as const;
    case "MODERATE":
      return "info" as const;
    case "STRONG":
      return "success" as const;
  }
}

export function WeakTopics({ modules }: { modules: ModuleWeaknessItem[] }) {
  const [showAll, setShowAll] = useState(false);
  const visibleModules = showAll ? modules : modules.slice(0, 4);

  return (
    <Card className="p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Weak Topics
          </h4>
        </div>
        <span className="text-[11px] text-slate-400">
          {modules.length} modules
        </span>
      </div>

      <div className="space-y-2">
        {visibleModules.map((mod) => (
          <div
            key={mod.id}
            className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-slate-900">{mod.module}</div>
                <div className="text-[10px] text-slate-500">{mod.subjectName}</div>
              </div>
              <Badge variant={weaknessVariant(mod.weaknessLevel)}>
                {mod.weaknessLevel}
              </Badge>
            </div>
            <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-600">
              <span>
                Quiz: <strong className="text-slate-900">{mod.quizScore}%</strong>
              </span>
              <span>
                Lab: <strong className="text-slate-900">{mod.labScore}%</strong>
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-600">
              {mod.suggestedNextStep}
            </p>
          </div>
        ))}
      </div>

      {modules.length > 4 && (
        <button
          type="button"
          onClick={() => setShowAll((prev) => !prev)}
          className="mt-2.5 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
        >
          {showAll ? "Show top 4 weakest" : `Show all ${modules.length} modules`}
        </button>
      )}
    </Card>
  );
}
