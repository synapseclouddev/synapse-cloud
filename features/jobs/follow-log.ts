import type { LogChunk } from "@/lib/api";

export const PAUSE = 1500;
const WAIT_SECS = 20;

interface Options {
  path: string;
  read: (path: string, signal: AbortSignal) => Promise<LogChunk>;
  hidden: () => boolean;
  accept: (tail: LogChunk) => void;
  fail: (reason: Error) => void;
}

export function followLog({ path, read, hidden, accept, fail }: Options) {
  let abort = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  let live = false;
  let loading = false;
  let stale = false;
  let end: number | null = null;

  const load = async () => {
    const { signal } = abort;
    const known = end;
    const held = live && known !== null;
    const started = Date.now();
    let pause = true;

    if (!hidden()) {
      loading = !held;

      try {
        const tail = await read(held ? `${path}?after=${known}&wait=${WAIT_SECS}` : path, signal);

        if (signal.aborted) {
          return;
        }

        end = tail.end;
        pause = tail.end === known && Date.now() - started < PAUSE;
        accept(tail);
      } catch (reason) {
        if (signal.aborted) {
          return;
        }

        fail(reason as Error);
      }

      loading = false;

      if (!live && !stale) {
        return;
      }

      stale = false;
    }

    timer = setTimeout(load, pause ? PAUSE : 0);
  };

  const stop = () => {
    abort.abort();
    clearTimeout(timer);
  };

  load();

  return {
    stop,
    follow(on: boolean) {
      if (on === live) {
        return;
      }

      live = on;

      if (loading) {
        stale = !on;

        return;
      }

      stop();
      abort = new AbortController();
      load();
    },
  };
}
