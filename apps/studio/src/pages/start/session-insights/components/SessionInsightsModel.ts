import {
  CHAT_ACTION_KINDS,
  type ChatStage,
  type ChatStageMeta,
  type ProjectRecipe,
} from "@workflow/protocol";
import type { ChatMessageResponse } from "@/services/client";
import type { BlueprintDraft } from "../../artifacts/BlueprintReviewCard";

export type SessionInsightsData = {
  state: Record<string, unknown>;
  draft: string;
  stage: ChatStage;
  stageMeta: ChatStageMeta;
  lastResult: ChatMessageResponse | null;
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
  recipeConfirmationReply: string;
  loading: boolean;
  recipeLoading: boolean;
  restoring: boolean;
};

export type SessionInsightsActions = {
  onConfirmProjectCreation: () => void;
  onCancelProjectCreation: () => void;
  onContinueBlueprint: () => void;
  onEnterTechnicalConfirmation: () => void;
  onRequestProjectCreationConfirmation: () => void;
};

export type SessionInsightsPendingConfirmation = {
  title: string;
  message: string;
  projectName: string;
  targetDirectory: string;
  directoryLabel: string;
  missingItems: string[];
  suggestedReply: string;
};

export type SessionInsightsPriorityItem = {
  title: string;
  priority?: string;
  readiness?: string;
  reason: string;
  missingForStart: string[];
};

export type SessionInsightsAdvancedItem = {
  label: string;
  value: string;
};

export function buildSessionInsightsModel(input: SessionInsightsData) {
  const targetUsers = asStringArray(input.state.target_users);
  const problems = asStringArray(input.state.problems);
  const mvpHypothesis = asStringArray(input.state.mvp_hypothesis);
  const risks = asStringArray(input.state.risks);
  const openQuestions = asStringArray(input.state.open_questions);
  const currentThought =
    getStateString(input.state, "inferred_goal") || input.draft;
  const productShape = getStateString(input.state, "product_shape");
  const summary = getStateString(input.state, "summary");
  const maturity = normalizeCanvasScore(input.lastResult?.maturity);
  const clarity = normalizeCanvasScore(input.lastResult?.clarity);
  const recommendedActions = input.lastResult?.recommended_actions ?? [];
  const reasoningSummary = input.lastResult?.reasoning_summary?.trim() ?? "";
  const primaryRecommendedActionId =
    recommendedActions.find(
      (action: ChatMessageResponse["recommended_actions"][number]) =>
        action.enabled,
    )?.id ??
    recommendedActions[0]?.id;
  const pendingConfirmation = getPendingConfirmation(input.state);
  const pendingQuestions = (
    openQuestions.length
      ? openQuestions
      : [...(input.lastResult?.questions.critical ?? [])]
  ).slice(0, 2);
  const featurePrioritization = input.lastResult?.feature_prioritization;
  const prioritizedFeatures = featurePrioritization?.ranked_features ?? [];
  const confirmedFacts = [
    targetUsers.length ? `目标用户：${targetUsers.slice(0, 3).join("、")}` : "",
    problems.length ? `核心问题：${problems.slice(0, 3).join("、")}` : "",
    productShape ? `产品方向：${productShape}` : "",
    summary ? `当前共识：${summary}` : "",
    mvpHypothesis.length
      ? `MVP 重点：${mvpHypothesis.slice(0, 2).join("、")}`
      : "",
  ].filter(Boolean);
  const ideaDigestDetails = [
    ...(targetUsers.length ? [`目标用户：${targetUsers.join("、")}`] : []),
    ...(problems.length ? [`核心问题：${problems.slice(0, 3).join("、")}`] : []),
    ...(summary ? [`当前摘要：${summary}`] : []),
  ].slice(0, 3);
  const iterationPriorities = prioritizedFeatures
    .slice(0, 4)
    .map((item): SessionInsightsPriorityItem => ({
      title: item.title,
      priority: item.priority,
      readiness: item.readiness,
      reason: item.why_now,
      missingForStart: item.missing_for_start,
    }));
  const shouldUseReadinessAsRiskSignal = Boolean(
    input.blueprintInfo ||
      input.recipeInfo ||
      input.lastResult?.project_assessment ||
      (input.lastResult?.stage && input.lastResult.stage !== "explore"),
  );
  const riskSignals = dedupeStrings([
    ...risks,
    ...(input.lastResult?.project_assessment?.risks ?? []),
    ...(shouldUseReadinessAsRiskSignal
      ? input.stageMeta.readiness.missing_requirements.map(
          (item) => `当前还差：${item}`,
        )
      : []),
  ]).slice(0, 6);
  const advancedContext: SessionInsightsAdvancedItem[] = [
    { label: "Stage", value: input.lastResult?.stage ?? input.stage },
    {
      label: "Action",
      value: input.lastResult?.next_action ?? CHAT_ACTION_KINDS.CONTINUE_CHAT,
    },
    {
      label: "LLM",
      value: input.lastResult?.llm_source ?? "unknown",
    },
    {
      label: "Blueprint ID",
      value: input.blueprintInfo?.id ?? "未生成",
    },
  ];

  return {
    maturity,
    clarity,
    currentThought,
    productShape,
    summary,
    mvpHypothesis,
    risks: riskSignals,
    recommendedActions,
    reasoningSummary,
    primaryRecommendedActionId,
    pendingConfirmation,
    pendingQuestions,
    confirmedFacts,
    ideaDigestDetails,
    iterationPriorities,
    advancedContext,
  };
}

export function getPendingConfirmation(
  state: Record<string, unknown>,
): SessionInsightsPendingConfirmation | null {
  const pending = state.pending_action;
  if (!pending || typeof pending !== "object" || Array.isArray(pending)) {
    return null;
  }

  const record = pending as Record<string, unknown>;
  if (record.kind !== CHAT_ACTION_KINDS.CREATE_PROJECT) {
    return null;
  }

  const context =
    record.context && typeof record.context === "object" && !Array.isArray(record.context)
      ? (record.context as Record<string, unknown>)
      : {};

  const missingItems = asStringArray(context.missing_items);

  return {
    title:
      typeof record.title === "string" && record.title.trim()
        ? record.title.trim()
        : "待确认项目创建",
    message:
      typeof record.message === "string" && record.message.trim()
        ? record.message.trim()
        : "当前对话已经收集到足够信息，确认后会开始创建项目。",
    projectName:
      typeof context.project_name === "string" ? context.project_name.trim() : "",
    targetDirectory:
      typeof context.target_directory === "string"
        ? context.target_directory.trim()
        : "",
    directoryLabel:
      typeof context.directory_label === "string" && context.directory_label.trim()
        ? context.directory_label.trim()
        : "目标目录",
    missingItems,
    suggestedReply:
      typeof context.suggested_reply === "string" && context.suggested_reply.trim()
        ? context.suggested_reply.trim()
        : missingItems.length
          ? `请先补充${missingItems.join("、")}`
          : "确认创建项目",
  };
}

export function getRecommendedActionPayloadLines(
  payload: Record<string, unknown> | undefined,
) {
  if (!payload) return [];

  const lines: string[] = [];
  const projectName =
    typeof payload.project_name === "string" ? payload.project_name.trim() : "";
  const focusTopic =
    typeof payload.focus_topic === "string" ? payload.focus_topic.trim() : "";
  const expectedOutcome =
    typeof payload.expected_outcome === "string"
      ? payload.expected_outcome.trim()
      : "";
  const pendingSignals = Array.isArray(payload.pending_signals)
    ? payload.pending_signals
        .filter(
          (item): item is string =>
            typeof item === "string" && item.trim().length > 0,
        )
        .slice(0, 3)
    : [];

  if (projectName) lines.push(`项目：${projectName}`);
  if (focusTopic) lines.push(`聚焦：${focusTopic}`);
  if (expectedOutcome) lines.push(`目标：${expectedOutcome}`);
  if (pendingSignals.length) lines.push(`待补齐：${pendingSignals.join("、")}`);

  return lines.slice(0, 3);
}

function asStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );
}

function dedupeStrings(items: string[]) {
  return items.filter((item, index, array) => array.indexOf(item) === index);
}

function getStateString(state: Record<string, unknown>, key: string) {
  const value = state[key];
  return typeof value === "string" ? value : "";
}

function normalizeCanvasScore(value: number | undefined) {
  const raw = typeof value === "number" ? value : 0;
  const scaled = raw <= 10 ? raw * 10 : raw;
  return Math.max(0, Math.min(100, Math.round(scaled)));
}
