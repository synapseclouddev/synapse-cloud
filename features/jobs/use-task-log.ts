import { useCallback, useEffect, useRef, useState } from "react";

import { api, type LogChunk } from "@/lib/api";

import { followLog } from "./follow-log";
import { KEPT, merge } from "./log-chunks";

export function useTaskLog(job: string, task: number | null, running: boolean, follow: boolean) {
  const [state, setState] = useState<{ key: string; chunks: LogChunk[]; failure: string }>({ key: "", chunks: [], failure: "" });
  const path = task === null ? "" : `/v1/history/${encodeURIComponent(job)}/tasks/${task}/log`;

  const follower = useRef<ReturnType<typeof followLog>>(null);

  useEffect(() => {
    if (!path) {
      return;
    }

    const opened = followLog({
      path,
      read: (target, signal) => api.read<LogChunk>(target, signal),
      hidden: () => document.hidden,
      accept: (tail) => setState((last) => ({ key: path, chunks: merge(last.key === path ? last.chunks : [], tail), failure: "" })),
      fail: (reason) => setState((last) => ({ key: path, chunks: last.key === path ? last.chunks : [], failure: reason.message })),
    });

    follower.current = opened;

    return () => opened.stop();
  }, [path]);

  useEffect(() => {
    follower.current?.follow(running && follow);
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
