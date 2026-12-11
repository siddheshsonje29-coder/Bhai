"use client";

import { Clock, Flame, GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { StudentSummary } from "@/types/student";

export function ProgressOverview({ student }: { student: StudentSummary }) {
  const hoursPct = Math.min(
    100,
    Math.round((student.weeklyReadingHours / student.weeklyReadingTarget) * 100),
  );

  return (
    <Card className="p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-700 text-xs font-bold text-white">
            {student.avatar}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">{student.name}</h3>
            <p className="text-[11px] text-slate-500">
              Sem {student.semester} • {student.branch}
            </p>
          </div>
        </div>
        <Badge variant="indigo">
          <GraduationCap className="h-3 w-3" />
          {student.university}
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-2">
          <div className="flex items-center gap-1 text-[11px] text-slate-500">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            Study Streak
          </div>
          <div className="mt-0.5 text-sm font-semibold text-slate-900">
            {student.studyStreak} days
          </div>
        </div>
        <div className="rounded-lg border border-slate-100 bg-slate-50/80 px-2.5 py-2">
          <div className="flex items-center gap-1 text-[11px] text-slate-500">
            <Clock className="h-3.5 w-3.5 text-indigo-600" />
            Weekly Hours
          </div>
          <div className="mt-0.5 text-sm font-semibold text-slate-900">
            {student.weeklyReadingHours}h{" "}
            <span className="text-xs font-normal text-slate-500">
              / {student.weeklyReadingTarget}h
            </span>
          </div>
        </div>
      </div>

      <div className="mt-2.5">
        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
          <span>Weekly Target Pace</span>
          <span className="font-medium text-slate-700">{hoursPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-indigo-600 transition-all"
            style={{ width: `${hoursPct}%` }}
          />
        </div>
      </div>
    </Card>
  );
}
