import type { Tool } from "@/lib/api";

export function ToolList({ tools }: { tools?: Tool[] }) {
  if (!tools?.length) {
    return <p className="text-sm text-secondary">No tool found on this machine.</p>;
  }

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
      {tools.map((found) => (
        <div key={found.name} className="flex justify-between gap-3">
          <dt className="font-mono">{found.name}</dt>
          <dd className="truncate text-secondary tabular-nums">{found.version}</dd>
        </div>
      ))}
    </dl>
  );
}
