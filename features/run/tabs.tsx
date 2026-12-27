import { Box, Terminal } from "lucide-react";
import type { KeyboardEvent } from "react";

import { cn } from "@/lib/utils";

export type Mode = "command" | "wasm";

const MODES = [
  { id: "command", label: "Command", icon: Terminal },
  { id: "wasm", label: "WASM module", icon: Box },
] as const;

export function RunModeTabs({ value, onChange }: { value: Mode; onChange: (mode: Mode) => void }) {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    const next = value === "command" ? "wasm" : "command";

    event.preventDefault();
    onChange(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-mode="${next}"]`)?.focus();
  };

  return (
    <div role="tablist" aria-label="Type" onKeyDown={move} className="flex gap-2 border-b border-border-subtle px-4">
      {MODES.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          data-mode={id}
          aria-selected={value === id}
          tabIndex={value === id ? 0 : -1}
          onClick={() => onChange(id)}
          className={cn(
            "-mb-px flex h-14 items-center gap-2.5 border-b-2 px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:bg-surface-hover",
            value === id ? "border-foreground text-foreground" : "border-transparent text-secondary hover:text-foreground",
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
