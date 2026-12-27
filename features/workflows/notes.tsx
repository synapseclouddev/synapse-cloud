import type { TranslationNote } from "@/lib/api";

function Group({ title, items }: { title: string; items: string[] }) {
  if (!items.length) {
    return null;
  }

  return (
    <section>
      <h3 className="font-medium">{title}</h3>

      <ul className="mt-1 space-y-1 text-[13px] leading-5 text-secondary">
        {items.map((item) => (
          <li key={item} className="wrap-anywhere">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

const count = (items: string[], one: string, many: string) => (items.length ? `${items.length} ${items.length === 1 ? one : many}` : "");

interface Props {
  notes: TranslationNote[];
  sources: string[];
  accepted: boolean;
  onAccept: (accepted: boolean) => void;
}

export function WorkflowNotes({ notes, sources, accepted, onAccept }: Props) {
  const gaps = notes.filter((note) => note.level === "gap").map((note) => note.message);
  const changes = notes.filter((note) => note.level === "change").map((note) => note.message);

  if (!notes.length && !sources.length) {
    return null;
  }

  const summary = [
    count(gaps, "item left out", "items left out"),
    count(changes, "thing works differently", "things work differently"),
    count(sources, "download from other people", "downloads from other people"),
  ];

  const consent = [
    gaps.length ? `run without the ${count(gaps, "item", "items")} left out` : "",
    sources.length ? "download and run code of other people on my nodes" : "",
  ];

  return (
    <div className="grid min-w-0 gap-2 text-sm">
      <details>
        <summary className="cursor-pointer text-secondary">{summary.filter(Boolean).join(" · ")}</summary>

        <div className="mt-3 grid max-h-72 gap-3 overflow-auto rounded-lg border border-border p-4">
          <Group title="Not supported, left out" items={gaps} />
          <Group title="Works differently" items={changes} />
          <Group title="Downloaded and run on your nodes, with the permissions of the agent" items={sources} />
        </div>
      </details>

      {consent.some(Boolean) && (
        <label className="flex items-center gap-2 text-status-warn">
          <input type="checkbox" checked={accepted} onChange={(event) => onAccept(event.target.checked)} className="size-4 shrink-0 accent-status-warn" />
          I agree to {consent.filter(Boolean).join(" and to ")}
        </label>
      )}
    </div>
  );
}
