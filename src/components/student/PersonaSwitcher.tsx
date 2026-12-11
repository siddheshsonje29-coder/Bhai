"use client";

import { ChevronDown, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StudentSummary } from "@/types/student";

export function PersonaSwitcher({
  students,
  activeStudentId,
  onSelectStudent,
  disabled,
}: {
  students: StudentSummary[];
  activeStudentId: string;
  onSelectStudent: (studentId: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="hidden md:flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1">
        {students.map((student) => {
          const active = student.id === activeStudentId;
          return (
            <button
              key={student.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectStudent(student.id)}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer disabled:opacity-60",
                active
                  ? "bg-white text-indigo-800 shadow-xs border border-slate-200"
                  : "text-slate-600 hover:text-slate-900",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
                  active
                    ? "bg-indigo-700 text-white"
                    : "bg-slate-200 text-slate-700",
                )}
              >
                {student.avatar}
              </span>
              <span>{student.name}</span>
            </button>
          );
        })}
      </div>

      {/* Compact select on mobile */}
      <div className="relative md:hidden">
        <Users className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        <select
          aria-label="Switch Student Persona"
          disabled={disabled}
          value={activeStudentId}
          onChange={(e) => onSelectStudent(e.target.value)}
          className="appearance-none rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-medium text-slate-800"
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} (Sem {s.semester})
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
      </div>
    </div>
  );
}
