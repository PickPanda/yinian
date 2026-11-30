import type { Run } from "@workflow/protocol";
import type { LoadedFeatureRuntime } from "../runtime";
import {
  appendRun,
  listRunResources,
  saveRuns,
} from "../resources";
import { makeId, now } from "@workflow/workspace";

export async function createRunRecord(
  runtime: LoadedFeatureRuntime,
  input: {
    featureId: string;
    stage: string;
    status: Run["status"];
    trigger: string;
    instructionId?: string;
  }
) {
  const run: Run = {
    id: makeId("run"),
    feature_id: input.featureId,
    stage_id: input.stage,
    status: input.status,
    trigger: input.trigger as "user" | "system" | "agent",
    flow_id: input.instructionId || "",
    started_at: now(),
  };

  await appendRun(runtime, run);

  return run;
}

export async function overwriteRuns(
  runtime: LoadedFeatureRuntime,
  runs: Run[]
) {
  return saveRuns(runtime, runs);
}

export async function readRuns(runtime: LoadedFeatureRuntime) {
  return listRunResources(runtime);
}