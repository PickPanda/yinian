import fs from "node:fs";
import path from "node:path";
import { FeatureSchema, type Feature } from "@workflow/protocol";
import { readJsonSafe, readYaml } from "../system";
import type { LoadedWorkspace } from "./types";

export async function getWorkspaceFeature(
  workspace: LoadedWorkspace,
  featureId: string
): Promise<Feature | null> {
  const yamlFile = path.join(workspace.workflowRoot, "features", featureId, "feature.yaml");

  if (fs.existsSync(yamlFile)) return FeatureSchema.parse(await readYaml(yamlFile));
  return null;
}

export async function listWorkspaceFeatures(workspace: LoadedWorkspace): Promise<Feature[]> {
  const featuresDir = path.join(workspace.workflowRoot, "features");
  
  if (!fs.existsSync(featuresDir)) return [];
  
  
  const features: Feature[] = [];
  for (const entry of fs.readdirSync(featuresDir)) {
    const yamlPath = path.join(featuresDir, entry, "feature.yaml");
    
    if (fs.existsSync(yamlPath)) {
      const data = await readYaml(yamlPath);
      console.log(`Registered featuresPath`, data);
      features.push(FeatureSchema.parse(data));
      continue;
    }
    
  }
  return features;
}

export async function readFeatureTimeline(workspace: LoadedWorkspace, featureId: string) {
  const file = path.join(workspace.workflowRoot, "features", featureId, "timeline.json");
  return await readJsonSafe(file, []);
}
