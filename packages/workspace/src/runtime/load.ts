import path from "node:path";
import { exists, readYaml } from "../system";
import {
  ensureProjectStorage,
  resolveLegacyGlobalProjectYinianRoot,
  resolveLegacyYinianRoot,
  resolveProjectYinianRoot,
} from "./paths";

export type WorkspaceConfig = {
  version: number;
  name: string;
  root: string;
  created_at?: string;
  updated_at?: string;
  [key: string]: unknown;
};

export type LoadedWorkspaceRuntime = {
  root: string;
  yinianRoot: string;
  workspace: WorkspaceConfig;
};

export async function loadRuntime(
  root: string
): Promise<LoadedWorkspaceRuntime> {
  const { yinianRoot } = await ensureProjectStorage(root);
  const workspacePath = path.join(yinianRoot, "workspace.yaml");

  if (!(await exists(workspacePath))) {
    throw new Error(`YINIAN runtime not initialized: ${yinianRoot}`);
  }

  const workspace = await readYaml<WorkspaceConfig>(workspacePath);

  return {
    root,
    yinianRoot,
    workspace,
  };
}

export async function isRuntimeInitialized(root: string) {
  const projectWorkspacePath = path.join(
    resolveProjectYinianRoot(root),
    "workspace.yaml"
  );
  if (await exists(projectWorkspacePath)) {
    return true;
  }

  if (await exists(path.join(resolveLegacyYinianRoot(root), "workspace.yaml"))) {
    return true;
  }

  return exists(
    path.join(resolveLegacyGlobalProjectYinianRoot(root), "workspace.yaml")
  );
}
