"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

function copyWithSelection(text: string) {
  const area = document.createElement("textarea");
  const focused = document.activeElement as HTMLElement | null;

  area.value = text;
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.append(area);
  area.select();

  const copied = document.execCommand("copy");

  area.remove();
  focused?.focus();

  if (!copied) {
    throw new Error("copy failed");
  }
}

async function copyText(text: string) {
  if (window.isSecureContext) {
    await navigator.clipboard.writeText(text);
  } else {
    copyWithSelection(text);
  }
}

export function CopyButton({ text, label = "Copy", size = "sm" }: { text: string; label?: string; size?: "sm" | "icon" }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await copyText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { setDone(false); }
  };
  if (size === "icon") return <Button type="button" size="icon" variant="ghost" aria-label={label} onClick={copy}>{done ? <Check className="size-3.5" strokeWidth={2.5} /> : <Copy className="size-3.5" strokeWidth={1.75} />}</Button>;
  return <Button type="button" size="sm" variant="outline" onClick={copy}>{done ? <Check className="size-3.5" strokeWidth={2.5} /> : <Copy className="size-3.5" strokeWidth={1.75} />}<span>{done ? "Copied" : label}</span></Button>;
}
