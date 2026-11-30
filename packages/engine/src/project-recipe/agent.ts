import {
  BlueprintSpecSchema,
  ProjectRecipeSchema,
  type BlueprintSpec,
  type ProjectRecipe,
} from "@workflow/protocol";
import { buildMessages, runLLM, safeParseJson } from "@workflow/llm";
import { makeId, now } from "@workflow/workspace";
import { PROJECT_RECIPE_PROMPT } from "./prompt";
import { PROJECT_RECIPE_CHAT_PROMPT } from "./chat-prompt";

export type RunProjectRecipeDraftInput = {
  blueprint: BlueprintSpec;
  current_state?: Record<string, unknown>;
};

export async function runProjectRecipeDraft({
  blueprint,
  current_state,
}: RunProjectRecipeDraftInput): Promise<ProjectRecipe> {
  const parsedBlueprint = BlueprintSpecSchema.parse(blueprint);
  const fallback = applyConversationStateToRecipe(
    buildProjectRecipeFallback(parsedBlueprint),
    current_state
  );

  try {
    const response = await runLLM({
      profile: "strong_reasoning",
      responseFormat: "json",
      temperature: 0.2,
      messages: buildMessages({
        system: PROJECT_RECIPE_PROMPT,
        user: buildProjectRecipeUserPrompt({
          blueprint: parsedBlueprint,
          currentState: current_state ?? {},
          fallback,
        }),
      }),
    });

    const json = safeParseJson(response.content);
    const parsed = ProjectRecipeSchema.safeParse(json);

    if (parsed.success) {
      return applyConversationStateToRecipe(parsed.data, current_state);
    }
  } catch {
    // Fall back to deterministic recipe draft so the chain remains usable.
  }

  return fallback;
}

export type ProjectRecipeChatTurnResult = {
  reply_md: string;
  recipe: ProjectRecipe;
};

export type RunProjectRecipeChatTurnInput = {
  recipe: ProjectRecipe;
  input: string;
  current_state?: Record<string, unknown>;
};

export async function runProjectRecipeChatTurn({
  recipe,
  input,
  current_state,
}: RunProjectRecipeChatTurnInput): Promise<ProjectRecipeChatTurnResult> {
  const parsedRecipe = ProjectRecipeSchema.parse(recipe);
  const fallback = buildProjectRecipeChatFallback(
    applyConversationStateToRecipe(parsedRecipe, current_state),
    input
  );

  try {
    const response = await runLLM({
      profile: "strong_reasoning",
      responseFormat: "json",
      temperature: 0.2,
      messages: buildMessages({
        system: PROJECT_RECIPE_CHAT_PROMPT,
        user: buildProjectRecipeChatUserPrompt({
          recipe: applyConversationStateToRecipe(parsedRecipe, current_state),
          currentState: current_state ?? {},
          input,
          fallback,
        }),
      }),
    });

    const json = safeParseJson(response.content);
    const parsed = parseProjectRecipeChatTurnResult(json);
    if (parsed) {
      return {
        ...parsed,
        recipe: applyConversationStateToRecipe(parsed.recipe, current_state),
      };
    }
  } catch {
    // Fall back to deterministic recipe update so confirmation remains usable.
  }

  return fallback;
}

function buildProjectRecipeUserPrompt(input: {
  blueprint: BlueprintSpec;
  currentState: Record<string, unknown>;
  fallback: ProjectRecipe;
}) {
  return `
当前 Blueprint：

${JSON.stringify(input.blueprint, null, 2)}

当前主对话已沉淀状态：

${JSON.stringify(input.currentState, null, 2)}

如果信息不足，请至少输出一份不弱于以下草案质量的 ProjectRecipe：

${JSON.stringify(input.fallback, null, 2)}

请输出 ProjectRecipe JSON。
`;
}

function buildProjectRecipeChatUserPrompt(input: {
  recipe: ProjectRecipe;
  currentState: Record<string, unknown>;
  input: string;
  fallback: ProjectRecipeChatTurnResult;
}) {
  return `
当前 ProjectRecipe：

${JSON.stringify(input.recipe, null, 2)}

当前主对话已沉淀状态：

${JSON.stringify(input.currentState, null, 2)}

用户本轮确认输入：

${input.input}

如果信息不足，请至少输出一份不弱于以下结果质量的 JSON：

${JSON.stringify(input.fallback, null, 2)}

请只输出 JSON。
`;
}

function parseProjectRecipeChatTurnResult(
  value: unknown
): ProjectRecipeChatTurnResult | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const payload = value as Record<string, unknown>;
  const reply = payload.reply_md;
  if (typeof reply !== "string") {
    return null;
  }

  const recipe = ProjectRecipeSchema.safeParse(payload.recipe);
  if (!recipe.success) {
    return null;
  }

  return {
    reply_md: reply,
    recipe: recipe.data,
  };
}

function buildProjectRecipeFallback(blueprint: BlueprintSpec): ProjectRecipe {
  const timestamp = now();
  const featureTitles = blueprint.features.map((feature) => feature.title);
  const recipeId = makeId("recipe");
  const frontend = blueprint.stack.frontend || "React + Vite";
  const backend = blueprint.stack.backend || "Hono";
  const database = blueprint.stack.database || "SQLite";
  const repoStrategy = "monorepo";

  return ProjectRecipeSchema.parse({
    id: recipeId,
    blueprint_id: blueprint.id,
    idea_id: blueprint.idea_id,
    status: "draft",
    project: {
      id: blueprint.project.id,
      name: blueprint.project.name,
      tagline: blueprint.project.tagline,
      mission: blueprint.project.mission,
    },
    source: {
      blueprint_id: blueprint.id,
      idea_id: blueprint.idea_id,
    },
    product_scope: {
      summary:
        blueprint.project.mission ||
        blueprint.project.tagline ||
        "基于 Blueprint 进入项目初始化。",
      target_users: blueprint.positioning.target_users,
      mvp_goal:
        blueprint.mvp_scope.include[0] ||
        blueprint.project.mission ||
        "完成第一版 MVP 验证。",
      feature_titles: featureTitles,
    },
    technical_decisions: {
      frontend,
      backend,
      database,
      auth: "先不做登录，待确认是否需要鉴权",
      deployment: "Vercel / Railway 风格的轻量部署",
      repo_strategy: repoStrategy,
    },
    architecture_rules: [
      "Protocol first",
      "Route -> action/query -> resource 分层",
      "前端按页面层 / 组件层 / 状态层 / 服务层分离",
      "Feature 作为后续最小执行单元",
    ],
    ui_rules: {
      design_principles: [
        "简洁",
        "一致",
        "信息优先",
        "弱装饰，强结构",
      ],
      token_strategy: "先定义语义化 tokens，再组织组件",
      component_strategy: "基础组件层与业务组件层分离",
      layout_guideline: "页面采用稳定区域划分，不做自由拼贴式布局",
    },
    repo_layout: {
      root_structure: ["apps/", "packages/"],
      apps: ["apps/web", "apps/server"],
      packages: ["packages/protocol", "packages/shared"],
      notes: [
        "前后端分仓位于同一 monorepo",
        "共享协议与基础能力放入 packages",
      ],
    },
    open_decisions: buildOpenDecisions(blueprint),
    assumptions: buildAssumptions(blueprint),
    recommended_defaults: [
      `前端建议使用 ${frontend}`,
      `后端建议使用 ${backend}`,
      `数据层建议使用 ${database}`,
      "先采用 monorepo 结构，降低后续拆分成本",
    ],
    decision_log: ["初版由 Blueprint 自动生成，待用户确认。"],
    feature_bootstrap_policy: {
      source: "blueprint_features",
      initial_stage: "idea",
      notes: [
        "先按 Blueprint features 初始化 backlog",
        "优先推进 P0 / P1 features",
      ],
    },
    created_at: timestamp,
    updated_at: timestamp,
  });
}

function applyConversationStateToRecipe(
  recipe: ProjectRecipe,
  currentState?: Record<string, unknown>
) {
  if (!currentState) {
    return recipe;
  }

  const technicalDecisions = readRecord(currentState.technical_decisions);
  const repoLayout = readRecord(currentState.repo_layout);
  const nextRecipe: ProjectRecipe = {
    ...recipe,
    project: {
      ...recipe.project,
      ...(readString(currentState.project_name)
        ? { name: readString(currentState.project_name)! }
        : {}),
    },
    product_scope: {
      ...recipe.product_scope,
      ...(readString(currentState.summary)
        ? { summary: readString(currentState.summary)! }
        : {}),
      ...(readStringArray(currentState.target_users).length
        ? { target_users: readStringArray(currentState.target_users) }
        : {}),
      ...(readStringArray(currentState.mvp_hypothesis).length
        ? { mvp_goal: readStringArray(currentState.mvp_hypothesis)[0] }
        : {}),
      ...(readFeatureTitles(currentState.feature_candidates).length
        ? { feature_titles: readFeatureTitles(currentState.feature_candidates) }
        : {}),
    },
    technical_decisions: {
      ...recipe.technical_decisions,
      ...(readString(technicalDecisions.frontend)
        ? { frontend: readString(technicalDecisions.frontend)! }
        : {}),
      ...(readString(technicalDecisions.backend)
        ? { backend: readString(technicalDecisions.backend)! }
        : {}),
      ...(readString(technicalDecisions.database)
        ? { database: readString(technicalDecisions.database)! }
        : {}),
      ...(readString(technicalDecisions.auth)
        ? { auth: readString(technicalDecisions.auth)! }
        : {}),
      ...(readString(technicalDecisions.deployment)
        ? { deployment: readString(technicalDecisions.deployment)! }
        : {}),
      ...(readString(technicalDecisions.repo_strategy)
        ? { repo_strategy: readString(technicalDecisions.repo_strategy)! }
        : {}),
    },
    repo_layout: {
      ...recipe.repo_layout,
      ...(readStringArray(repoLayout.root_structure).length
        ? { root_structure: readStringArray(repoLayout.root_structure) }
        : {}),
      ...(readStringArray(repoLayout.apps).length
        ? { apps: readStringArray(repoLayout.apps) }
        : {}),
      ...(readStringArray(repoLayout.packages).length
        ? { packages: readStringArray(repoLayout.packages) }
        : {}),
      ...(readStringArray(repoLayout.notes).length
        ? { notes: readStringArray(repoLayout.notes) }
        : {}),
    },
    open_decisions: normalizeOpenDecisions(
      recipe.open_decisions,
      technicalDecisions,
      repoLayout
    ),
    recommended_defaults: buildRecommendedDefaultsFromRecipe({
      ...recipe,
      technical_decisions: {
        ...recipe.technical_decisions,
        ...(readString(technicalDecisions.frontend)
          ? { frontend: readString(technicalDecisions.frontend)! }
          : {}),
        ...(readString(technicalDecisions.backend)
          ? { backend: readString(technicalDecisions.backend)! }
          : {}),
        ...(readString(technicalDecisions.database)
          ? { database: readString(technicalDecisions.database)! }
          : {}),
      },
    }),
  };

  return ProjectRecipeSchema.parse(nextRecipe);
}

function buildOpenDecisions(blueprint: BlueprintSpec) {
  const decisions = [
    "前端框架是否接受默认方案？",
    "是否需要用户登录与鉴权？",
    "数据库是否先采用本地轻量方案？",
    "部署目标是单体快速上线还是预留扩展？",
  ];

  if (!blueprint.stack.frontend) {
    decisions.push("是否需要 SSR 或 SEO 优先的前端形态？");
  }

  if (!blueprint.positioning.target_users.length) {
    decisions.push("目标用户画像还不够稳定，是否继续补充？");
  }

  return Array.from(new Set(decisions));
}

function buildAssumptions(blueprint: BlueprintSpec) {
  const assumptions = [
    "第一版以 MVP 验证为目标，不追求完整平台能力",
    "目录结构优先服务后续 feature 拆分与执行",
    "UI 以稳定范式为主，不走高度实验性风格",
  ];

  if (blueprint.features.length <= 2) {
    assumptions.push("Feature 数量较少，后续可能继续补充 backlog。");
  }

  return assumptions;
}

function buildProjectRecipeChatFallback(recipe: ProjectRecipe, input: string) {
  const normalized = input.toLowerCase();
  const nextRecipe: ProjectRecipe = {
    ...recipe,
    technical_decisions: {
      ...recipe.technical_decisions,
    },
    repo_layout: {
      ...recipe.repo_layout,
      root_structure: [...recipe.repo_layout.root_structure],
      apps: [...recipe.repo_layout.apps],
      packages: [...recipe.repo_layout.packages],
      notes: [...recipe.repo_layout.notes],
    },
    ui_rules: {
      ...recipe.ui_rules,
      design_principles: [...recipe.ui_rules.design_principles],
    },
    open_decisions: [...recipe.open_decisions],
    assumptions: [...recipe.assumptions],
    recommended_defaults: [...recipe.recommended_defaults],
    decision_log: [...recipe.decision_log],
    updated_at: now(),
  };

  const appliedChanges: string[] = [];

  if (normalized.includes("next.js") || normalized.includes("nextjs")) {
    nextRecipe.technical_decisions.frontend = "Next.js";
    appliedChanges.push("前端改为 Next.js");
  }

  if (normalized.includes("vite")) {
    if (normalized.includes("不要 vite") || normalized.includes("不用 vite")) {
      if (nextRecipe.technical_decisions.frontend.includes("Vite")) {
        nextRecipe.technical_decisions.frontend =
          nextRecipe.technical_decisions.frontend.replace(/\s*\+\s*Vite/i, "");
      }
      appliedChanges.push("移除 Vite 作为前端默认方案");
    }
  }

  if (normalized.includes("sqlite")) {
    nextRecipe.technical_decisions.database = "SQLite";
    appliedChanges.push("数据库先采用 SQLite");
  }

  if (normalized.includes("postgres")) {
    nextRecipe.technical_decisions.database = "Postgres";
    appliedChanges.push("数据库调整为 Postgres");
  }

  if (normalized.includes("不要登录") || normalized.includes("先不要登录")) {
    nextRecipe.technical_decisions.auth = "第一版不做登录与鉴权";
    appliedChanges.push("第一版不做登录");
  }

  if (
    normalized.includes("apps/web") ||
    normalized.includes("apps/server") ||
    normalized.includes("packages/shared")
  ) {
    nextRecipe.repo_layout.root_structure = ["apps/", "packages/"];
    nextRecipe.repo_layout.apps = Array.from(
      new Set([
        ...nextRecipe.repo_layout.apps.filter((item) =>
          item === "apps/web" || item === "apps/server"
        ),
        ...(normalized.includes("apps/web") ? ["apps/web"] : []),
        ...(normalized.includes("apps/server") ? ["apps/server"] : []),
      ])
    );
    nextRecipe.repo_layout.packages = Array.from(
      new Set([
        ...nextRecipe.repo_layout.packages,
        ...(normalized.includes("packages/shared") ? ["packages/shared"] : []),
      ])
    );
    appliedChanges.push("目录结构调整为指定的 apps/packages 方案");
  }

  if (normalized.includes("notion")) {
    nextRecipe.ui_rules.design_principles = Array.from(
      new Set([
        ...nextRecipe.ui_rules.design_principles.filter(
          (item) => !/ide/i.test(item)
        ),
        "极简",
        "文档型",
        "Notion 风格参考",
      ])
    );
    nextRecipe.ui_rules.layout_guideline =
      "以文档型和内容型布局为主，减少 IDE 式高密度分栏";
    appliedChanges.push("UI 风格调整为偏 Notion 的极简文档型");
  }

  if (appliedChanges.length) {
    nextRecipe.decision_log.push(`用户确认：${appliedChanges.join("；")}`);
  } else {
    nextRecipe.decision_log.push(`收到用户确认输入：${input}`);
  }

  nextRecipe.open_decisions = nextRecipe.open_decisions.filter((item) => {
    if (appliedChanges.some((change) => change.includes("前端"))) {
      if (item.includes("前端框架")) return false;
    }
    if (appliedChanges.some((change) => change.includes("数据库"))) {
      if (item.includes("数据库")) return false;
    }
    if (appliedChanges.some((change) => change.includes("登录"))) {
      if (item.includes("登录") || item.includes("鉴权")) return false;
    }
    if (appliedChanges.some((change) => change.includes("目录结构"))) {
      if (item.includes("目录结构")) return false;
    }
    return true;
  });

  return {
    reply_md: appliedChanges.length
      ? `我已更新 Recipe：${appliedChanges.join("；")}。当前剩余待确认项 ${nextRecipe.open_decisions.length} 个。`
      : "我已记录这轮 Recipe 确认意见，但还需要进一步明确具体决策。",
    recipe: nextRecipe,
  };
}

function buildRecommendedDefaultsFromRecipe(recipe: Pick<ProjectRecipe, "technical_decisions">) {
  const defaults = [];

  if (recipe.technical_decisions.frontend) {
    defaults.push(`前端建议使用 ${recipe.technical_decisions.frontend}`);
  }
  if (recipe.technical_decisions.backend) {
    defaults.push(`后端建议使用 ${recipe.technical_decisions.backend}`);
  }
  if (recipe.technical_decisions.database) {
    defaults.push(`数据层建议使用 ${recipe.technical_decisions.database}`);
  }
  if (recipe.technical_decisions.repo_strategy) {
    defaults.push(`仓库策略采用 ${recipe.technical_decisions.repo_strategy}`);
  }

  return defaults;
}

function normalizeOpenDecisions(
  items: string[],
  technicalDecisions: Record<string, unknown>,
  repoLayout: Record<string, unknown>
) {
  return items.filter((item) => {
    if (readString(technicalDecisions.frontend) && item.includes("前端")) {
      return false;
    }
    if (readString(technicalDecisions.backend) && item.includes("后端")) {
      return false;
    }
    if (readString(technicalDecisions.database) && item.includes("数据库")) {
      return false;
    }
    if (readString(technicalDecisions.auth) && (item.includes("登录") || item.includes("鉴权"))) {
      return false;
    }
    if (readString(technicalDecisions.deployment) && item.includes("部署")) {
      return false;
    }
    if (
      (readString(technicalDecisions.repo_strategy) ||
        readStringArray(repoLayout.root_structure).length) &&
      item.includes("目录结构")
    ) {
      return false;
    }
    return true;
  });
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter(
        (item): item is string => typeof item === "string" && item.trim().length > 0
      )
    : [];
}

function readFeatureTitles(value: unknown) {
  return Array.isArray(value)
    ? value
        .map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) {
            return null;
          }
          const title = (item as Record<string, unknown>).title;
          return typeof title === "string" && title.trim().length > 0
            ? title.trim()
            : null;
        })
        .filter((item): item is string => Boolean(item))
    : [];
}
