import path from "node:path";
import { type ChatFeatureSnapshot, FeatureSchema, type Feature } from "@workflow/protocol";
import {
  ensureDir,
  listDir,
  readYaml,
  remove,
  writeYaml,
} from "@workflow/workspace";

export type RuntimeFeatureRecord = {
  feature: Feature;
  directoryPath: string;
  filePath: string;
};

export async function loadRuntimeFeatureRecords(projectWorkflowRoot: string) {
  const featuresRoot = path.join(projectWorkflowRoot, "features");
  const ids = await listDir(featuresRoot);
  const features: RuntimeFeatureRecord[] = [];

  for (const id of ids) {
    const filePath = path.join(featuresRoot, id, "feature.yaml");

    try {
      features.push({
        feature: FeatureSchema.parse(await readYaml<Feature>(filePath)),
        directoryPath: path.join(featuresRoot, id),
        filePath,
      });
    } catch {
      // ignore invalid feature resource
    }
  }

  return features;
}

export async function saveRuntimeFeature(input: {
  projectWorkflowRoot: string;
  feature: Feature;
}) {
  const filePath = resolveFeatureFilePath(
    input.projectWorkflowRoot,
    input.feature.id
  );
  await ensureDir(path.dirname(filePath));
  await writeYaml(filePath, input.feature);
}

export async function removeRuntimeFeature(input: {
  projectWorkflowRoot: string;
  featureId: string;
}) {
  await remove(resolveFeatureDirectoryPath(input.projectWorkflowRoot, input.featureId));
}

export function buildFeatureSnapshot(input: {
  projectId?: string;
  projectWorkflowRoot: string;
  features: Feature[];
  createdCount: number;
  existingCount: number;
}): ChatFeatureSnapshot {
  const items = [...input.features]
    .sort((left, right) => left.name.localeCompare(right.name))
    .map((feature) => ({
      id: feature.id,
      name: feature.name,
      status: feature.status,
      flow_id: feature.flow_id,
    }));

  return {
    project_id: input.projectId || undefined,
    project_workflow_root: input.projectWorkflowRoot,
    created_count: input.createdCount,
    existing_count: input.existingCount,
    total: items.length,
    items,
  };
}

function resolveFeatureDirectoryPath(projectWorkflowRoot: string, featureId: string) {
  return path.join(projectWorkflowRoot, "features", featureId);
}

function resolveFeatureFilePath(projectWorkflowRoot: string, featureId: string) {
  return path.join(resolveFeatureDirectoryPath(projectWorkflowRoot, featureId), "feature.yaml");
}
