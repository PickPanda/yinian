import type { ProjectDetailResponse } from "@/services/client";
import type { ChatStage, ProjectRecipe } from "@workflow/protocol";
import type { BlueprintDraft } from "../artifacts/BlueprintReviewCard";
import type { ConversationMessage } from "../conversation/utils/conversation";
import { getDefaultStageMeta } from "./defaultStageMeta";
import {
  asFeatureTitles,
  asStringArray,
  hasNonEmptyRecord,
  hasNonEmptyString,
  hasRecord,
  hasRootStructure,
} from "./startState";

export function isTechAlignmentStage(stage: ChatStage | undefined) {
  return (
    stage === "tech_alignment" ||
    stage === "project_ready" ||
    stage === "project_created"
  );
}

export function hasCurrentChatProject(input: {
  state: Record<string, unknown>;
  messages: ConversationMessage[];
  lastResult: { stage?: ChatStage } | null;
}) {
  if (
    typeof input.state.project_id === "string" &&
    input.state.project_id.trim()
  ) {
    return true;
  }

  if (input.messages.some((message) => Boolean(message.project))) {
    return true;
  }

  return input.lastResult?.stage === "project_created";
}

export function buildProjectStoreSnapshot(input: {
  id: string;
  name: string;
  root: string;
  workflowRoot?: string;
}): ProjectDetailResponse {
  const timestamp = new Date().toISOString();

  return {
    id: input.id,
    name: input.name,
    root: input.root,
    workflowRoot: input.workflowRoot ?? "",
    workflowVersion: "1",
    status: "active",
    source: {},
    current_stage: "spec",
    priority: "P0",
    progress: 0,
    summary: "",
    goals: [],
    feature_count: {
      active: 0,
      total: 0,
      done: 0,
      waiting: 0,
    },
    next_move: "",
    created_at: timestamp,
    updated_at: timestamp,
    scaffold: null,
  };
}

export function buildLiveReadiness(input: {
  state: Record<string, unknown>;
  blueprintInfo: {
    id: string;
    markdown: string;
    json: string;
    blueprint: BlueprintDraft;
  } | null;
  recipeInfo: {
    recipe: ProjectRecipe;
    json: string;
    markdown: string;
  } | null;
}) {
  const state = input.state;
  const technicalDecisions = hasRecord(state.technical_decisions)
    ? (state.technical_decisions as Record<string, unknown>)
    : {};
  const repoLayout = hasRecord(state.repo_layout)
    ? (state.repo_layout as Record<string, unknown>)
    : {};

  const blueprintMissing = input.blueprintInfo
    ? []
    : [
        ...(hasNonEmptyString(state.project_name) ? [] : ["项目名"]),
        ...(asStringArray(state.target_users).length ? [] : ["目标用户"]),
        ...(asStringArray(state.problems).length ? [] : ["核心问题"]),
        ...(asStringArray(state.mvp_hypothesis).length ? [] : ["MVP 范围"]),
        ...(asFeatureTitles(state.feature_candidates).length
          ? []
          : ["Feature 初稿"]),
      ];

  const recipeMissing = input.recipeInfo
    ? []
    : [
        ...(hasNonEmptyString(technicalDecisions.frontend) ? [] : ["前端方案"]),
        ...(hasNonEmptyString(technicalDecisions.backend)
          ? []
          : ["服务端方案"]),
        ...(hasNonEmptyString(technicalDecisions.database)
          ? []
          : ["数据库方案"]),
        ...(hasNonEmptyString(technicalDecisions.auth) ? [] : ["鉴权方案"]),
        ...(hasNonEmptyString(technicalDecisions.deployment)
          ? []
          : ["部署策略"]),
        ...(hasNonEmptyString(technicalDecisions.repo_strategy)
          ? []
          : ["Repo 策略"]),
        ...(hasRecord(repoLayout) ? [] : ["目录结构"]),
      ];

  return {
    blueprint_ready: blueprintMissing.length === 0,
    recipe_ready: recipeMissing.length === 0,
    project_ready: blueprintMissing.length === 0 && recipeMissing.length === 0,
    blueprint_missing: blueprintMissing,
    recipe_missing: recipeMissing,
    missing_requirements: [...blueprintMissing, ...recipeMissing],
  };
}

export function deriveLiveStage(input: {
  state: Record<string, unknown>;
  readiness: ReturnType<typeof buildLiveReadiness>;
  blueprintInfo: {
    id: string;
    markdown: string;
    json: string;
    blueprint: BlueprintDraft;
  } | null;
  recipeInfo: {
    recipe: ProjectRecipe;
    json: string;
    markdown: string;
  } | null;
  hasCreatedProject: boolean;
}) {
  if (input.hasCreatedProject) {
    return "project_created" as const;
  }

  if (input.readiness.project_ready) {
    return "project_ready" as const;
  }

  if (
    input.recipeInfo ||
    hasNonEmptyRecord(input.state.technical_decisions) ||
    hasRootStructure(input.state.repo_layout)
  ) {
    return "tech_alignment" as const;
  }

  if (
    input.blueprintInfo ||
    asStringArray(input.state.target_users).length > 0 ||
    asStringArray(input.state.problems).length > 0 ||
    asFeatureTitles(input.state.feature_candidates).length > 0 ||
    hasNonEmptyString(input.state.inferred_goal)
  ) {
    return "blueprint" as const;
  }

  return "explore" as const;
}

export function buildLiveStageMeta(input: {
  stage: ChatStage;
  readiness: ReturnType<typeof buildLiveReadiness>;
}) {
  const fallback = getDefaultStageMeta(input.stage);

  if (input.stage === "blueprint") {
    return {
      ...fallback,
      pending_signals: input.readiness.blueprint_missing.slice(0, 3),
      next_step: input.readiness.blueprint_missing.length
        ? `继续确认：${input.readiness.blueprint_missing.slice(0, 3).join("、")}。`
        : "Blueprint 条件已基本齐备，可以继续进入技术选型确认。",
      readiness: input.readiness,
    };
  }

  if (input.stage === "tech_alignment") {
    return {
      ...fallback,
      pending_signals: input.readiness.recipe_missing.slice(0, 3),
      next_step: input.readiness.recipe_missing.length
        ? `继续确认：${input.readiness.recipe_missing.slice(0, 3).join("、")}。`
        : "工程决策已基本齐备，可以进入创建项目前的最后确认。",
      readiness: input.readiness,
    };
  }

  if (input.stage === "project_ready") {
    return {
      ...fallback,
      pending_signals: input.readiness.missing_requirements,
      next_step: input.readiness.missing_requirements.length
        ? `补齐最后缺失项：${input.readiness.missing_requirements
            .slice(0, 3)
            .join("、")}。`
        : "当前已满足创建项目条件，可以直接开始创建项目。",
      readiness: input.readiness,
    };
  }

  if (input.stage === "project_created") {
    return {
      ...fallback,
      pending_signals: [],
      readiness: input.readiness,
    };
  }

  return {
    ...fallback,
    pending_signals: input.readiness.blueprint_missing.slice(0, 3),
    next_step: input.readiness.blueprint_missing.length
      ? `继续确认：${input.readiness.blueprint_missing.slice(0, 3).join("、")}。`
      : fallback.next_step,
    readiness: input.readiness,
  };
}
