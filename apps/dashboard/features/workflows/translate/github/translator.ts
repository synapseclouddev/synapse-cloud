import { DEFAULTS, Names, Notes, type Entry, type Options } from "../plan";
import type { Doc, Source } from "./types";

export const MAX_DEPTH = 8;

export class Translator {
  readonly notes = new Notes();
  readonly names = new Names();
  readonly stages: Entry[] = [];
  readonly sources = new Set<string>();
  checkout = false;
  readonly options: Options;
  readonly root: Source;
  readonly workflow: string;

  constructor(options: Options, workflow: string) {
    this.options = options;
    this.workflow = workflow;
    this.root = { repository: options.repository.trim(), ref: options.ref.trim() };
  }
}

export function missing(translator: Translator, name: string, reason: string) {
  translator.notes.change(`"${name}" is empty: ${reason}`);

  return "";
}

export function checkKeys(translator: Translator, value: Doc, allowed: string[], ignored: string[], where: string) {
  for (const name of Object.keys(value)) {
    if (name === "environment" && ignored.includes(name)) {
      translator.notes.change(`${where}: the rules and secrets of its environment are not applied`);
    } else if (ignored.includes(name)) {
      translator.notes.change(`"${name}" has no effect here`);
    } else if (!allowed.includes(name)) {
      translator.notes.change(`${where}: the key "${name}" is not supported and has no effect`);
    }
  }
}

export function idle(translator: Translator, name: string, label: string, summary: string, needs: string[], groups: string[]) {
  translator.stages.push([name, { ...DEFAULTS, command: "true", needs, runsOn: [], image: "", timeoutSecs: 60, when: "never", label, summary, groups }]);
}
