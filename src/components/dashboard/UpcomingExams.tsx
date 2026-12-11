"use client";

import { CalendarClock } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { ExamItem } from "@/types/student";

export function UpcomingExams({ exams }: { exams: ExamItem[] }) {
  return (
    <Card className="p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5 text-indigo-700" />
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
            Upcoming Exams
          </h4>
        </div>
        <span className="text-[11px] text-slate-400">{exams.length} scheduled</span>
      </div>

      {exams.length === 0 ? (
        <p className="text-xs text-slate-500">No upcoming examinations recorded.</p>
      ) : (
        <div className="space-y-2">
          {exams.map((exam) => {
            const isUrgent = exam.daysRemaining <= 4;
            const isAtkt = exam.examType.toUpperCase().includes("ATKT");
            return (
              <div
                key={exam.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-2.5 py-2"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900">
                      {exam.subject}
                    </span>
                    <Badge variant={isAtkt ? "danger" : "neutral"}>{exam.examType}</Badge>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {new Date(exam.examDate).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                </div>
                <Badge variant={isUrgent ? "danger" : "indigo"}>
                  {exam.daysRemaining === 0
                    ? "Today"
                    : exam.daysRemaining === 1
                      ? "1 day left"
                      : `${exam.daysRemaining} days left`}
                </Badge>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
