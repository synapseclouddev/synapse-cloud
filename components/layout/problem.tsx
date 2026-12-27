export function Problem({ text }: { text: string }) {
  if (!text) {
    return null;
  }

  return (
    <div role="alert" className="rounded-md border border-foreground px-3 py-2 text-sm text-foreground">
      {text}
    </div>
  );
}
