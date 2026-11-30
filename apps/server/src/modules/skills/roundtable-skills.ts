import { ensureSystemSkills } from "./system-skills";

export async function ensureRoundtableSkills(root: string) {
  const skills = await ensureSystemSkills(root);
  return skills
    .filter((skill) => skill.kind === "persona" && skill.enabled)
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
}
