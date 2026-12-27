import { Names, Notes, type Entry, type Options, type Parameter } from "../plan";
import type { Value } from "../shell";
import { unsupported } from "../unsupported";
import type { Job } from "./types";

export class Translator {
  readonly notes = new Notes();
  readonly names = new Names();
  readonly stages: Entry[] = [];
  readonly sources = new Set<string>();
  readonly jobs: Job[] = [];
  readonly options: Options;
  readonly globals = new Map<string, Value>();
  readonly parameters: Parameter[] = [];
  readonly params = new Map<string, Value>();
  checkout = true;
  code = false;
  minutes = 60 * 24;
  count = 0;

  constructor(options: Options) {
    this.options = options;
  }
}

export function attempt(translator: Translator, where: string, action: () => void, otherwise?: () => void) {
  try {
    action();
  } catch (failure) {
    translator.notes.gap(`${where}: ${unsupported(failure).message}`);
    otherwise?.();
  }
}
