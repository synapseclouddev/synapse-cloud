import { drafted } from "@/features/workflows/card";
import { inspect } from "@/features/workflows/validate";

import { PIPELINE, progress } from "./data";

export async function samplePipeline() {
  const { plan, problem } = await inspect(PIPELINE, { repository: "you/web", ref: "main", inputs: {}, read: async () => null });

  if (problem) {
    throw new Error(`the sample pipeline is not valid: ${problem.message}`);
  }

  return { stages: progress(drafted(plan.stages)), notes: plan.notes, sources: plan.sources };
}

export type SamplePipeline = Awaited<ReturnType<typeof samplePipeline>>;
