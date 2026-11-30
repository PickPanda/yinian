import { z } from "zod";
import {
  SkillCategorySchema,
  SkillSpecSchema,
  type SkillSpec,
} from "@workflow/protocol";
import { safeParseJson, type RunLLMParams } from "@workflow/llm";
import {
  buildInstalledSkillRuntime,
  buildSkillTaskAttempt,
  runSkillExecution,
  type SkillRuntimeContext,
} from "@workflow/engine";
import {
  resolveInstalledSkillPath,
  writeText,
} from "@workflow/workspace";
import {
  ensureInstalledSkillRepo,
} from "../skills/skill-manager";

const NUWA_REPO_URL = "https://github.com/alchaincyf/nuwa-skill.git";
const NUWA_SKILL_TEMPLATE_RELATIVE_PATH = "references/skill-template.md";
const NUWA_EXTRACTION_FRAMEWORK_RELATIVE_PATH =
  "references/extraction-framework.md";

const NuwaPersonaDraftSchema = z.object({
  name: z.string().min(1),
  skill_slug: z.string().min(1),
  title: z.string().min(1),
  category: SkillCategorySchema,
  description: z.string().min(1),
  style: z.string().min(1),
  skill_markdown: z.string().min(1),
  runtime_prompt: z.string().min(1),
  avatar: z.string().optional(),
});

type NuwaDraftPayload = z.infer<typeof NuwaPersonaDraftSchema>;

type NuwaExecutionContext = {
  input: NuwaPersonaInput;
  fallback: SkillSpec;
  runtimeSkill: SkillSpec;
};

type NuwaDraftArtifact = {
  skill: SkillSpec;
  skillDirName: string;
  skillMarkdown: string;
  source: "nuwa-skill" | "local_fallback";
};

export type NuwaPersonaInput = {
  name: string;
  focus?: string;
  useCase?: string;
  sourceNotes?: string;
};

export type NuwaPersonaDraftResult = {
  skill: SkillSpec;
  source: "nuwa-skill" | "local_fallback";
};

export async function draftNuwaPersonaSkill(
  input: NuwaPersonaInput
): Promise<NuwaPersonaDraftResult> {
  await ensureNuwaSkillInstalled();
  const executionContext = createNuwaExecutionContext(input);
  const drafted = await runNuwaExecutionContext(executionContext);

  await persistGeneratedSkillMarkdown(drafted);

  return {
    skill: drafted.skill,
    source: drafted.source,
  };
}

export async function ensureNuwaSkillInstalled() {
  await ensureInstalledSkillRepo({
    skillId: "nuwa-skill",
    repoUrl: NUWA_REPO_URL,
  });
}

function createNuwaExecutionContext(input: NuwaPersonaInput): NuwaExecutionContext {
  const fallback = buildFallbackSkill(input);

  return {
    input,
    fallback,
    runtimeSkill: buildNuwaInstalledSkillSpec(),
  };
}

function buildNuwaUserPrompt(input: NuwaPersonaInput, fallback: SkillSpec) {
  return `
请直接调用上面的 nuwa-skill 方法，为以下人物生成一个完整的新人物 Skill。

人物名：${input.name}
聚焦方向：${input.focus?.trim() || "全面画像"}
使用场景：${input.useCase?.trim() || "作为对话中的思维顾问，参与产品、战略、判断和讨论"}
补充素材：${input.sourceNotes?.trim() || "无"}

你需要返回一个 JSON 对象，字段如下：
{
  "name": string,
  "skill_slug": string,
  "title": string,
  "category": "strategy" | "product" | "market" | "tech" | "user" | "growth" | "finance" | "custom",
  "description": string,
  "style": string,
  "skill_markdown": string,
  "runtime_prompt": string,
  "avatar"?: string
}

要求：
1. "skill_markdown" 必须是一个完整可保存的 SKILL.md 文本。
2. "runtime_prompt" 必须是给 Yinian 当前 persona 系统直接使用的精简版运行提示词。
3. "skill_slug" 适合作为 ~/.yinian/skills/<skill_slug>/SKILL.md 的目录名。
4. "description" / "title" / "style" / "category" 要与生成的 skill_markdown 保持一致。

至少不要弱于这个 fallback：
${JSON.stringify(
    {
      name: fallback.name,
      title: fallback.title,
      category: fallback.category,
      description: fallback.description,
      style: fallback.style,
    },
    null,
    2
  )}
`;
}

async function runNuwaExecutionContext(
  context: NuwaExecutionContext
): Promise<NuwaDraftArtifact> {
  const runtime = await runSkillExecution({
    logLabel: "nuwa-persona",
    skill: context.runtimeSkill,
    intro: "你现在不是在“参考”女娲，而是在执行已经安装到本机的 nuwa-skill。",
    instructions:
      "请严格按 nuwa-skill 的思路生成人物 Skill，不要退化成普通角色扮演 prompt。\n但最终必须只输出 JSON，不要输出 markdown 解释文字。",
    userPrompt: buildNuwaUserPrompt(context.input, context.fallback),
    outputMode: "json",
    temperature: 0.4,
    buildAttempts: ({ context: runtimeContext, userPrompt }) =>
      buildNuwaLLMAttempts(runtimeContext, userPrompt),
    parse: (content) => createNuwaDraftArtifact(parseNuwaDraftPayload(content)),
    buildFallback: () => buildLocalFallbackArtifact(context),
  });

  return runtime.result;
}

function buildNuwaInstalledSkillSpec(): SkillSpec {
  return SkillSpecSchema.parse({
    id: "nuwa-skill",
    name: "Nuwa Skill",
    kind: "capability",
    source: "builtin",
    scope: "system",
    visibility: "internal",
    runtime: buildInstalledSkillRuntime({
      skillId: "nuwa-skill",
      files: {
        "skill 模板": NUWA_SKILL_TEMPLATE_RELATIVE_PATH,
        "提炼方法论补充": NUWA_EXTRACTION_FRAMEWORK_RELATIVE_PATH,
      },
    }),
    title: "人物蒸馏能力",
    category: "custom",
    description: "调用已安装的 nuwa-skill 为人物生成 Skill。",
    prompt:
      "你负责按 nuwa-skill 的方法论，对输入人物进行蒸馏并输出可落库的人物 Skill 结果。",
    style: "structured",
    enabled: true,
  });
}

function parseNuwaDraftPayload(content: string): NuwaDraftPayload {
  const json = safeParseJson(content);
  const parsed = NuwaPersonaDraftSchema.safeParse(json);

  if (!parsed.success) {
    throw new Error("nuwa-skill returned invalid payload");
  }

  return parsed.data;
}

function createNuwaDraftArtifact(
  payload: NuwaDraftPayload
): NuwaDraftArtifact {
  return {
    skill: SkillSpecSchema.parse({
      id: toPortableSkillId(payload.skill_slug || payload.name),
      name: payload.name,
      kind: "persona",
      source: "generated",
      scope: "roundtable",
      runtime: { type: "prompt" },
      title: payload.title,
      category: payload.category,
      description: payload.description,
      prompt: payload.runtime_prompt,
      style: payload.style,
      enabled: true,
      avatar: payload.avatar,
    }),
    skillDirName: sanitizeSkillDir(payload.skill_slug),
    skillMarkdown: payload.skill_markdown,
    source: "nuwa-skill",
  };
}

function buildLocalFallbackArtifact(
  context: NuwaExecutionContext
): NuwaDraftArtifact {
  return {
    skill: context.fallback,
    skillDirName: sanitizeSkillDir(context.fallback.id),
    skillMarkdown: buildFallbackSkillMarkdown(context.input, context.fallback),
    source: "local_fallback",
  };
}

async function persistGeneratedSkillMarkdown(
  artifact: NuwaDraftArtifact
) {
  await writeText(
    resolveInstalledSkillPath(artifact.skillDirName, "SKILL.md"),
    artifact.skillMarkdown
  );
}

function buildNuwaLLMAttempts(
  runtimeContext: SkillRuntimeContext,
  userPrompt: string
): RunLLMParams[] {
  const attempts: RunLLMParams[] = [];
  const openAIModel =
    process.env.OPENAI_STRONG_MODEL ??
    process.env.OPENAI_MODEL ??
    "gpt-5.6-sol";

  if (process.env.OPENAI_API_KEY?.trim()) {
    attempts.push({
      ...buildSkillTaskAttempt({
        context: runtimeContext,
        userPrompt,
        provider: "openai",
        model: openAIModel,
        outputMode: "json",
        temperature: 0.4,
        timeoutMs: 120_000,
      }),
    });
  }

  attempts.push(
    buildSkillTaskAttempt({
      context: runtimeContext,
      userPrompt,
      profile: "strong_reasoning",
      outputMode: "json",
      temperature: 0.4,
      timeoutMs: 90_000,
    })
  );

  return attempts;
}

function buildFallbackSkillMarkdown(
  input: NuwaPersonaInput,
  fallback: SkillSpec
) {
  return [
    `# ${fallback.name}`,
    "",
    `## 定位`,
    fallback.title,
    "",
    `## 简介`,
    fallback.description,
    "",
    `## 使用场景`,
    input.useCase?.trim() ||
      "作为对话中的思维顾问，参与产品、战略、判断和讨论。",
    "",
    `## 关注重点`,
    input.focus?.trim() || "全面画像",
    "",
    `## 运行提示`,
    fallback.prompt,
    "",
    `## 备注`,
    "该人物由本地 fallback 自动生成，未使用远程 LLM 完成完整蒸馏。",
  ].join("\n");
}

function buildFallbackSkill(input: NuwaPersonaInput): SkillSpec {
  const trimmedName = input.name.trim();
  return SkillSpecSchema.parse({
    id: toPortableSkillId(trimmedName),
    name: trimmedName,
    kind: "persona",
    source: "generated",
    scope: "roundtable",
    runtime: { type: "prompt" },
    title: input.focus?.trim()
      ? `${trimmedName} · ${input.focus.trim()}视角`
      : `${trimmedName} 视角顾问`,
    category: "custom",
    description: `基于 ${trimmedName} 的公开表达与认知风格提炼出的对话人物。`,
    style: "direct",
    enabled: true,
    prompt: [
      `你现在以“${trimmedName}”的视角参与讨论。`,
      "优先提供这个人物可能采用的判断方式，而不是复述名言。",
      "如果信息不足，请明确说明不确定，不要编造事实。",
      input.focus?.trim()
        ? `讨论时重点聚焦：${input.focus.trim()}。`
        : "讨论时默认覆盖判断、取舍、风险和下一步。",
    ].join("\n"),
  });
}

function sanitizeSkillDir(value: string) {
  const normalized = toPortableSkillId(value);
  if (!normalized || normalized === "nuwa-skill") {
    return `${toPortableSkillId(value || "persona")}-perspective`;
  }
  return normalized;
}

function toPortableSkillId(value: string) {
  const asciiOnly = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  if (asciiOnly) {
    return asciiOnly;
  }

  return `persona-${hashString(value || "persona")}`;
}

function hashString(value: string) {
  let hash = 0;

  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }

  return hash.toString(36);
}
