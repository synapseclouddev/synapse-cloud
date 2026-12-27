import { useEffect, useRef, useState } from "react";

import { api, Failed } from "@/lib/api";

export interface Poll<T> {
  data: T | null;
  error: string;
  status: number;
  loading: boolean;
}

export function usePoll<T>(path: string | null, interval: number, live: (data: T) => boolean = () => true): Poll<T> {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string; status: number }>({ path: null, data: null, error: "", status: 0 });
  const wanted = useRef(live);

  wanted.current = live;

  useEffect(() => {
    if (!path) {
      return;
    }

    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    const load = async () => {
      let again = true;

      if (!document.hidden) {
        try {
          const data = await api.read<T>(path, abort.signal);

          again = wanted.current(data);
          setState({ path, data, error: "", status: 200 });
        } catch (failure) {
          if (abort.signal.aborted) {
            return;
          }

          const status = failure instanceof Failed ? failure.status : 0;

          again = status !== 404;
          setState((last) => ({ path, data: last.path === path && status !== 404 ? last.data : null, error: (failure as Error).message, status }));
        }
      }

      if (again && !abort.signal.aborted) {
        timer = setTimeout(load, interval);
      }
    };

    load();

    return () => {
      abort.abort();
      clearTimeout(timer);
    };
  }, [path, interval]);

  const current = state.path === path;

  return { data: current ? state.data : null, error: current ? state.error : "", status: current ? state.status : 0, loading: !!path && !current };
}
