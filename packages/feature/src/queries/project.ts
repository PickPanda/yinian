import type { LoadedFeatureRuntime } from "../runtime";

export function getProjectSummary(runtime: LoadedFeatureRuntime) {
  return runtime.project;
}