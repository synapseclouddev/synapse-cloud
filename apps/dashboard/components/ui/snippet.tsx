import { CopyButton } from "@/components/ui/copy-button";

export function Snippet({ label, text }: { label: string; text: string }) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-secondary">{label}</span>
        <CopyButton text={text} label={`Copy ${label.toLowerCase()}`} size="icon" />
      </div>
      <pre className="whitespace-pre-wrap break-all rounded-md border border-border-subtle bg-background p-3 font-mono text-xs leading-5">{text}</pre>
    </div>
  );
}
