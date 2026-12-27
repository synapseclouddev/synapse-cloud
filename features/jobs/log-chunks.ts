import type { LogChunk } from "@/lib/api";

export const KEPT = 512 << 10;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function merge(chunks: LogChunk[], tail: LogChunk) {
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
