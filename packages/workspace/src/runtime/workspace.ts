import path from "node:path";
import { readYaml, writeYaml } from "../system";
import type { WorkspaceConfig } from "./load";
import { resolveProjectYinianRoot } from "./paths";

function workspacePath(root: string) {
  return path.join(resolveProjectYinianRoot(root), "workspace.yaml");
}

export async function loadWorkspaceConfig(
  root: string
): Promise<WorkspaceConfig> {
  return readYaml<WorkspaceConfig>(workspacePath(root));
}

export async function saveWorkspaceConfig(
  root: string,
  config: WorkspaceConfig
) {
  const next = {
    ...config,
    updated_at: new Date().toISOString(),
  };

  await writeYaml(workspacePath(root), next);

  return next;
}

export async function updateWorkspaceConfig(
  root: string,
  patch: Partial<WorkspaceConfig>
) {
  const current = await loadWorkspaceConfig(root);

  return saveWorkspaceConfig(root, {
    ...current,
    ...patch,
  });
}
