import { useCallback, useEffect, useState } from "react";

import { api, type LogChunk } from "@/lib/api";

const INTERVAL = 1500;
const KEPT = 512 << 10;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function merge(chunks: LogChunk[], tail: LogChunk) {
  const last = chunks.at(-1);

  if (!last || tail.start > last.end || tail.end < last.end) {
    return [tail];
  }

  if (tail.end === last.end) {
    return chunks;
  }

  const kept = chunks
    .filter((chunk) => chunk.start < tail.start)
    .map((chunk) =>
      chunk.end <= tail.start ? chunk : { ...chunk, end: tail.start, text: decoder.decode(encoder.encode(chunk.text).subarray(0, tail.start - chunk.start)) },
    );
  const next = [...kept, tail];

  while (next.length > 1 && tail.end - next[0].start > KEPT) {
    next.shift();
  }

  return next;
}

export function useTaskLog(job: string, task: number | null, running: boolean, follow: boolean) {
  const [state, setState] = useState<{ key: string; chunks: LogChunk[]; failure: string }>({ key: "", chunks: [], failure: "" });
  const path = task === null ? "" : `/v1/history/${encodeURIComponent(job)}/tasks/${task}/log`;

  useEffect(() => {
    if (!path) {
      return;
    }

    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    const load = async () => {
      if (!document.hidden) {
        try {
          const tail = await api.read<LogChunk>(path, abort.signal);

          setState((last) => ({ key: path, chunks: merge(last.key === path ? last.chunks : [], tail), failure: "" }));
        } catch (failure) {
          if (abort.signal.aborted) {
            return;
          }

          setState((last) => ({ key: path, chunks: last.key === path ? last.chunks : [], failure: (failure as Error).message }));
        }
      }

      if ((running && follow) || document.hidden) {
        timer = setTimeout(load, INTERVAL);
      }
    };

    load();

    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [path, running, follow]);

  const current = state.key === path;
  const chunks = current ? state.chunks : [];
  const oldest = chunks[0];
  const newest = chunks.at(-1);
  const earlier = !!oldest && oldest.start > oldest.first && newest!.end - oldest.start < KEPT;

  const loadEarlier = useCallback(async () => {
    if (!oldest) {
      return;
    }

    const chunk = await api.read<LogChunk>(`${path}?before=${oldest.start}`, new AbortController().signal);

    setState((last) => (last.key === path && last.chunks[0]?.start === chunk.end ? { ...last, chunks: [chunk, ...last.chunks] } : last));
  }, [path, oldest]);

  return {
    text: chunks.map((chunk) => chunk.text).join(""),
    loading: !!path && !current,
    failure: current ? state.failure : "",
    earlier,
    loadEarlier,
  };
}
