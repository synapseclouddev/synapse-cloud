import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Size = "md" | "lg";

export const CONTROL_LG = "h-[42px] rounded-[7px]";

export function Input({ className, size = "md", ...props }: Omit<ComponentProps<"input">, "size"> & { size?: Size }) {
  return <input className={cn("h-control w-full rounded-control bg-input px-3 text-sm", size === "lg" && CONTROL_LG, className)} {...props} />;
}

export function Textarea({ className, size = "md", ...props }: ComponentProps<"textarea"> & { size?: Size }) {
  return <textarea className={cn("min-h-[84px] w-full resize-y rounded-control px-3 py-2 text-sm leading-5", size === "lg" && "rounded-[7px]", className)} {...props} />;
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("block text-sm", className)}>
      <span className="block text-xs text-secondary mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground mt-1">{hint}</span>}
    </label>
  );
}
