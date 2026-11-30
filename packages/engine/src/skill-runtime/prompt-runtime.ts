import type { SkillSpec } from "@workflow/protocol";
import type { SkillRuntimeContext } from "./types";

export function createPromptSkillContext(input: {
  skill: SkillSpec;
  intro: string;
  instructions?: string;
}): SkillRuntimeContext {
  return {
    label: input.skill.id,
    systemPrompt: [
      input.intro.trim(),
      "",
      "技能设定：",
      `- 名称：${input.skill.name}`,
      `- 头衔：${input.skill.title}`,
      `- 类别：${input.skill.category}`,
      `- 风格：${input.skill.style}`,
      "",
      "技能规则：",
      input.skill.prompt,
      input.instructions?.trim() ? `\n${input.instructions.trim()}` : "",
    ]
      .join("\n")
      .trim(),
  };
}
