"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { SubjectProgressSummary } from "@/types/student";

export function SubjectProgress({
  subjects,
  aggregationMethod,
}: {
  subjects: SubjectProgressSummary[];
  aggregationMethod?: string;
}) {
  const [expandedSubjectIds, setExpandedSubjectIds] = useState<Record<string, boolean>>({});

  function toggleMaterials(subjectId: string) {
    setExpandedSubjectIds((prev) => ({
      ...prev,
      [subjectId]: !prev[subjectId],
    }));
  }

  return (
    <Card className="p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 text-indigo-700" />
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Subject Progress
          </h4>
        </div>
        <span className="text-[11px] text-slate-400">{subjects.length} subjects</span>
      </div>

      <div className="space-y-3">
        {subjects.map((subj) => {
          const barColor =
            subj.overallProgressPercent < 50
              ? "bg-rose-500"
              : subj.overallProgressPercent < 75
                ? "bg-amber-500"
                : "bg-emerald-600";
          const isOpen = Boolean(expandedSubjectIds[subj.subjectId]);

          return (
            <div
              key={subj.subjectId}
              className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {subj.subjectName}
                  </div>
                  <div className="text-[10px] text-slate-500">{subj.code}</div>
                </div>
                <span className="text-xs font-bold text-slate-900">
                  {subj.overallProgressPercent}%
                </span>
              </div>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={cn("h-full rounded-full transition-all", barColor)}
                  style={{ width: `${subj.overallProgressPercent}%` }}
                />
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] text-slate-600">
                <div>
                  BH Notes:{" "}
                  <strong className="text-slate-800">
                    {subj.bhNotesCompletionPercent}%
                  </strong>{" "}
                  ({subj.bhNotesRemainingPages}p left)
                </div>
                <div>
                  PYQs:{" "}
                  <strong className="text-slate-800">
                    {subj.completedPyqs}/{subj.totalPyqs}
                  </strong>{" "}
                  done
                </div>
                <div>
                  Remaining:{" "}
                  <strong className="text-slate-800">{subj.remainingPages}</strong> pages
                </div>
                <div>
                  VIVA {subj.vivaCompletionPercent}% • QBank {subj.qbankCompletionPercent}%
                </div>
              </div>

              <button
                type="button"
                onClick={() => toggleMaterials(subj.subjectId)}
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer"
              >
                {isOpen ? (
                  <ChevronDown className="h-3 w-3" />
                ) : (
                  <ChevronRight className="h-3 w-3" />
                )}
                {isOpen
                  ? "Hide materials"
                  : `View all ${subj.materials.length} materials`}
              </button>

              {isOpen && (
                <div className="mt-2 space-y-1 border-t border-slate-200/70 pt-2">
                  {subj.materials.map((mat) => (
                    <div
                      key={mat.id}
                      className="flex items-center justify-between gap-2 text-[11px] text-slate-600"
                    >
                      <span className="truncate">
                        <span className="font-mono text-[10px] text-slate-400 mr-1">
                          [{mat.type}]
                        </span>
                        {mat.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-700">
                        {mat.readPages}/{mat.totalPages} ({mat.completionPercent}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {aggregationMethod && (
        <p className="mt-2.5 text-[10px] leading-relaxed text-slate-400">
          {aggregationMethod}
        </p>
      )}
    </Card>
  );
}
