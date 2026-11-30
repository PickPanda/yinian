import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { SkillSpec } from "@workflow/protocol";
import {
  ensureDir,
  hasInstalledSkillEntry,
  listSkills,
  SHARED_SKILLS_DIR,
  resolveInstalledSkillDir,
  saveSkill,
} from "@workflow/workspace";

const execFileAsync = promisify(execFile);

export type ManagedSkillDefinition = {
  skill: SkillSpec;
  merge?: (input: {
    current: SkillSpec;
    incoming: SkillSpec;
    now: string;
  }) => SkillSpec;
};

export async function ensureInstalledSkillRepo(input: {
  skillId: string;
  repoUrl: string;
  entry?: string;
}) {
  const entry = input.entry ?? "SKILL.md";

  if (await hasInstalledSkillEntry({ skillId: input.skillId, entry })) {
    return resolveInstalledSkillDir(input.skillId);
  }

  await ensureDir(SHARED_SKILLS_DIR);
  await execFileAsync("git", [
    "clone",
    "--depth",
    "1",
    input.repoUrl,
    resolveInstalledSkillDir(input.skillId),
  ]);

  return resolveInstalledSkillDir(input.skillId);
}

export async function syncManagedSkills(
  root: string,
  definitions: ManagedSkillDefinition[]
) {
  const existing = await listSkills(root);
  const existingById = new Map(existing.map((skill) => [skill.id, skill]));
  const synced: SkillSpec[] = [];

  for (const definition of definitions) {
    const now = new Date().toISOString();
    const current = existingById.get(definition.skill.id);
    const incoming = {
      ...definition.skill,
      created_at: current?.created_at ?? definition.skill.created_at ?? now,
      updated_at: now,
    } satisfies SkillSpec;

    const next = current
      ? definition.merge
        ? definition.merge({ current, incoming, now })
        : {
            ...current,
            ...incoming,
            created_at: current.created_at ?? incoming.created_at ?? now,
            updated_at: now,
          }
      : incoming;

    const saved = await saveSkill(root, next);
    existingById.set(saved.id, saved);
    synced.push(saved);
  }

  return synced;
}
