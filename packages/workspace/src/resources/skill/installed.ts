import path from "node:path";
import type { SkillRuntime } from "@workflow/protocol";
import {
  copyDir,
  ensureDir,
  exists,
  readTextSafe,
  remove,
  writeText,
} from "../../system";
import { SHARED_SKILLS_DIR } from "../../runtime/paths";

export type InstalledSkillRuntime = Extract<SkillRuntime, { type: "installed" }>;

export function resolveInstalledSkillDir(skillId: string) {
  return path.join(SHARED_SKILLS_DIR, skillId);
}

export function resolveInstalledSkillPath(skillId: string, relativePath: string) {
  return path.join(resolveInstalledSkillDir(skillId), relativePath);
}

export async function hasInstalledSkillEntry(input: {
  skillId: string;
  entry?: string;
}) {
  return await exists(
    resolveInstalledSkillPath(input.skillId, input.entry ?? "SKILL.md")
  );
}

export async function ensureInstalledSkillFiles(input: {
  skillId: string;
  files: Record<string, string>;
}) {
  const installDir = resolveInstalledSkillDir(input.skillId);
  await ensureDir(installDir);

  for (const [relativePath, content] of Object.entries(input.files)) {
    const filePath = path.join(installDir, relativePath);
    await ensureDir(path.dirname(filePath));
    await writeText(filePath, content);
  }

  return installDir;
}

export async function importInstalledSkillDirectory(input: {
  skillId: string;
  sourceDir: string;
}) {
  const targetDir = resolveInstalledSkillDir(input.skillId);

  if (await exists(targetDir)) {
    throw new Error(`Installed skill "${input.skillId}" already exists`);
  }

  let copied = false;

  try {
    await copyDir(input.sourceDir, targetDir);
    copied = true;
    return targetDir;
  } catch (error) {
    if (copied) {
      await remove(targetDir);
    }
    throw error;
  }
}

export async function loadInstalledSkillFiles(runtime: InstalledSkillRuntime) {
  const installDir = resolveInstalledSkillDir(runtime.skill_id);
  const fileMap = {
    entry: resolveInstalledSkillPath(runtime.skill_id, runtime.entry),
    ...Object.fromEntries(
      Object.entries(runtime.files ?? {}).map(([label, relativePath]) => [
        label,
        resolveInstalledSkillPath(runtime.skill_id, relativePath),
      ])
    ),
  };
  const entries = await Promise.all(
    Object.entries(fileMap).map(async ([label, filePath]) => {
      return [label, await readTextSafe(filePath)] as const;
    })
  );

  return {
    installDir,
    files: Object.fromEntries(entries) as { entry: string } & Record<string, string>,
  };
}
