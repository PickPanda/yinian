/**
 * 人物状态辅助层：
 * 负责人物激活状态写入、提及识别与 skill id 归一化。
 */
import type { SkillSpec } from "@workflow/protocol";
import { readStringArray } from "../../../shared/value-readers";

export function applyActivePersonaState(
  state: Record<string, unknown>,
  skills: SkillSpec[]
) {
  return {
    ...state,
    active_persona_skill_ids: skills.map((skill) => skill.id),
    active_persona_skill_names: skills.map((skill) => skill.name),
  };
}

export function getActivePersonaSkillIds(state: Record<string, unknown>) {
  return readStringArray(state.active_persona_skill_ids);
}

export function findMentionedSkills(input: string, skills: SkillSpec[]) {
  const normalizedInput = input.trim();
  if (!normalizedInput) {
    return [];
  }

  const sorted = skills
    .filter((skill) => skill.enabled)
    .slice()
    .sort((a, b) => b.name.length - a.name.length);

  const matches: typeof sorted = [];

  for (const skill of sorted) {
    if (
      normalizedInput.includes(`@${skill.name}`) ||
      normalizedInput.includes(`@${skill.id}`)
    ) {
      matches.push(skill);
    }
  }

  return matches;
}

export function coerceSkillIdList(value: unknown) {
  return readStringArray(value);
}
