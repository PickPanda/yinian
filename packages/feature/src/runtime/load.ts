import path from "node:path";
import {
  exists,
  readYaml,
  resolveExistingProjectRuntimeRoot,
} from "@workflow/workspace";

export type LoadedFeatureRuntime = {
  root: string;
  workflowRoot: string;
  project: any;
};

export async function loadFeatureRuntime(
  projectRoot: string
): Promise<LoadedFeatureRuntime> {
  const workflowRoot = resolveExistingProjectRuntimeRoot(projectRoot);
  const projectPath = path.join(workflowRoot, "project.yaml");

  if (!(await exists(projectPath))) {
    throw new Error(`Feature runtime not initialized: ${workflowRoot}`);
  }

  const project = await readYaml(projectPath);

  return {
    root: projectRoot,
    workflowRoot,
    project,
  };
}
