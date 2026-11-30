import path from "node:path";
import {
  ensureDir,
  exists,
  resolveExistingProjectRuntimeRoot,
  writeYaml,
} from "@workflow/workspace";

export async function initFeatureRuntime(input: {
  projectRoot: string;
  name?: string;
}) {
  const workflowRoot = resolveExistingProjectRuntimeRoot(input.projectRoot);

  const dirs = [
    "",
    "features",
    "runs",
    "instructions",
    "skills",
    "memory",
    "context",
  ];

  for (const dir of dirs) {
    await ensureDir(path.join(workflowRoot, dir));
  }

  const projectPath = path.join(workflowRoot, "project.yaml");

  if (!(await exists(projectPath))) {
    await writeYaml(projectPath, {
      projectName: input.name ?? "Untitled Project",
      workflowVersion: "1",
      root: input.projectRoot,
      workflowRoot,
    });
  }

  return {
    root: input.projectRoot,
    workflowRoot,
  };
}
