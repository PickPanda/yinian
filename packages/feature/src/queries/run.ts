import type { LoadedFeatureRuntime } from "../runtime";
import { listRunResources } from "../resources";

export async function listRuns(runtime: LoadedFeatureRuntime) {
  const runs = await listRunResources(runtime);
  return runs.sort((a, b) => b.started_at.localeCompare(a.started_at));
}