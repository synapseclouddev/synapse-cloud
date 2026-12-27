import { useEffect, useRef, useState } from "react";

import { api, Failed } from "@/lib/api";

export interface Poll<T> {
  data: T | null;
  error: string;
  status: number;
  loading: boolean;
}

export function poll(load: (signal: AbortSignal) => Promise<boolean>, interval: number) {
  const abort = new AbortController();
  let timer: ReturnType<typeof setTimeout>;

  const run = async () => {
    const again = document.hidden || (await load(abort.signal));

    if (again && !abort.signal.aborted) {
      timer = setTimeout(run, interval);
    }
  };

  run();

  return () => {
    abort.abort();
    clearTimeout(timer);
  };
}

export function usePoll<T>(path: string | null, interval: number, live: (data: T) => boolean = () => true): Poll<T> {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string; status: number }>({ path: null, data: null, error: "", status: 0 });
  const wanted = useRef(live);

  useEffect(() => {
    wanted.current = live;
  });

  useEffect(() => {
    if (!path) {
      return;
    }

    return poll(async (signal) => {
      try {
        const data = await api.read<T>(path, signal);

        setState({ path, data, error: "", status: 200 });

        return wanted.current(data);
      } catch (failure) {
        if (signal.aborted) {
          return false;
        }

        const status = failure instanceof Failed ? failure.status : 0;

        setState((last) => ({ path, data: last.path === path && status !== 404 ? last.data : null, error: (failure as Error).message, status }));

        return status !== 404;
      }
    }, interval);
  }, [path, interval]);

  const current = state.path === path;

  return { data: current ? state.data : null, error: current ? state.error : "", status: current ? state.status : 0, loading: !!path && !current };
}
