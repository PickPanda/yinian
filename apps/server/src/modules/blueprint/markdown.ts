import type { BlueprintSpec, ProjectRecipe } from "@workflow/protocol";

export function buildRecipeChatState(recipe: ProjectRecipe) {
  return {
    project_name: recipe.project.name,
    summary: recipe.product_scope.summary,
    target_users: recipe.product_scope.target_users,
    mvp_hypothesis: recipe.product_scope.mvp_goal
      ? [recipe.product_scope.mvp_goal]
      : [],
    feature_candidates: recipe.product_scope.feature_titles.map((title) => ({
      title,
    })),
    technical_decisions: recipe.technical_decisions,
    ui_rules: recipe.ui_rules,
    repo_layout: recipe.repo_layout,
    open_decisions: recipe.open_decisions,
  };
}

export function renderBlueprintMarkdown(blueprint: BlueprintSpec) {
  return [
    `# ${blueprint.project.name} Blueprint`,
    "",
    blueprint.project.tagline ? `> ${blueprint.project.tagline}` : "",
    "",
    "## Mission",
    "",
    blueprint.project.mission || "",
    "",
    "## Target Users",
    "",
    ...toBulletLines(blueprint.positioning.target_users),
    "",
    "## Core Problems",
    "",
    ...toBulletLines(blueprint.positioning.core_problem),
    "",
    "## Value Props",
    "",
    ...toBulletLines(blueprint.positioning.value_props),
    "",
    "## Differentiation",
    "",
    ...toBulletLines(blueprint.positioning.differentiation),
    "",
    "## MVP Scope",
    "",
    "### Include",
    "",
    ...toBulletLines(blueprint.mvp_scope.include),
    "",
    "### Exclude",
    "",
    ...toBulletLines(blueprint.mvp_scope.exclude),
    "",
    "## Features",
    "",
    ...blueprint.features.flatMap((feature) => [
      `### ${feature.title}`,
      "",
      `- Priority: ${feature.priority}`,
      `- Stage: ${feature.stage}`,
      feature.description ? `- Description: ${feature.description}` : "- Description: ",
      "",
    ]),
    "## Risks",
    "",
    ...toBulletLines(blueprint.risks),
    "",
    "## Immediate Next Steps",
    "",
    ...toBulletLines(blueprint.immediate_next_steps),
    "",
  ]
    .filter((line, index, list) => {
      if (line !== "") return true;
      return list[index - 1] !== "";
    })
    .join("\n");
}

export function renderProjectRecipeMarkdown(recipe: ProjectRecipe) {
  return [
    `# ${recipe.project.name} Project Recipe`,
    "",
    recipe.project.tagline ? `> ${recipe.project.tagline}` : "",
    "",
    "## Mission",
    "",
    recipe.project.mission || "",
    "",
    "## Product Scope",
    "",
    recipe.product_scope.summary || "",
    "",
    "### Target Users",
    "",
    ...toBulletLines(recipe.product_scope.target_users),
    "",
    "### MVP Goal",
    "",
    recipe.product_scope.mvp_goal || "",
    "",
    "### Feature Titles",
    "",
    ...toBulletLines(recipe.product_scope.feature_titles),
    "",
    "## Technical Decisions",
    "",
    `- Frontend: ${recipe.technical_decisions.frontend}`,
    `- Backend: ${recipe.technical_decisions.backend}`,
    `- Database: ${recipe.technical_decisions.database}`,
    `- Auth: ${recipe.technical_decisions.auth}`,
    `- Deployment: ${recipe.technical_decisions.deployment}`,
    `- Repo Strategy: ${recipe.technical_decisions.repo_strategy}`,
    "",
    "## Architecture Rules",
    "",
    ...toBulletLines(recipe.architecture_rules),
    "",
    "## UI Rules",
    "",
    ...toBulletLines(recipe.ui_rules.design_principles),
    "",
    `- Token Strategy: ${recipe.ui_rules.token_strategy}`,
    `- Component Strategy: ${recipe.ui_rules.component_strategy}`,
    `- Layout Guideline: ${recipe.ui_rules.layout_guideline}`,
    "",
    "## Repo Layout",
    "",
    "### Root Structure",
    "",
    ...toBulletLines(recipe.repo_layout.root_structure),
    "",
    "### Apps",
    "",
    ...toBulletLines(recipe.repo_layout.apps),
    "",
    "### Packages",
    "",
    ...toBulletLines(recipe.repo_layout.packages),
    "",
    "### Notes",
    "",
    ...toBulletLines(recipe.repo_layout.notes),
    "",
    "## Open Decisions",
    "",
    ...toBulletLines(recipe.open_decisions),
    "",
    "## Assumptions",
    "",
    ...toBulletLines(recipe.assumptions),
    "",
    "## Recommended Defaults",
    "",
    ...toBulletLines(recipe.recommended_defaults),
    "",
  ]
    .filter((line, index, list) => {
      if (line !== "") return true;
      return list[index - 1] !== "";
    })
    .join("\n");
}

function toBulletLines(items: string[]) {
  if (!items.length) {
    return ["- Pending"];
  }

  return items.map((item) => `- ${item}`);
}
