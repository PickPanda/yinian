import {
  CHAT_ACTION_KINDS,
  ChatStageSchema,
  type ChatNextAction,
  type ChatSession,
  type ChatStage,
} from "@workflow/protocol";
import {
  getFeatureArrayLength,
  getStringArrayLength,
  hasNonEmptyString,
  hasReadableProjectName,
  hasRecord,
  hasVerifiedProject,
} from "./state-signals";

const LEGACY_STAGE_MAP: Record<string, ChatStage> = {
  explore: "explore",
  shape: "blueprint",
  review: "blueprint",
  blueprint_ready: "blueprint",
  execution: "project_ready",
};

const STAGE_ORDER: Record<ChatStage, number> = {
  explore: 0,
  blueprint: 1,
  tech_alignment: 2,
  project_ready: 3,
  project_created: 4,
};

export type ChatReadiness = {
  blueprint_ready: boolean;
  recipe_ready: boolean;
  project_ready: boolean;
  blueprint_missing: string[];
  recipe_missing: string[];
  missing_requirements: string[];
};

export function normalizeChatStage(
  value: unknown,
  fallback: ChatStage = "explore"
): ChatStage {
  if (typeof value !== "string" || !value.trim()) {
    return fallback;
  }

  const normalized = LEGACY_STAGE_MAP[value] ?? value;
  const parsed = ChatStageSchema.safeParse(normalized);
  return parsed.success ? parsed.data : fallback;
}

export function resolveConversationStage(input: {
  requestedStage?: unknown;
  session?: Pick<ChatSession, "stage">;
  currentState?: Record<string, unknown>;
  nextAction?: ChatNextAction | string;
}) {
  const hasExplicitRequestedStage =
    input.requestedStage !== undefined &&
    input.requestedStage !== null &&
    (typeof input.requestedStage !== "string" || input.requestedStage.trim().length > 0);

  const requestedStage = capProjectCreatedStage(
    normalizeChatStage(input.requestedStage, "explore"),
    input.currentState
  );
  const sessionStage = capProjectCreatedStage(
    normalizeChatStage(input.session?.stage, "explore"),
    input.currentState
  );
  const inferredStage = inferStageFromSignals({
    currentState: input.currentState,
    nextAction: input.nextAction,
  });

  if (hasExplicitRequestedStage) {
    return requestedStage;
  }

  if (STAGE_ORDER[inferredStage] >= STAGE_ORDER[sessionStage]) {
    return inferredStage;
  }

  return sessionStage;
}

export function buildChatReadiness(state: Record<string, unknown>): ChatReadiness {
  const blueprintMissing = getBlueprintMissingRequirements(state);
  const recipeMissing = getRecipeMissingRequirements(state);
  const blueprintReady = blueprintMissing.length === 0;
  const recipeReady = recipeMissing.length === 0;

  return {
    blueprint_ready: blueprintReady,
    recipe_ready: recipeReady,
    project_ready: blueprintReady && recipeReady,
    blueprint_missing: blueprintMissing,
    recipe_missing: recipeMissing,
    missing_requirements: [...blueprintMissing, ...recipeMissing],
  };
}

function capProjectCreatedStage(
  stage: ChatStage,
  currentState?: Record<string, unknown>
) {
  if (stage !== "project_created") {
    return stage;
  }

  return hasVerifiedProject(currentState) ? stage : "project_ready";
}

function resolveStageFromSignals(input: {
  currentState?: Record<string, unknown>;
  nextAction?: ChatNextAction | string;
}) {
  const state = input.currentState ?? {};
  const nextAction = input.nextAction;
  const readiness = buildChatReadiness(state);
  const hasVerifiedProjectSignal = hasVerifiedProject(state);
  const recipeSignalSources = getRecipeSignalSources(state);
  const blueprintSignalBreakdown = getBlueprintSignalBreakdown(state);
  const blueprintSignalScore = Object.values(blueprintSignalBreakdown).reduce(
    (sum, value) => sum + value,
    0
  );
  const hasBlueprintSignal = blueprintSignalScore >= 3;
  const signals = {
    has_verified_project: hasVerifiedProjectSignal,
    create_project_requested: nextAction === CHAT_ACTION_KINDS.CREATE_PROJECT,
    project_ready_by_readiness: readiness.project_ready,
    has_recipe_signals: recipeSignalSources.length > 0,
    recipe_signal_sources: recipeSignalSources,
    has_blueprint_signals:
      nextAction === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT || hasBlueprintSignal,
    blueprint_signal_score: blueprintSignalScore,
    blueprint_signal_breakdown: blueprintSignalBreakdown,
  };

  if (signals.has_verified_project) {
    return {
      stage: "project_created" as const,
      signals,
    };
  }

  if (signals.create_project_requested || signals.project_ready_by_readiness) {
    return {
      stage: "project_ready" as const,
      signals,
    };
  }

  if (signals.has_recipe_signals) {
    return {
      stage: "tech_alignment" as const,
      signals,
    };
  }

  if (signals.has_blueprint_signals) {
    return {
      stage: "blueprint" as const,
      signals,
    };
  }

  return {
    stage: "explore" as const,
    signals,
  };
}

function inferStageFromSignals(input: {
  currentState?: Record<string, unknown>;
  nextAction?: ChatNextAction | string;
}): ChatStage {
  return resolveStageFromSignals(input).stage;
}

function getBlueprintSignalBreakdown(state: Record<string, unknown>) {
  return {
    target_users: getStringArrayLength(state.target_users),
    problems: getStringArrayLength(state.problems),
    mvp_hypothesis: getStringArrayLength(state.mvp_hypothesis),
    feature_candidates: getFeatureArrayLength(state.feature_candidates),
    inferred_goal: hasNonEmptyString(state.inferred_goal) ? 1 : 0,
  };
}

function getRecipeSignalSources(state: Record<string, unknown>) {
  const technicalDecisions = hasRecord(state.technical_decisions)
    ? (state.technical_decisions as Record<string, unknown>)
    : undefined;
  const repoLayout = hasRecord(state.repo_layout)
    ? (state.repo_layout as Record<string, unknown>)
    : undefined;

  return [
    ...(technicalDecisions && Object.keys(technicalDecisions).length > 0
      ? ["technical_decisions"]
      : []),
    ...(repoLayout &&
    Array.isArray(repoLayout.root_structure) &&
    repoLayout.root_structure.length > 0
      ? ["repo_layout"]
      : []),
    ...(hasRecord(state.ui_rules) ? ["ui_rules"] : []),
    ...(hasRecord(state.product_scope) ? ["product_scope"] : []),
    ...(Array.isArray(state.open_decisions) ? ["open_decisions"] : []),
  ];
}

function getBlueprintMissingRequirements(state: Record<string, unknown>) {
  return [
    ...(hasReadableProjectName(state) ? [] : ["项目名"]),
    ...(getStringArrayLength(state.target_users) ? [] : ["目标用户"]),
    ...(getStringArrayLength(state.problems) ? [] : ["核心问题"]),
    ...(getStringArrayLength(state.mvp_hypothesis) ? [] : ["MVP 范围"]),
    ...(getFeatureArrayLength(state.feature_candidates) ? [] : ["Feature 初稿"]),
  ];
}

function getRecipeMissingRequirements(state: Record<string, unknown>) {
  const decisions = hasRecord(state.technical_decisions)
    ? state.technical_decisions
    : {};
  const repoLayout = hasRecord(state.repo_layout) ? state.repo_layout : {};

  return [
    ...(hasNonEmptyString((decisions as Record<string, unknown>).frontend)
      ? []
      : ["前端方案"]),
    ...(hasNonEmptyString((decisions as Record<string, unknown>).backend)
      ? []
      : ["服务端方案"]),
    ...(hasNonEmptyString((decisions as Record<string, unknown>).database)
      ? []
      : ["数据库方案"]),
    ...(hasNonEmptyString((decisions as Record<string, unknown>).auth)
      ? []
      : ["鉴权方案"]),
    ...(hasNonEmptyString((decisions as Record<string, unknown>).deployment)
      ? []
      : ["部署策略"]),
    ...(hasNonEmptyString((decisions as Record<string, unknown>).repo_strategy)
      ? []
      : ["Repo 策略"]),
    ...(Array.isArray((repoLayout as Record<string, unknown>).root_structure) &&
    ((repoLayout as Record<string, unknown>).root_structure as unknown[]).length > 0
      ? []
      : ["目录结构"]),
  ];
}
