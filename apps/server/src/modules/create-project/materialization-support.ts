import { FeatureSchema, type BlueprintSpec, type ProjectInfo, type ProjectRecipe } from "@workflow/protocol";
import { slugify } from "../../shared/slug";
import {
  getProjectConventionCoreRuleLines,
  LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH,
  PROJECT_AGENTS_DOC_RELATIVE_PATH,
  PROJECT_CONVENTION_DOC_RELATIVE_PATH,
} from "./rules";

export function buildProjectInfo(input: {
  id: string;
  name: string;
  root: string;
  workflowRoot: string;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
}): ProjectInfo {
  const now = new Date().toISOString();

  return {
    id: input.id,
    name: input.name,
    workflowVersion: "1",
    root: input.root,
    workflowRoot: input.workflowRoot,
    source: {
      idea_id: input.blueprint.idea_id,
      blueprint_id: input.blueprint.id,
    },
    status: "active",
    current_stage: "spec",
    priority: "P0",
    progress: 5,
    summary: input.recipe.product_scope.summary || input.blueprint.project.mission,
    goals: [
      ...(input.blueprint.mvp_scope.include.length
        ? input.blueprint.mvp_scope.include
        : [input.recipe.product_scope.mvp_goal]),
    ].filter(Boolean),
    feature_count: {
      total: input.blueprint.features.length,
      done: 0,
      active: 0,
      waiting: input.blueprint.features.length,
    },
    next_move:
      input.blueprint.immediate_next_steps[0] ||
      input.recipe.open_decisions[0] ||
      "开始推进第一个 P0 Feature",
    created_at: now,
    updated_at: now,
  };
}

export function buildProjectCreatedReply(project: ProjectInfo) {
  return [
    "创建指令已完成，项目已成功落地。",
    "",
    `- 项目 ID：\`${project.id}\``,
    `- 项目名称：${project.name}`,
    `- 项目目录：\`${project.root}\``,
    `- 项目运行时目录：\`${project.workflowRoot}\``,
    "",
    "你现在可以直接进入项目详情，继续查看 Bootstrap、Feature 草稿与后续演化入口。",
  ].join("\n");
}

export function buildInitialFeatures(
  project: ProjectInfo,
  blueprint: BlueprintSpec,
  recipe: ProjectRecipe
) {
  const candidates = blueprint.features.length
    ? blueprint.features.map((feature: BlueprintSpec["features"][number]) => ({
        id: feature.id,
        name: feature.title,
        stage: feature.stage,
        priority: feature.priority,
      }))
    : recipe.product_scope.feature_titles.map((title: string, index: number) => ({
        id: `${slugify(title) || `feature-${index + 1}`}`,
        name: title,
        stage: "idea" as const,
        priority: "P1" as const,
      }));

  return candidates.map(
    (candidate: { id: string; name: string; stage: string; priority: "P0" | "P1" | "P2" | "P3" }) =>
      FeatureSchema.parse({
        id: candidate.id,
        name: candidate.name,
        flow_mode: "lite",
        flow_id: "development",
        status: "draft",
        current_stage_id: candidate.stage,
        priority: candidate.priority,
        change_policy: "changelog_first",
        debug_policy: "on_test_failure_only",
        repo: {
          root: project.root,
        },
        stages: {},
        source: {
          kind: "yinian",
          created_by: "yinian",
          last_updated_by: "yinian",
        },
      })
  );
}

export function renderBootstrapInstructions(
  blueprint: BlueprintSpec,
  recipe: ProjectRecipe
) {
  const conventionSummary = getProjectConventionCoreRuleLines(recipe);

  return [
    "# Bootstrap Instructions",
    "",
    "## Mission",
    "",
    blueprint.project.mission || recipe.product_scope.summary || "",
    "",
    "## Technical Decisions",
    "",
    `- Frontend: ${recipe.technical_decisions.frontend}`,
    `- Backend: ${recipe.technical_decisions.backend}`,
    `- Database: ${recipe.technical_decisions.database}`,
    `- Auth: ${recipe.technical_decisions.auth}`,
    `- Deployment: ${recipe.technical_decisions.deployment}`,
    "",
    "## Common Architecture Guidelines",
    "",
    ...toBulletLines(conventionSummary),
    `- 详见 \`${PROJECT_AGENTS_DOC_RELATIVE_PATH}\`、\`${PROJECT_CONVENTION_DOC_RELATIVE_PATH}\` 与 \`${LEGACY_COMMON_ARCHITECTURE_DOC_RELATIVE_PATH}\``,
    "- 运行时指令副本位于 `.yinian/instructions/project-convention.md`",
    "",
    "## Next Move",
    "",
    ...(blueprint.immediate_next_steps.length
      ? toBulletLines(blueprint.immediate_next_steps)
      : ["- 开始推进第一个 P0 Feature"]),
    "",
  ].join("\n");
}

function toBulletLines(items: string[]) {
  return items.length ? items.map((item) => `- ${item}`) : ["- 待补充"];
}
