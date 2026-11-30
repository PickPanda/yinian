import path from "node:path";
import { FeatureSchema, type Feature } from "@workflow/protocol";
import {
  listDir,
  readYaml,
  writeYaml,
} from "@workflow/workspace";
import type { LoadedFeatureRuntime } from "../runtime";

function featureDir(runtime: LoadedFeatureRuntime, featureId: string) {
  return path.join(runtime.workflowRoot, "features", featureId);
}

function featurePath(runtime: LoadedFeatureRuntime, featureId: string) {
  return path.join(featureDir(runtime, featureId), "feature.yaml");
}

export async function loadFeature(
  runtime: LoadedFeatureRuntime,
  featureId: string
) {
  const raw = await readYaml<Feature>(featurePath(runtime, featureId));
  return FeatureSchema.parse(raw);
}

export async function saveFeature(
  runtime: LoadedFeatureRuntime,
  feature: Feature
) {
  const parsed = FeatureSchema.parse(feature);
  await writeYaml(featurePath(runtime, parsed.id), parsed);
  return parsed;
}

export async function listFeatureResources(runtime: LoadedFeatureRuntime) {
  const featuresRoot = path.join(runtime.workflowRoot, "features");
  const ids = await listDir(featuresRoot);

  const features: Feature[] = [];

  for (const id of ids) {
    try {
      features.push(await loadFeature(runtime, id));
    } catch {
      // ignore invalid feature
    }
  }

  return features;
}