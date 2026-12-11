"use client";

import type { KeyboardEvent } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ChatInput({
  value,
  onChange,
  onSubmit,
  disabled,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && value.trim()) {
        onSubmit();
      }
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-xs focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
      <textarea
        rows={2}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={
          placeholder ??
          "Ask Bhai about ATKT recovery, weak modules, 3-day study plans, or existing notes..."
        }
        className="w-full resize-none border-0 bg-transparent px-2 py-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
      />
      <div className="mt-1 flex items-center justify-between px-2 pb-0.5">
        <span className="text-[11px] text-slate-400">
          Press Enter to send • Shift+Enter for new line
        </span>
        <Button
          type="button"
          size="sm"
          disabled={disabled || !value.trim()}
          onClick={onSubmit}
        >
          {disabled ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Thinking
            </>
          ) : (
            <>
              Ask Bhai
              <ArrowUp className="h-3.5 w-3.5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
