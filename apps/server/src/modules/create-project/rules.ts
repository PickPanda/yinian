import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { ProjectRecipe } from "@workflow/protocol";

export const PROJECT_RULES_ROOT_RELATIVE_PATH = "packages/rules";
export const PROJECT_RULES_MANIFEST_RELATIVE_PATH =
  "packages/rules/profiles/manifest.json";
export const PROJECT_CONVENTION_REFERENCE_RELATIVE_PATH =
  "references/project-convention.md";
export const PROJECT_CONVENTION_DOC_RELATIVE_PATH =
  ".agents/conventions.md";
export const LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH =
  ".agents/architecture.md";
export const PROJECT_AGENTS_DOC_RELATIVE_PATH = "AGENTS.md";
export const PROJECT_UI_GUIDELINES_DOC_RELATIVE_PATH = ".agents/ui-guidelines.md";

type RuleManifest = {
  base_rules: string[];
  profiles: Record<
    string,
    {
      match: string[];
      rules: string[];
    }
  >;
};

type LoadedRuleDocument = {
  relativePath: string;
  title: string;
  markdown: string;
};

const HARD_RULE_SECTION_HEADINGS = ["## 核心规则", "## 核心原则"];
const EDITING_RULE_SECTION_HEADINGS = [
  "## 文件与目录要求",
  "## 拆分规则",
  "## 命名规则",
  "## 目录规则",
  "## 页面共置规则",
  "## 平台规则",
  "## 框架边界",
  "## 组件规则",
  "## Hook 规则",
  "## Widget 规则",
  "## 编码规则",
];

export function renderProjectConventionMarkdown(recipe?: ProjectRecipe) {
  const bundle = getProjectRuleBundle(recipe);

  return [
    "# Project Convention",
    "",
    "这份文档由 `packages/rules` 自动派生，定义当前项目默认继承的规则集合。",
    "",
    "## Applied Rule Documents",
    "",
    ...bundle.documents.map((document) => `- \`${document.relativePath}\``),
    "",
    ...bundle.documents.flatMap((document, index) => [
      `## Rule Document ${index + 1}: ${document.relativePath}`,
      "",
      ...stripLeadingHeading(document.markdown).split(/\r?\n/g),
      "",
    ]),
  ].join("\n");
}

export function getProjectConventionCoreRuleLines(recipe?: ProjectRecipe) {
  return uniqueLines(
    getProjectRuleBundle(recipe).documents.flatMap((document) =>
      HARD_RULE_SECTION_HEADINGS.flatMap((heading) =>
        extractSectionBulletLines(document.markdown, heading)
      )
    )
  );
}

export function getProjectConventionExecutionRuleLines(recipe?: ProjectRecipe) {
  return uniqueLines(
    getProjectRuleBundle(recipe).documents.flatMap((document) =>
      EDITING_RULE_SECTION_HEADINGS.flatMap((heading) =>
        extractSectionBulletLines(document.markdown, heading)
      )
    )
  );
}

export function renderProjectAgentsMarkdown(
  projectName: string,
  recipe?: ProjectRecipe
) {
  const hardRules = getProjectConventionCoreRuleLines(recipe);
  const editingRules = getProjectConventionExecutionRuleLines(recipe);

  return [
    "# AGENTS.md",
    "",
    `当前项目：${projectName}`,
    "",
    "## First Read",
    "",
    "- `README.md`",
    `- \`${LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH}\``,
    `- \`${PROJECT_CONVENTION_DOC_RELATIVE_PATH}\``,
    "",
    "## Hard Rules",
    "",
    ...hardRules.map((item) => `- ${item}`),
    "",
    "## Editing Rules",
    "",
    ...editingRules.map((item) => `- ${item}`),
    "",
  ].join("\n");
}

export function renderCommonArchitectureGuidelinesMarkdown(recipe?: ProjectRecipe) {
  return renderProjectConventionMarkdown(recipe);
}

function getProjectRuleBundle(recipe?: ProjectRecipe) {
  const manifest = readProjectRuleManifest();
  const profileIds = matchProjectRuleProfiles(recipe, manifest);
  const relativePaths = [
    ...manifest.base_rules,
    ...profileIds.flatMap((profileId) => manifest.profiles[profileId]?.rules ?? []),
  ];

  return {
    profileIds,
    documents: relativePaths.map((relativePath) =>
      readRuleDocument(relativePath)
    ),
  };
}

function readProjectRuleManifest(): RuleManifest {
  return JSON.parse(
    fs.readFileSync(resolveProjectRulesFilePath("profiles/manifest.json"), "utf-8")
  ) as RuleManifest;
}

function matchProjectRuleProfiles(recipe: ProjectRecipe | undefined, manifest: RuleManifest) {
  if (!recipe) {
    return [];
  }

  const technicalDecisionText = [
    recipe.technical_decisions.frontend,
    recipe.technical_decisions.backend,
    recipe.technical_decisions.database,
    recipe.technical_decisions.auth,
    recipe.technical_decisions.deployment,
    recipe.technical_decisions.repo_strategy,
  ]
    .join(" ")
    .toLowerCase();

  return Object.entries(manifest.profiles)
    .filter(([, profile]) =>
      profile.match.some((keyword) =>
        technicalDecisionText.includes(keyword.toLowerCase())
      )
    )
    .map(([profileId]) => profileId);
}

function readRuleDocument(relativePath: string): LoadedRuleDocument {
  const markdown = fs
    .readFileSync(resolveProjectRulesFilePath(relativePath), "utf-8")
    .trimEnd();

  return {
    relativePath: normalizePathForMarkdown(relativePath),
    title: readFirstHeading(markdown) || normalizePathForMarkdown(relativePath),
    markdown,
  };
}

function resolveProjectRulesFilePath(relativePath: string) {
  const startDir = path.dirname(fileURLToPath(import.meta.url));
  let current = startDir;

  while (true) {
    const candidate = path.join(
      current,
      PROJECT_RULES_ROOT_RELATIVE_PATH,
      relativePath
    );
    if (fs.existsSync(candidate)) {
      return candidate;
    }

    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }

    current = parent;
  }

  throw new Error(
    `Project rules source not found: ${normalizePathForMarkdown(path.join(PROJECT_RULES_ROOT_RELATIVE_PATH, relativePath))}`
  );
}

function extractSectionBulletLines(markdown: string, sectionHeading: string) {
  const lines = markdown.split(/\r?\n/g);
  const startIndex = lines.findIndex((line) => line.trim() === sectionHeading);

  if (startIndex < 0) {
    return [];
  }

  const result: string[] = [];

  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const trimmed = lines[index]?.trim() ?? "";

    if (trimmed.startsWith("## ")) {
      break;
    }

    if (trimmed.startsWith("- ")) {
      result.push(trimmed.slice(2));
    }
  }

  return result;
}

function stripLeadingHeading(markdown: string) {
  const lines = markdown.split(/\r?\n/g);

  if (lines[0]?.startsWith("# ")) {
    return lines.slice(1).join("\n").trimStart();
  }

  return markdown;
}

function readFirstHeading(markdown: string) {
  return markdown
    .split(/\r?\n/g)
    .find((line) => line.startsWith("# "))
    ?.slice(2)
    .trim();
}

function uniqueLines(items: string[]) {
  return Array.from(new Set(items));
}

function normalizePathForMarkdown(relativePath: string) {
  return relativePath.replace(/\\/g, "/");
}
