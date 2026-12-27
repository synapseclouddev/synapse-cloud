import type { ReactNode } from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function Section({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-[15px] font-semibold">{title}</legend>
      <div className={cn("grid gap-x-6 gap-y-3", className)}>{children}</div>
    </fieldset>
  );
}

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  error?: string;
  placeholder?: string;
  numeric?: boolean;
}

export function TextField({ label, value, onChange, unit, error, placeholder, numeric }: Props) {
  return (
    <label className="block min-w-0 text-sm">
      <span className="mb-1 block text-[13px] text-secondary">{label}</span>

      <span className="relative block">
        <Input
          type="text"
          inputMode={numeric ? "decimal" : undefined}
          value={value}
          placeholder={placeholder}
          aria-invalid={!!error || undefined}
          onChange={(event) => onChange(event.target.value)}
          className={cn("font-mono", unit && "pr-14", error && "border-status-bad")}
        />

        {unit && <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded bg-surface-selected px-2 py-0.5 text-xs text-secondary">{unit}</span>}
      </span>

      {error && <span className="mt-1 block text-xs text-status-bad">{error}</span>}
    </label>
  );
}
