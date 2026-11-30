import { basename, join } from "node:path";
import {
  BlueprintSpecSchema,
  ProjectRecipeSchema,
  type BlueprintSpec,
  type ProjectRecipe,
} from "@workflow/protocol";
import {
  ensureDir,
  exists,
  listDir,
  resolveLegacyGlobalProjectYinianRoot,
  readJsonSafe,
} from "@workflow/workspace";
import { resolveProjectWorkspaceRoot } from "../../lib/workspace/directories";
import {
  resolveWorkspaceArtifactAbsolutePath,
} from "../../lib/workspace/artifacts";

export async function ensureProjectTarget(projectRoot: string) {
  if (!(await exists(projectRoot))) {
    await ensureDir(projectRoot);
    return;
  }

  const runtimeDirName = basename(resolveProjectWorkspaceRoot(projectRoot));
  const entries = await listDir(projectRoot);
  const userEntries = entries.filter((entry) => entry !== runtimeDirName);

  if (userEntries.length > 0) {
    throw new Error(`目标目录已存在内容，请更换目录：${projectRoot}`);
  }
}

export async function loadBlueprintArtifactById(
  root: string,
  blueprintId?: string
): Promise<BlueprintSpec | null> {
  if (!blueprintId) {
    return null;
  }

  const blueprintPath =
    (await resolveArtifactPath("blueprints", blueprintId, "blueprint.json", root)) ??
    resolveWorkspaceArtifactAbsolutePath(root, "blueprints", blueprintId, "blueprint.json");
  const raw = await readJsonSafe<Record<string, unknown> | null>(blueprintPath, null);
  return raw ? BlueprintSpecSchema.parse(raw) : null;
}

export async function loadProjectRecipeArtifactById(
  root: string,
  recipeId?: string
): Promise<ProjectRecipe | null> {
  if (!recipeId) {
    return null;
  }

  const recipePath =
    (await resolveArtifactPath(
      "project-recipes",
      recipeId,
      "project-recipe.json",
      root
    )) ??
    resolveWorkspaceArtifactAbsolutePath(
      root,
      "project-recipes",
      recipeId,
      "project-recipe.json"
    );
  const raw = await readJsonSafe<Record<string, unknown> | null>(recipePath, null);
  return raw ? ProjectRecipeSchema.parse(raw) : null;
}

async function resolveArtifactPath(
  artifactDir: "blueprints" | "project-recipes",
  artifactId: string,
  filename: string,
  preferredRoot: string
) {
  const preferredPath = join(
    resolveWorkspaceArtifactAbsolutePath(
      preferredRoot,
      artifactDir,
      artifactId,
      filename
    )
  );

  if (await exists(preferredPath)) {
    return preferredPath;
  }

  const legacyGlobalPath = join(
    resolveLegacyGlobalProjectYinianRoot(preferredRoot),
    "artifacts",
    artifactDir,
    artifactId,
    filename
  );
  if (await exists(legacyGlobalPath)) {
    return legacyGlobalPath;
  }

  return null;
}
