import type { Call, Statement } from "../groovy";
import type { Entry } from "../plan";
import type { Value } from "../shell";

export type When = NonNullable<Entry[1]["when"]>;

export interface Agent {
  labels: string[];
  image: string;
}

export interface Job {
  name: string;
  label: string;
  agent: Agent;
  needs: string[];
  when: When;
  env: Map<string, Value>;
  body: string[];
  scripts: string[];
  windows: boolean;
  stages: number;
}

export interface Workspace {
  agent: Agent | null;
  job: Job | null;
  used: boolean;
}

export interface Context {
  env: Map<string, Value>;
  local: Map<string, Value>;
  names: Map<string, Value>;
  directory: string;
  where: string;
}

export interface Stage {
  name: string;
  title: string;
  sections: Map<string, Call>;
}

export type Nest = (statements: Statement[], context: Context) => void;
