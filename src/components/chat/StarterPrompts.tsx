"use client";

import { Sparkles } from "lucide-react";

export function StarterPrompts({
  subjectName,
  onSelectPrompt,
  disabled,
}: {
  subjectName: string;
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
}) {
  const prompts = [
    `Plan my next 3 days for ${subjectName}.`,
    `What should I study for ${subjectName}?`,
    `How much should I study for ${subjectName}?`,
    `How can I clear my ATKT in ${subjectName}?`,
    "Where am I weak right now and what should I fix first?",
    `What notes or Kabir packs have I already made for ${subjectName}?`,
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
        <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
        Suggested Academic Prompts ({subjectName})
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={disabled}
            onClick={() => onSelectPrompt(prompt)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-900 cursor-pointer disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
