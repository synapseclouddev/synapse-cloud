import type { Contexts, Functions, Lookup } from "../expression";
import type { Entry } from "../plan";
import type { Json, Value } from "../shell";

export type Doc = { [key: string]: Json };
export type When = NonNullable<Entry[1]["when"]>;

export interface Source {
  repository: string;
  ref: string;
}

export interface Result {
  outcome: Value;
  conclusion: Value;
  outputs: Lookup;
}

export interface Scope {
  id: string;
  label: string;
  inputs: Map<string, Value>;
  steps: Map<string, Result>;
  env: Map<string, Value>;
  action: Value;
  source: Source;
  defaults: { shell?: string; directory?: string };
  depth: number;
}

export interface Build {
  contexts: Contexts;
  env: Map<string, Value>;
  open: boolean;
  image: boolean;
  windows: boolean;
  body: string[];
  posts: string[];
  scripts: string[];
  count: number;
  docker: boolean;
}

export interface Group {
  key: string;
  stages: string[];
  outputs: (name: string) => Value;
}

export interface Flow {
  source: Source;
  inputs: Map<string, Value>;
  prefix: string;
  label: string;
  needs: string[];
  when: When;
  groups: string[];
  depth: number;
}

export interface Step {
  raw: Doc;
  id: string;
  title: string;
  where: string;
  scope: Scope;
  build: Build;
  contexts: Contexts;
  functions: Functions;
  env: Map<string, Value>;
  exported: string[];
  soft: number;
  ran: Result;
  remember: (result: Result) => void;
  wrap: (lines: string[]) => void;
  settle: (lines: string[]) => void;
  nest: (list: Doc[], scope: Scope) => Promise<void>;
}
