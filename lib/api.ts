import type { ConnectRequest } from "@/lib/connector";
import { DESKTOP } from "@/lib/desktop";

export interface Usage {
  cpu_percent?: number;
  memory_used_mb: number;
  memory_total_mb: number;
  disk_free_mb: number | null;
  disk_total_mb: number | null;
  slots: number;
}

export interface Sample {
  cpu_percent?: number;
  memory_used_mb: number;
}

export interface Hours {
  from: number;
  to: number;
}

export interface NodeLimits {
  cpu_millis?: number;
  memory_mb?: number;
  hours?: Hours;
}

export interface Tool {
  name: string;
  version: string;
}

export interface Install {
  id: string;
  tool: string;
  state: "pending" | "running" | "succeeded" | "failed";
  requested_by: string;
  requested_ms: number;
  finished_ms?: number | null;
  log: string;
}

export interface Node {
  usage?: Usage;
  history?: Sample[];
  agent_id: string;
  name: string;
  os: string;
  arch: string;
  cpus: number;
  memory_mb: number;
  state: string;
  running: number;
  completed: number;
  last_seen_secs: number;
  shell: boolean;
  labels: string[];
  taints?: string[];
  on_battery?: boolean;
  drained?: boolean;
  limits?: NodeLimits;
  tools?: Tool[];
  remote_install?: boolean;
  installable?: string[];
  installs?: Install[];
  key: string;
}

export interface Task {
  task_id: number;
  status: string;
  attempts: number;
  agent: string | null;
  elapsed_ms: number | null;
  outcome: string | null;
  outputs: string[];
  log?: boolean;
}

export interface TaskEvent {
  at_ms: number;
  kind: "queued" | "started" | "failed" | "lost" | "released" | "cancelled" | "finished";
  node: string | null;
  detail: string | null;
}

export interface TaskDetail extends Task {
  events: TaskEvent[];
  nodes: { node: string; lacks: string[] }[];
}

export type JobStatus = "running" | "queued" | "done" | "failed";

export interface JobSummary {
  id: string;
  status: JobStatus;
  total: number;
  completed: number;
  running: number;
  failed: number;
  queued: number;
  created_ms: number;
  started_ms: number | null;
  finished_ms: number | null;
}

export interface JobPage {
  items: JobSummary[];
  next_cursor: string | null;
  total: number;
  newer: number;
  now: number;
}

export type JobDetail = JobSummary & { now: number };

export interface TaskPage {
  items: Task[];
  next_cursor: number | null;
}

export interface LogChunk {
  start: number;
  end: number;
  first: number;
  text: string;
}

export interface NewTask {
  job_id: string;
  module_sha: string;
  args: string[];
  input_names: string[];
  limits: { memory_mb: number; fuel: number; timeout_secs: number };
  command?: string | null;
  runs_on?: string[];
  image?: string | null;
  shell?: string;
  env?: Record<string, string>;
  retries?: number;
  cpu_millis?: number;
  avoid?: string[];
  tolerates?: string[];
}

export interface NewStage {
  name: string;
  label?: string;
  summary?: string;
  needs: string[];
  when: "success" | "failure" | "always" | "never";
  optional: boolean;
  groups: string[];
  reports: boolean;
  shards: number;
  command: string;
  runs_on: string[];
  image?: string;
  shell?: string;
  env: Record<string, string>;
  memory_mb: number;
  timeout_secs: number;
  retries?: number;
  cpu_millis?: number;
  avoid?: string[];
  tolerates?: string[];
}

export interface TranslationNote {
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

export interface Problem {
  message: string;
  line?: number;
  column?: number;
}

export type Format = "synapse" | "github" | "jenkins";

export interface TranslationRequest {
  text: string;
  repository?: string;
  ref?: string;
  inputs?: Record<string, string>;
}

export interface Translation {
  format: Format;
  stages: NewStage[];
  notes: TranslationNote[];
  parameters: Parameter[];
  sources: string[];
  checkout: boolean;
  problem?: Problem | null;
}

export type StageState = "waiting" | "queued" | "running" | "done" | "failed" | "skipped" | "cancelled";

export interface StageInfo {
  name: string;
  label: string | null;
  summary: string;
  needs: string[];
  runs_on: string[];
  image: string | null;
  shards: number;
  state: StageState;
  reason: string | null;
  job_id: string | null;
  shards_done: number;
  shards_failed: number;
}

export type WorkflowStatus = "running" | "done" | "failed" | "cancelled";

export interface WorkflowSummary {
  id: string;
  status: WorkflowStatus;
  created_ms: number;
  finished_ms: number | null;
  stages: number;
  settled: number;
}

export interface WorkflowInfo {
  id: string;
  status: WorkflowStatus;
  created_ms: number;
  finished_ms: number | null;
  now: number;
  stages: StageInfo[];
}

export interface ClusterInfo {
  id: string;
  email: string | null;
  join_token: string;
  nodes: number;
  max_nodes: number;
  storage_bytes: number;
  max_storage_bytes: number;
  max_upload_bytes: number;
  retention_secs: number;
}

export class Unauthorized extends Error {}

export class Failed extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const STORAGE = "synapse-token";

let held = "";

const memory = {
  get: () => held,
  set: (value: string) => {
    held = value;
  },
  clear: () => {
    held = "";
  },
};

const storage = {
  get: () => localStorage.getItem(STORAGE) ?? "",
  set: (value: string) => localStorage.setItem(STORAGE, value),
  clear: () => localStorage.removeItem(STORAGE),
};

export const token = DESKTOP ? memory : storage;

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(path, { ...init, headers: { Authorization: "Bearer " + token.get(), ...init.headers } });

  if (!response.ok) {
    const text = (await response.text()).trim();
    const reason = text && text.length < 200 ? text : `the server answered ${response.status}`;

    throw response.status === 401 ? new Unauthorized(reason) : new Failed(reason, response.status);
  }

  return response;
}

const json = <T,>(path: string, init?: RequestInit) => request(path, init).then((response) => response.json() as Promise<T>);

const output = (task: number, name: string) => request(`/v1/tasks/${task}/outputs/${encodeURIComponent(name)}`);

export const api = {
  cluster: () => json<ClusterInfo>("/v1/cluster"),
  nodes: () => json<Node[]>("/v1/nodes"),
  read: <T,>(path: string, signal: AbortSignal) => json<T>(path, { signal }),
  drain: (key: string, drained: boolean) => request(`/v1/nodes/${encodeURIComponent(key)}/${drained ? "drain" : "resume"}`, { method: "POST" }),
  limit: (key: string, limits: NodeLimits) =>
    request(`/v1/nodes/${encodeURIComponent(key)}/limits`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(limits),
    }),
  install: (key: string, tool: string) =>
    request(`/v1/nodes/${encodeURIComponent(key)}/install`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tool }),
    }),
  revoke: (key: string) => request(`/v1/nodes/${encodeURIComponent(key)}/revoke`, { method: "POST" }),
  putModule: (file: Blob) => json<{ sha: string }>("/v1/modules", { method: "PUT", body: file }),
  createTask: (task: NewTask) =>
    json<{ task_id: number }>("/v1/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    }),
  createWorkflow: (workflow: { stages: NewStage[] }) =>
    json<{ id: string }>("/v1/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(workflow),
    }),
  translate: (pipeline: TranslationRequest, signal: AbortSignal) =>
    json<Translation>("/v1/workflows/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(pipeline),
      signal,
    }),
  cancelWorkflow: (id: string) => request(`/v1/workflows/${encodeURIComponent(id)}/cancel`, { method: "POST" }),
  putInput: (task: number, name: string, file: Blob) =>
    request(`/v1/tasks/${task}/inputs/${encodeURIComponent(name)}`, { method: "PUT", body: file }),
  ready: (task: number) => request(`/v1/tasks/${task}/ready`, { method: "POST" }),
  download: async (task: number, name: string) => {
    const url = URL.createObjectURL(await (await output(task, name)).blob());
    const link = document.createElement("a");

    link.href = url;
    link.download = name;
    link.click();

    URL.revokeObjectURL(url);
  },
};

const post = (path: string, body: object, headers: Record<string, string> = {}) =>
  request(path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

export interface Owner {
  email: string;
  password: string;
}

export const account = {
  create: (admin: string, owner: Owner) => post("/v1/cluster", owner, { Authorization: "Bearer " + admin }),
  signIn: async (owner: Owner) => {
    const session = (await (await post("/v1/sessions", owner)).json()) as { token: string };

    return session.token;
  },
  signOut: (session: string) => post("/v1/sessions/end", {}, { Authorization: "Bearer " + session }),
  /** Offers the application that holds the secret of this digest a session of its own, and returns the code for it. */
  share: async (secret: string) => {
    const offer = (await (await post("/v1/sessions/share", { secret_sha256: secret })).json()) as { code: string };

    return offer.code;
  },
  connectRequest: (id: string) => json<ConnectRequest>(`/connector/${encodeURIComponent(id)}`, { headers: { Authorization: "" } }),
  change: (current: string, password: string) => post("/v1/password", { current, password }),
  forgot: (email: string) => post("/v1/password/forgot", { email }),
  reset: (recovery: string, password: string) => post("/v1/password/reset", { token: recovery, password }),
};

export const online = (node: Node) => node.state === "online" || node.state === "busy";
export const available = (node: Node) => online(node) && !node.drained;
