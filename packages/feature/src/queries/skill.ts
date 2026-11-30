import type { LoadedFeatureRuntime } from "../runtime";
import { listSkillResources } from "../resources";

export async function listSkills(runtime: LoadedFeatureRuntime) {
  return listSkillResources(runtime);
}