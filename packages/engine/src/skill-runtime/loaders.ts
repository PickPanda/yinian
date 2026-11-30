import type { SkillRuntime } from "@workflow/protocol";
import { loadSkill } from "@workflow/workspace";

export async function loadSkillForExecution(root: string, skillId: string) {
  return await loadSkill(root, skillId);
}

export function buildInstalledSkillRuntime(input: {
  skillId: string;
  entry?: string;
  files?: Record<string, string>;
}): SkillRuntime {
  return {
    type: "installed",
    skill_id: input.skillId,
    entry: input.entry ?? "SKILL.md",
    files:
      input.files && Object.keys(input.files).length ? input.files : undefined,
  };
}
