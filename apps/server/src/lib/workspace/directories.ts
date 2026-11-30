import { join } from "node:path";
import {
  YINIAN_HOME_DIR,
  resolveProjectYinianRoot,
} from "@workflow/workspace";
import { readWorkspacePreferences } from "./preferences";

export function resolveSystemYinianRoot() {
  return YINIAN_HOME_DIR;
}

export function resolveProjectWorkspaceRoot(projectRoot: string) {
  return resolveProjectYinianRoot(projectRoot);
}

export async function readDefaultProjectCreationRoot() {
  const workspacePreferences = await readWorkspacePreferences().catch(() => ({
    defaultProjectRoot: null,
  }));

  const root = workspacePreferences.defaultProjectRoot?.trim();
  return root || null;
}

export async function resolveProjectCreationRoot(input: {
  projectId: string;
  projectRoot?: string;
}) {
  const explicitProjectRoot = input.projectRoot?.trim();
  if (explicitProjectRoot) {
    return explicitProjectRoot;
  }

  const defaultProjectRoot = await readDefaultProjectCreationRoot();
  if (!defaultProjectRoot) {
    throw new Error("默认项目目录未配置，请先在工作区设置中声明默认项目目录");
  }

  return join(defaultProjectRoot, "projects", input.projectId);
}
