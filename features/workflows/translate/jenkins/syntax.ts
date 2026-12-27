import type { Argument, Call, Statement } from "../groovy";

export const MINUTES: Record<string, number> = { SECONDS: 1 / 60, MINUTES: 1, HOURS: 60, DAYS: 1440 };

export const calls = (block: Statement[] | undefined) => (block ?? []).filter((item): item is Call => item.kind === "call");

export const argument = (args: Argument[], name: string, position = 0) => args.find((item) => item.name === name)?.value ?? (position >= 0 ? args.filter((item) => !item.name)[position]?.value : undefined);

export const join = (base: string, path: string) => (/^(\/|[A-Za-z]:)/.test(path) ? path : base ? `${base}/${path}` : path);
