import type { Stage } from "@/lib/jobs";

export type Entry = [string, Stage];

export interface Problem {
  message: string;
  line?: number;
  column?: number;
}

export interface Note {
  level: "gap" | "change";
  message: string;
}

export interface Parameter {
  name: string;
  description: string;
  type: "string" | "boolean" | "choice";
  options: string[];
  value: string;
  required: boolean;
}

export type Read = (repository: string, ref: string, path: string) => Promise<string | null>;

export interface Options {
  repository: string;
  ref: string;
  inputs: Record<string, string>;
  read: Read;
}

export interface Plan {
  stages: Entry[];
  notes: Note[];
  parameters: Parameter[];
  sources: string[];
  checkout: boolean;
}

export class Notes {
  private readonly found = new Map<string, Note>();

  gap = (message: string) => void this.found.set(message, { level: "gap", message });

  change = (message: string) => void this.found.set(message, { level: "change", message });

  list = () => [...this.found.values()].sort((a, b) => Number(b.level === "gap") - Number(a.level === "gap"));
}

export class Names {
  private readonly used = new Set<string>();

  next(text: string) {
    const base =
      text
        .replace(/[^\w-]+/g, "-")
        .replace(/^-+/, "")
        .slice(0, 60)
        .replace(/-+$/, "") || "job";

    let name = base;

    for (let count = 2; this.used.has(name); count++) {
      name = `${base}-${count}`;
    }

    this.used.add(name);

    return name;
  }
}

const LINUX = /(^|[\s;&|(])(sudo|apt|apt-get|dpkg|snap|systemctl|dnf|yum)\s/m;
const DOCKER = /(^|[\s;&|(])(docker|docker-compose)\s/m;

export function toolLabels(scripts: string[], where: string, notes: Notes) {
  const labels: string[] = [];

  if (scripts.some((script) => LINUX.test(script))) {
    notes.change(`${where} runs only on Linux nodes: it uses sudo or a package manager of Linux`);
    labels.push("linux");
  }

  if (scripts.some((script) => DOCKER.test(script))) {
    labels.push("docker");
  }

  return labels;
}

export const DEFAULTS = { shards: 1, memoryMb: 0 };
