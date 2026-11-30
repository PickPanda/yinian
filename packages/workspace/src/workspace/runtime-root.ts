import fs from "node:fs";
import path from "node:path";

export const PROJECT_RUNTIME_DIR = ".yinian";
export const LEGACY_PROJECT_RUNTIME_DIR = ".workflow";

export function resolveProjectRuntimeRoot(root: string) {
  return path.join(root, PROJECT_RUNTIME_DIR);
}

export function resolveLegacyProjectRuntimeRoot(root: string) {
  return path.join(root, LEGACY_PROJECT_RUNTIME_DIR);
}

export function resolveExistingProjectRuntimeRoot(root: string) {
  const nextRoot = resolveProjectRuntimeRoot(root);
  if (fs.existsSync(nextRoot)) {
    return nextRoot;
  }

  const legacyRoot = resolveLegacyProjectRuntimeRoot(root);
  if (fs.existsSync(legacyRoot)) {
    return legacyRoot;
  }

  return nextRoot;
}

export function hasProjectRuntime(root: string) {
  return (
    fs.existsSync(resolveProjectRuntimeRoot(root)) ||
    fs.existsSync(resolveLegacyProjectRuntimeRoot(root))
  );
}
