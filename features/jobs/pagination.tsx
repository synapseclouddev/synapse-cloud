import { ChevronLeft, ChevronRight, ChevronsLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

import { count } from "./format";
import { SIZES } from "./use-filters";

interface Props {
  page: number;
  size: number;
  shown: number;
  total: number | null;
  next: boolean;
  onFirst: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSize: (size: number) => void;
}

export function Pagination({ page, size, shown, total, next, onFirst, onPrevious, onNext, onSize }: Props) {
  const start = shown ? (page - 1) * size + 1 : 0;
  const end = shown ? start + shown - 1 : 0;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-5 py-2.5 text-[13px]">
      <span className="text-secondary tabular-nums">
        {count(start)}–{count(end)}
        {total !== null && <span> of {count(total)}</span>}
      </span>

      <div className="flex items-center gap-1.5">
        <select aria-label="Jobs per page" value={size} onChange={(event) => onSize(Number(event.target.value))} className="h-8 rounded-control border border-border bg-input px-2 text-[13px]">
          {SIZES.map((value) => (
            <option key={value} value={value}>
              {value} per page
            </option>
          ))}
        </select>

        <Button size="icon-sm" variant="ghost" aria-label="First page" disabled={page === 1} onClick={onFirst}>
          <ChevronsLeft />
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Previous page" disabled={page === 1} onClick={onPrevious}>
          <ChevronLeft />
        </Button>
        <span aria-current="page" className="flex h-8 min-w-8 items-center justify-center rounded-control border border-border bg-surface-selected px-2 tabular-nums">
          {page}
        </span>
        <Button size="icon-sm" variant="ghost" aria-label="Next page" disabled={!next} onClick={onNext}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}
