import path from "node:path";
import { SkillSchema, type Skill } from "@workflow/protocol";
import {
  listDir,
  readYaml,
  writeYaml,
} from "@workflow/workspace";
import type { LoadedFeatureRuntime } from "../runtime";

function skillPath(runtime: LoadedFeatureRuntime, skillId: string) {
  return path.join(runtime.workflowRoot, "skills", skillId, "skill.yaml");
}

export async function loadSkill(
  runtime: LoadedFeatureRuntime,
  skillId: string
) {
  const raw = await readYaml<Skill>(skillPath(runtime, skillId));
  return SkillSchema.parse(raw);
}

export async function saveSkill(
  runtime: LoadedFeatureRuntime,
  skill: Skill
) {
  const parsed = SkillSchema.parse(skill);
  await writeYaml(skillPath(runtime, parsed.id), parsed);
  return parsed;
}

export async function listSkillResources(runtime: LoadedFeatureRuntime) {
  const skillsRoot = path.join(runtime.workflowRoot, "skills");
  const ids = await listDir(skillsRoot);

  const skills: Skill[] = [];

  for (const id of ids) {
    try {
      skills.push(await loadSkill(runtime, id));
    } catch {}
  }

  return skills;
}