import path from "node:path";
import {
  FeatureSchema,
  ProjectSchema,
  RunSchema,
  type Feature,
  type ProjectInfo,
  type Run,
} from "@workflow/protocol";
import {
  exists,
  listDir,
  readJsonSafe,
  readYaml,
} from "@workflow/workspace";
import { resolveProjectRuntimeTarget } from "./resolve-project-target";

export type LoadedProjectRuntimeResources = {
  projectId?: string;
  projectRoot: string;
  projectWorkflowRoot: string;
  project?: ProjectInfo;
  features: Feature[];
  runs: Run[];
};

export async function loadProjectRuntimeResources(input: {
  state: Record<string, unknown>;
  payload?: Record<string, unknown>;
}): Promise<LoadedProjectRuntimeResources | undefined> {
  const target = await resolveProjectRuntimeTarget(input);
  if (!target.projectWorkflowRoot || !(await exists(target.projectWorkflowRoot))) {
    return undefined;
  }

  const project = await loadProjectRecord({
    projectWorkflowRoot: target.projectWorkflowRoot,
    fallback: target.registryProject ?? undefined,
  });

  return {
    projectId: target.projectId || project?.id,
    projectRoot: target.projectRoot || project?.root || "",
    projectWorkflowRoot: target.projectWorkflowRoot,
    project,
    features: await loadRuntimeFeatures(target.projectWorkflowRoot),
    runs: await loadRuntimeRuns(target.projectWorkflowRoot),
  };
}

async function loadProjectRecord(input: {
  projectWorkflowRoot: string;
  fallback?: ProjectInfo;
}) {
  const value = await readJsonSafe(
    path.join(input.projectWorkflowRoot, "project.json"),
    input.fallback ?? null
  );
  const parsed = ProjectSchema.safeParse(value);

  if (parsed.success) {
    return parsed.data;
  }

  return input.fallback;
}

async function loadRuntimeFeatures(projectWorkflowRoot: string) {
  const featuresRoot = path.join(projectWorkflowRoot, "features");
  if (!(await exists(featuresRoot))) {
    return [];
  }

  const ids = await listDir(featuresRoot);
  const features: Feature[] = [];

  for (const id of ids) {
    const parsed = FeatureSchema.safeParse(
      await readYaml(path.join(featuresRoot, id, "feature.yaml")).catch(() => null)
    );
    if (parsed.success) {
      features.push(parsed.data);
    }
  }

  return features;
}

async function loadRuntimeRuns(projectWorkflowRoot: string) {
  const value = await readJsonSafe(path.join(projectWorkflowRoot, "runs", "runs.json"), []);
  const parsed = RunSchema.array().safeParse(value);
  return parsed.success ? parsed.data : [];
}
