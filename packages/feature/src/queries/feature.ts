import type { LoadedFeatureRuntime } from "../runtime";
import {
  listFeatureResources,
  loadFeature,
} from "../resources";

export async function listFeatures(runtime: LoadedFeatureRuntime) {
  return listFeatureResources(runtime);
}

export async function getFeatureById(
  runtime: LoadedFeatureRuntime,
  featureId: string
) {
  return loadFeature(runtime, featureId);
}