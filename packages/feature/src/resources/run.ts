import path from "node:path";
import { RunSchema, type Run } from "@workflow/protocol";
import {
  readJsonSafe,
  writeJson,
} from "@workflow/workspace";
import type { LoadedFeatureRuntime } from "../runtime";

function runsPath(runtime: LoadedFeatureRuntime) {
  return path.join(runtime.workflowRoot, "runs", "runs.json");
}

export async function listRunResources(runtime: LoadedFeatureRuntime) {
  const runs = await readJsonSafe<Run[]>(runsPath(runtime), []);
  return runs.map((item) => RunSchema.parse(item));
}

export async function saveRuns(
  runtime: LoadedFeatureRuntime,
  runs: Run[]
) {
  const parsed = runs.map((item) => RunSchema.parse(item));
  await writeJson(runsPath(runtime), parsed);
  return parsed;
}

export async function appendRun(
  runtime: LoadedFeatureRuntime,
  run: Run
) {
  const runs = await listRunResources(runtime);
  const parsed = RunSchema.parse(run);

  await saveRuns(runtime, [parsed, ...runs]);

  return parsed;
}