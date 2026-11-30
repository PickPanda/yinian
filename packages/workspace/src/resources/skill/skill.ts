import path from "node:path";
import {
  SkillSpecSchema,
  type SkillSpec,
} from "@workflow/protocol";
import {
  listDir,
  readYaml,
  writeYaml,
} from "../../system";
import { SHARED_SKILLS_DIR } from "../../runtime/paths";

function skillDir(_root: string, skillId: string) {
  return path.join(SHARED_SKILLS_DIR, skillId);
}

function skillPath(root: string, skillId: string) {
  return path.join(skillDir(root, skillId), "skill.yaml");
}

export async function saveSkill(root: string, skill: SkillSpec) {
  const parsed = SkillSpecSchema.parse(skill);
  await writeYaml(skillPath(root, parsed.id), parsed);
  return parsed;
}

export async function loadSkill(root: string, skillId: string) {
  const raw = await readYaml<SkillSpec>(skillPath(root, skillId));
  return SkillSpecSchema.parse(raw);
}

export async function listSkills(root: string) {
  const ids = await listDir(SHARED_SKILLS_DIR);

  const skills: SkillSpec[] = [];

  for (const id of ids) {
    try {
      skills.push(await loadSkill(root, id));
    } catch {
      // ignore invalid skill
    }
  }

  return skills;
}
