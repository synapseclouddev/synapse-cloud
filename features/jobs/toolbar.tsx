import { Calendar, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

import { RANGES, type Filters, type Key } from "./use-filters";

const DEBOUNCE = 300;

const EXTRAS: { key: Key; label: string }[] = [
  { key: "status", label: "Status" },
  { key: "node", label: "Node" },
  { key: "workflow", label: "Workflow" },
  { key: "min", label: "Min seconds" },
  { key: "max", label: "Max seconds" },
];

const control = "h-control rounded-control border border-border bg-input px-3 text-sm";

interface Props {
  filters: Filters;
  nodes: string[];
  update: (changes: Partial<Filters>, mode?: "push" | "replace") => void;
}

function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const sent = useRef(value);

  useEffect(() => {
    if (value !== sent.current) {
      sent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === sent.current) {
      return;
    }

    const timer = setTimeout(() => {
      sent.current = text;
      onChange(text);
    }, DEBOUNCE);

    return () => clearTimeout(timer);
  }, [text, onChange]);

  return (
    <div className="relative min-w-[180px] flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-secondary" strokeWidth={1.75} aria-hidden="true" />
      <Input className="px-9" value={text} onChange={(event) => setText(event.target.value)} aria-label="Search jobs" placeholder="Search by job ID or name" />
      {text && (
        <button type="button" aria-label="Clear search" onClick={() => setText("")} className="absolute top-1/2 right-2 -translate-y-1/2 p-1 text-secondary hover:text-foreground">
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

export function Toolbar({ filters, nodes, update }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const active = EXTRAS.filter(({ key }) => filters[key]);
  const range = filters.range || "30d";

  useEffect(() => {
    if (!open) {
      return;
    }

    const outside = (event: MouseEvent) => !box.current?.contains(event.target as globalThis.Node) && setOpen(false);

    document.addEventListener("mousedown", outside);

    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  const set = (key: Key, value: string) => update({ [key]: value }, "replace");

  return (
    <div className="space-y-2 py-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={filters.q} onChange={(q) => set("q", q)} />

        <label className="relative flex items-center">
          <Calendar className="pointer-events-none absolute left-3 size-4 text-secondary" strokeWidth={1.75} aria-hidden="true" />
          <select aria-label="Period" className={`${control} pl-9`} value={range} onChange={(event) => update({ range: event.target.value === "30d" ? "" : event.target.value })}>
            {RANGES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        {range === "custom" && (
          <>
            <input type="date" aria-label="From" className={control} value={filters.from} onChange={(event) => set("from", event.target.value)} />
            <input type="date" aria-label="To" className={control} value={filters.to} onChange={(event) => set("to", event.target.value)} />
          </>
        )}

        <div ref={box} className="relative">
          <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
            <SlidersHorizontal /> Filters
            {active.length > 0 && <span className="rounded bg-surface-selected px-1.5 text-xs tabular-nums">{active.length}</span>}
          </Button>

          {open && (
            <div className="select-in absolute right-0 z-30 mt-2 grid w-72 gap-3 rounded-lg border border-border bg-surface p-3">
              <Field label="Status">
                <select className={`${control} w-full`} value={filters.status} onChange={(event) => set("status", event.target.value)}>
                  <option value="">Any</option>
                  <option value="running">Running</option>
                  <option value="queued">Queued</option>
                  <option value="failed">Failed</option>
                  <option value="done">Done</option>
                </select>
              </Field>

              <Field label="Node">
                <select className={`${control} w-full`} value={filters.node} onChange={(event) => set("node", event.target.value)}>
                  <option value="">Any</option>
                  {[...new Set([...nodes, filters.node].filter(Boolean))].map((node) => (
                    <option key={node} value={node}>
                      {node}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Workflow">
                <Input value={filters.workflow} placeholder="wf-1798252103000" onChange={(event) => set("workflow", event.target.value.trim())} />
              </Field>

              <div className="grid grid-cols-2 gap-2">
                <Field label="Min seconds">
                  <Input type="number" min={0} value={filters.min} onChange={(event) => set("min", event.target.value)} />
                </Field>
                <Field label="Max seconds">
                  <Input type="number" min={0} value={filters.max} onChange={(event) => set("max", event.target.value)} />
                </Field>
              </div>
            </div>
          )}
        </div>
      </div>

      {active.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {active.map(({ key, label }) => (
            <button key={key} type="button" onClick={() => set(key, "")} aria-label={`Remove ${label} filter`} className="flex items-center gap-1.5 rounded-md border border-border px-2 py-1 text-secondary hover:text-foreground">
              {label}: {filters[key]}
              <X className="size-3" />
            </button>
          ))}

          <button type="button" onClick={() => update(Object.fromEntries(EXTRAS.map(({ key }) => [key, ""])), "replace")} className="px-1 text-secondary hover:text-foreground">
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
