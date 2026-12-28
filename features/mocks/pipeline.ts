import { drafted } from "@/features/workflows/card";
import type { NewStage, TranslationNote } from "@/lib/api";

import { progress } from "./data";

const stage = (name: string, label: string, summary: string, extra: Partial<NewStage> = {}): NewStage => ({
  name,
  label,
  summary,
  needs: [],
  when: "success",
  optional: false,
  groups: [],
  reports: false,
  shards: 1,
  command: "",
  runs_on: [],
  env: {},
  memory_mb: 0,
  timeout_secs: 21600,
  ...extra,
});

const STAGES = [
  stage("lint", "lint", "2 steps"),
  stage("test-22", "test (22)", "3 steps"),
  stage("test-24", "test (24)", "3 steps"),
  stage("build", "build", "2 steps", { needs: ["lint", "test-22", "test-24"], image: "node:24", runs_on: ["docker"] }),
];

const NOTES: TranslationNote[] = [
  { level: "change", message: "\"ubuntu-latest\" is any node that runs commands. The tools preinstalled on GitHub are not there: a step uses what the node has" },
  { level: "change", message: "When one job of a matrix fails, the others keep running" },
];

const SOURCES = ["Node.js, from nodejs.org", "the container image node:24"];

export const samplePipeline = () => ({ stages: progress(drafted(STAGES)), notes: NOTES, sources: SOURCES });

export type SamplePipeline = ReturnType<typeof samplePipeline>;
