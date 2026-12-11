"use client";

import { Menu, PanelRight, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { PersonaSwitcher } from "@/components/student/PersonaSwitcher";
import type { StudentSummary } from "@/types/student";

export function Topbar({
  pageTitle,
  students,
  activeStudent,
  onSelectStudent,
  onOpenMobileNav,
  onToggleSnapshot,
  simulateFallback,
  loadingStudent,
}: {
  pageTitle: string;
  students: StudentSummary[];
  activeStudent: StudentSummary | null;
  onSelectStudent: (studentId: string) => void;
  onOpenMobileNav: () => void;
  onToggleSnapshot: () => void;
  simulateFallback: boolean;
  loadingStudent: boolean;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation"
          className="lg:hidden rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-slate-900">
              {pageTitle}
            </h1>
            {simulateFallback && (
              <Badge variant="warning" className="hidden sm:inline-flex">
                <ShieldAlert className="h-3 w-3" />
                Fallback Sim
              </Badge>
            )}
          </div>
          {activeStudent && (
            <p className="hidden sm:block truncate text-[11px] text-slate-500">
              Semester {activeStudent.semester} • {activeStudent.branch} •{" "}
              {activeStudent.university}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <PersonaSwitcher
          students={students}
          activeStudentId={activeStudent?.id ?? ""}
          onSelectStudent={onSelectStudent}
          disabled={loadingStudent}
        />
        <button
          type="button"
          onClick={onToggleSnapshot}
          aria-label="Toggle student snapshot"
          className="xl:hidden inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <PanelRight className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Snapshot</span>
        </button>
      </div>
    </header>
  );
}
