import type { LoadedFeatureRuntime } from "../runtime";
import { loadFeatureTimeline } from "../resources";

export async function buildFeatureTimeline(
  runtime: LoadedFeatureRuntime,
  featureId: string
) {
  return loadFeatureTimeline(runtime, featureId);
}