import path from "node:path";
import { z } from "zod";
import type {
  BlueprintSpec,
  ProjectInfo,
  ProjectRecipe,
  SkillSpec,
} from "@workflow/protocol";
import { safeParseJson } from "@workflow/llm";
import {
  buildSkillTaskAttempt,
  loadSkillForExecution,
  runSkillExecutionById,
} from "@workflow/engine";
import {
  type ProjectScaffoldArtifact,
} from "./scaffold.ts";
import { normalizeProjectScaffoldCommand } from "./scaffold-command";
import {
  LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH,
  PROJECT_AGENTS_DOC_RELATIVE_PATH,
  PROJECT_CONVENTION_DOC_RELATIVE_PATH,
} from "./rules";

const CREATE_PROJECT_SKILL_ID = "create-project";
const CREATE_PROJECT_TIMEOUT_MS = resolveTimeoutMs(
  process.env.CREATE_PROJECT_CODEX_TIMEOUT_MS,
  600_000
);
const OPENAI_CREATE_PROJECT_TIMEOUT_MS = 180_000;

const CreateProjectSkillOutputSchema = z.object({
  strategy: z.enum(["synthesize", "bootstrap_then_overlay"]).default("synthesize"),
  template: z.string().default("architecture-aligned"),
  scaffold_plan_markdown: z.string().min(1),
  commands: z.array(
    z.object({
      command: z.string().min(1),
      args: z.array(z.string()).default([]),
      cwd: z.string().min(1).optional(),
      reason: z.string().min(1).optional(),
    })
  ).default([]),
  text_files: z.array(
    z.object({
      relative_path: z.string().min(1),
      content: z.string(),
    })
  ),
  json_files: z.array(
    z.object({
      relative_path: z.string().min(1),
      value: z.unknown(),
    })
  ).default([]),
  seed_directories: z.array(
    z.object({
      relative_path: z.string().min(1),
      readme: z.string().min(1),
    })
  ).default([]),
});

export async function generateProjectScaffoldWithSkill(input: {
  skillRoot: string;
  project: ProjectInfo;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
}) {
  const skill = await loadSkillForExecution(input.skillRoot, CREATE_PROJECT_SKILL_ID);
  let runtimeResult;
  try {
    runtimeResult = await runSkillExecutionById({
      logLabel: `system-skill:${CREATE_PROJECT_SKILL_ID}`,
      root: input.skillRoot,
      skillId: CREATE_PROJECT_SKILL_ID,
      intro: "你正在作为 YINIAN 内部的 create-project Skill 执行真实项目物化。",
      instructions: [
        "你必须直接产出一个可落盘的项目脚手架描述，不要输出解释文本。",
        "只输出 JSON，不要输出 markdown 包裹。",
        "输出必须符合 user prompt 中给定的 JSON 结构。",
        "不要生成 .yinian 目录内容，也不要生成绝对路径或包含 .. 的路径。",
        "语言、框架、运行时必须优先服从 technical_decisions 与 repo_layout。",
        "如果你无法生成真实可落盘的 scaffold spec，就让本次执行失败；不要依赖任何本地 fallback。",
      ].join("\n"),
      userPrompt: buildCreateProjectUserPrompt({
        skill,
        project: input.project,
        blueprint: input.blueprint,
        recipe: input.recipe,
      }),
      outputMode: "json",
      temperature: 0.2,
      buildAttempts: ({ context, userPrompt }) =>
        buildCreateProjectLLMAttempts(context, userPrompt),
      parse: (content) => parseCreateProjectSkillOutput(content, input.project.root),
    });
  } catch (error) {
    if (isRetryableCreateProjectSkillError(error)) {
      throw createRetryableCreateProjectError(
        `create-project skill 执行失败，请稍后重试：${getErrorMessage(error)}`
      );
    }

    throw new Error(
      `create-project skill 未返回有效的项目脚手架 spec：${getErrorMessage(error)}`
    );
  }

  return {
    artifact: runtimeResult.result,
    llm_source: runtimeResult.llm_source,
    skill_id: skill.id,
  };
}

function buildCreateProjectUserPrompt(input: {
  skill: SkillSpec;
  project: ProjectInfo;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
}) {
  return [
    "请基于上面的 create-project Skill，直接输出一个可写入磁盘的项目脚手架 JSON。",
    "",
    "输出结构必须严格如下：",
    "{",
    '  "strategy": "synthesize" | "bootstrap_then_overlay",',
    '  "template": string,',
    '  "scaffold_plan_markdown": string,',
    '  "commands": [{ "command": string, "args": string[], "cwd"?: string, "reason"?: string }],',
    '  "text_files": [{ "relative_path": string, "content": string }],',
    '  "json_files": [{ "relative_path": string, "value": any }],',
    '  "seed_directories": [{ "relative_path": string, "readme": string }]',
    "}",
    "",
    "要求：",
    `- 必须产出 README.md、${LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH}、${PROJECT_CONVENTION_DOC_RELATIVE_PATH}、${PROJECT_AGENTS_DOC_RELATIVE_PATH}`,
    "- 由你自行判断是直接合成项目骨架，还是先执行少量 bootstrap 命令再补目录和文件",
    '- 如果需要先执行命令，strategy 必须为 "bootstrap_then_overlay"，并把命令写入 commands',
    '- 如果不需要先执行命令，strategy 必须为 "synthesize"，commands 返回空数组',
    "- commands 必须是非交互、可重复、作用范围只在项目根目录内的初始化命令",
    "- 只有在 bootstrap 命令确实能带来更真实的官方基座时才返回 commands，不要为了形式感而生成命令",
    "- 文件集合必须与当前技术栈一致，而不是固定为某种前端工程模板",
    "- 只有在当前技术栈确实需要时，才生成 package.json、tsconfig.json、index.html、vite.config.ts、pubspec.yaml、build.gradle、pom.xml 等文件",
    "- 必须优先体现分层、模块边界、入口组织和 repo 结构",
    "- 必须把通用架构规范落入项目公约文档与 Agent 入口文件，并在结构设计上实际遵守这些规则",
    "- relative_path 必须是相对项目根目录的路径，不能是绝对路径，不能包含 ..",
    "- 不要生成 node_modules、dist、.yinian 等运行时或构建产物目录",
    "- scaffold_plan_markdown 必须概括本次脚手架决策、模板、输入与主要文件",
    "- 如果你拿不准，就直接让输出无法通过，而不是编造一个假的或残缺的脚手架",
    "- 最终只输出 JSON，不要输出额外解释",
    "",
    "项目信息：",
    JSON.stringify(
      {
        id: input.project.id,
        name: input.project.name,
        root: input.project.root,
        workflowRoot: input.project.workflowRoot,
      },
      null,
      2
    ),
    "",
    "Blueprint：",
    JSON.stringify(input.blueprint, null, 2),
    "",
    "Project Recipe：",
    JSON.stringify(input.recipe, null, 2),
    "",
    `Skill ID: ${input.skill.id}`,
  ].join("\n");
}

function parseCreateProjectSkillOutput(
  content: string,
  projectRoot: string
): ProjectScaffoldArtifact {
  const parsed = CreateProjectSkillOutputSchema.parse(safeParseJson(content));
  const artifact = {
    strategy: parsed.strategy,
    template: parsed.template.trim() || "llm-generated",
    scaffoldPlanMarkdown: parsed.scaffold_plan_markdown.trim(),
    commands: parsed.commands.map((command) =>
      normalizeProjectScaffoldCommand(projectRoot, {
        command: command.command,
        args: command.args,
        cwd: command.cwd,
        reason: command.reason,
      })
    ),
    textFiles: dedupeByRelativePath(
      parsed.text_files.map((file) => ({
        relativePath: normalizeRelativePath(file.relative_path),
        content: file.content,
      }))
    ),
    jsonFiles: dedupeByRelativePath(
      parsed.json_files.map((file) => ({
        relativePath: normalizeRelativePath(file.relative_path),
        value: file.value,
      }))
    ),
    seedDirectories: dedupeByRelativePath(
      parsed.seed_directories.map((directory) => ({
        relativePath: normalizeRelativePath(directory.relative_path),
        readme: directory.readme,
      }))
    ),
  };

  validateProjectScaffoldArtifact(artifact);
  return artifact;
}

function buildCreateProjectLLMAttempts(
  context: Parameters<NonNullable<Parameters<typeof runSkillExecutionById>[0]["buildAttempts"]>>[0]["context"],
  userPrompt: string
) {
  const attempts = [];
  const openAIModel =
    process.env.OPENAI_STRONG_MODEL ??
    process.env.OPENAI_MODEL ??
    "gpt-5.6-sol";
  const codexModel =
    process.env.CODEX_MODEL ??
    process.env.OPENAI_STRONG_MODEL ??
    "gpt-5.6-sol";

  attempts.push(
    buildSkillTaskAttempt({
      context,
      userPrompt,
      provider: "codex-cli",
      model: codexModel,
      outputMode: "json",
      temperature: 0.2,
      timeoutMs: CREATE_PROJECT_TIMEOUT_MS,
    })
  );

  if (process.env.OPENAI_API_KEY?.trim()) {
    attempts.push(
      buildSkillTaskAttempt({
        context,
        userPrompt,
        provider: "openai",
        model: openAIModel,
        outputMode: "json",
        temperature: 0.2,
        timeoutMs: OPENAI_CREATE_PROJECT_TIMEOUT_MS,
      })
    );
  }

  return attempts;
}

function normalizeRelativePath(value: string) {
  const normalized = value.replace(/\\/g, "/").trim().replace(/^\.\/+/, "");

  if (
    !normalized ||
    normalized === "." ||
    normalized.startsWith("/") ||
    normalized.startsWith("../") ||
    normalized.includes("/../") ||
    normalized.includes("\0")
  ) {
    throw new Error(`Invalid scaffold path: ${value}`);
  }

  const segments = normalized.split("/");
  if (segments.includes(".yinian")) {
    throw new Error(`Reserved scaffold path: ${value}`);
  }

  return path.posix.normalize(normalized);
}

function dedupeByRelativePath<T extends { relativePath: string }>(items: T[]) {
  return Array.from(
    new Map(items.map((item) => [item.relativePath, item])).values()
  );
}

function validateProjectScaffoldArtifact(artifact: ProjectScaffoldArtifact) {
  const generatedEntryCount =
    artifact.commands.length +
    artifact.textFiles.length +
    artifact.jsonFiles.length +
    artifact.seedDirectories.length;

  if (generatedEntryCount === 0) {
    throw new Error("scaffold spec 为空，未返回任何目录、文件或初始化命令");
  }

  if (artifact.commands.length > 20) {
    throw new Error("scaffold commands 超过上限 20");
  }

  if (artifact.textFiles.length > 400) {
    throw new Error("scaffold text files 超过上限 400");
  }

  if (artifact.jsonFiles.length > 200) {
    throw new Error("scaffold json files 超过上限 200");
  }

  if (artifact.seedDirectories.length > 200) {
    throw new Error("scaffold seed directories 超过上限 200");
  }
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function isRetryableCreateProjectSkillError(error: unknown) {
  const message = getErrorMessage(error);

  return (
    message.includes("LLM execution failed without fallback") ||
    message.includes("You have no credits remaining") ||
    message.includes("insufficient_quota") ||
    message.includes("rate limit") ||
    message.includes("429") ||
    message.includes("401") ||
    message.includes("403") ||
    message.includes("timed out") ||
    message.includes("Unable to connect") ||
    message.includes("LLM primary and fallback both failed") ||
    message.includes("ECONNREFUSED") ||
    message.includes("ETIMEDOUT")
  );
}

function createRetryableCreateProjectError(message: string) {
  const error = new Error(message) as Error & {
    code: string;
    retryable: boolean;
    status: number;
  };
  error.code = "create_project_execution_failed";
  error.retryable = true;
  error.status = 503;
  return error;
}

function resolveTimeoutMs(value: string | undefined, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
