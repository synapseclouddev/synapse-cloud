"use client";

import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { cn } from "@/lib/utils";

export function Tabs({ label, items }: { label: string; items: { id: string; label: string; panel: ReactNode }[] }) {
  const [active, setActive] = useState(items[0].id);
  const prefix = useId();

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;

    if (!step) return;

    const index = items.findIndex((item) => item.id === active);
    const next = (index + step + items.length) % items.length;

    event.preventDefault();
    setActive(items[next].id);
    event.currentTarget.querySelectorAll("button")[next].focus();
  }

  return (
    <div className="min-w-0">
      <div role="tablist" aria-label={label} onKeyDown={move} className="mb-6 flex gap-2 overflow-x-auto [scrollbar-width:none]">
        {items.map((item) => (
          <button
            key={item.id}
            id={`${prefix}-${item.id}-tab`}
            type="button"
            role="tab"
            aria-selected={item.id === active}
            aria-controls={`${prefix}-${item.id}`}
            tabIndex={item.id === active ? 0 : -1}
            onClick={() => setActive(item.id)}
            className={cn("h-10 shrink-0 rounded-md border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-foreground", item.id === active ? "border-foreground text-foreground" : "border-border text-secondary hover:border-border-hover hover:text-foreground")}
          >
            {item.label}
          </button>
        ))}
      </div>

      {items.map((item) => (
        <div key={item.id} id={`${prefix}-${item.id}`} role="tabpanel" className="page-in" aria-labelledby={`${prefix}-${item.id}-tab`} hidden={item.id !== active}>
          {item.id === active && item.panel}
        </div>
      ))}
    </div>
  );
}
