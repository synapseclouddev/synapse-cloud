export const WORKFLOW_KEYS = ["name", "on", "env", "defaults", "jobs"];
export const IGNORED_WORKFLOW_KEYS = ["permissions", "concurrency", "run-name"];
export const JOB_KEYS = [
  "name", "needs", "if", "runs-on", "strategy", "env", "defaults", "steps", "timeout-minutes",
  "continue-on-error", "container", "services", "outputs", "uses", "with", "secrets",
];
export const IGNORED_JOB_KEYS = ["permissions", "concurrency", "environment"];
export const STEP_KEYS = ["id", "name", "if", "uses", "with", "run", "shell", "working-directory", "env", "continue-on-error"];
