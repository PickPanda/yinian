import type { SkillSpec } from "@workflow/protocol";
import {
  loadInstalledSkillFiles,
  type InstalledSkillRuntime,
} from "@workflow/workspace";
import {
  createPromptSkillContext,
} from "./prompt-runtime";
import type {
  ResolveSkillTaskContextInput,
  SkillRuntimeBlock,
  SkillRuntimeContext,
} from "./types";

export function createInstalledSkillContext(input: {
  label: string;
  skill?: SkillSpec;
  intro: string;
  installDir?: string;
  blocks: SkillRuntimeBlock[];
  instructions?: string;
}): SkillRuntimeContext {
  const skillDescriptorSection = input.skill
    ? [
        "技能设定：",
        `- 名称：${input.skill.name}`,
        `- 头衔：${input.skill.title}`,
        `- 类别：${input.skill.category}`,
        `- 风格：${input.skill.style}`,
        "",
        "技能规则：",
        input.skill.prompt,
        "",
      ]
    : [];
  const installDirSection = input.installDir
    ? [`安装目录：${input.installDir}`, ""]
    : [];
  const blockSections = input.blocks.flatMap((block) => [
    `以下是 ${block.label}：`,
    `<<<${normalizeBlockLabel(block.label)}`,
    block.content,
    normalizeBlockLabel(block.label),
    "",
  ]);

  return {
    label: input.label,
    systemPrompt: [
      input.intro.trim(),
      "",
      ...skillDescriptorSection,
      ...installDirSection,
      ...blockSections,
      input.instructions?.trim() ?? "",
    ]
      .join("\n")
      .trim(),
  };
}

export async function resolveSkillTaskContext(
  input: ResolveSkillTaskContextInput
): Promise<SkillRuntimeContext> {
  const runtime = input.skill.runtime;

  if (!runtime || runtime.type === "prompt") {
    return createPromptSkillContext(input);
  }

  const installed = await loadInstalledSkillFiles(
    runtime as InstalledSkillRuntime
  );
  const installedFiles = installed.files;

  if (!installedFiles.entry.trim()) {
    throw new Error(
      `Installed skill "${runtime.skill_id}" entry "${runtime.entry}" is missing`
    );
  }

  return createInstalledSkillContext({
    label: input.skill.id,
    skill: input.skill,
    intro: input.intro,
    installDir: installed.installDir,
    blocks: [
      {
        label: `${runtime.skill_id} 主文件`,
        content: installedFiles.entry,
      },
      ...Object.entries(installedFiles)
        .filter(([label]) => label !== "entry")
        .map(([label, content]) => ({
          label,
          content,
        })),
    ],
    instructions: input.instructions,
  });
}

function normalizeBlockLabel(value: string) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/_{2,}/g, "_");
}
