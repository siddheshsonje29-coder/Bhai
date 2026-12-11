"use client";

import {
  BookMarked,
  CalendarDays,
  LayoutDashboard,
  MessageSquare,
  Terminal,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavSection =
  | "dashboard"
  | "chat"
  | "plan"
  | "resources"
  | "profile"
  | "developer";

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "chat", label: "Chat with Bhai", icon: MessageSquare },
  { id: "plan", label: "My Study Plan", icon: CalendarDays },
  { id: "resources", label: "My Resources", icon: BookMarked },
  { id: "profile", label: "Student Profile", icon: UserCheck },
  { id: "developer", label: "Developer Tools", icon: Terminal },
];

export function AppSidebar({
  activeNav,
  onSelectNav,
  mobileOpen,
  onCloseMobile,
  simulateFallback,
}: {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  simulateFallback: boolean;
}) {
  const sidebarBody = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 w-60">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-700 text-sm font-bold text-white shadow-xs">
              B
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900">
                Bhai
              </div>
              <div className="text-[10px] font-medium text-slate-500">
                Brainheaters AI
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden rounded-lg p-1 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="p-2.5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  onCloseMobile();
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                  active
                    ? "bg-indigo-50 text-indigo-800 border border-indigo-200/80"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900",
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-indigo-700" : "text-slate-400",
                    )}
                  />
                  {item.label}
                </span>
                {item.id === "developer" && simulateFallback && (
                  <span className="h-2 w-2 rounded-full bg-amber-500" title="Fallback simulation active" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="border-t border-slate-200 p-3 text-[11px] text-slate-500 space-y-1">
        <div className="font-semibold text-slate-700">Agentic Study Orchestrator</div>
        <p className="leading-snug text-slate-500">
          Connected to self-seeded POC academic database & Uzi / Kabir / Lilic specialists.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarBody}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
          />
          <div className="relative z-50 h-full">{sidebarBody}</div>
        </div>
      )}
    </>
  );
}
