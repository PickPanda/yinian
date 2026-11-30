/**
 * chat reasoner 输出整形层：
 * 将 engine 返回的结构化结果收口为 chat 模块内部使用的推理产物。
 */
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  type ChatTurnResult,
} from "@workflow/protocol";
import type { ChatReasonerOutput } from "./actions/action-types";

export function buildChatReasonerOutput(
  result: Pick<
    ChatTurnResult,
    | "interaction_mode"
    | "feature_intent_type"
    | "reasoning_summary"
    | "recommended_actions"
    | "next_action"
  >
): ChatReasonerOutput {
  const recommendedActions = ensureExecutableRecommendedActions(result);

  return {
    interaction_mode: result.interaction_mode,
    feature_intent_type: result.feature_intent_type,
    reasoning_summary:
      typeof result.reasoning_summary === "string" &&
      result.reasoning_summary.trim().length > 0
        ? result.reasoning_summary.trim()
        : undefined,
    recommended_actions: recommendedActions,
  };
}

function ensureExecutableRecommendedActions(
  result: Pick<
    ChatTurnResult,
    "interaction_mode" | "feature_intent_type" | "recommended_actions" | "next_action"
  >
) {
  const actions = Array.isArray(result.recommended_actions)
    ? result.recommended_actions
    : [];
  const actionKind = resolveExecutableNextAction(result.next_action);
  const featureIntentFilteredActions = filterRecommendedActionsByFeatureIntentType({
    featureIntentType: result.feature_intent_type,
    actions,
  });
  const normalizedActions = ensureFeatureIntentRecommendedActions({
    featureIntentType: result.feature_intent_type,
    actions: featureIntentFilteredActions,
  });

  if (result.interaction_mode !== "action_requested" || !actionKind) {
    return normalizedActions;
  }

  if (normalizedActions.some((action) => action.kind === actionKind)) {
    return normalizedActions;
  }

  const synthetic = buildSyntheticAction(actionKind);
  const allowSynthetic = shouldAllowSyntheticAction({
    featureIntentType: result.feature_intent_type,
    actionKind,
  });

  return allowSynthetic
    ? [synthetic, ...normalizedActions].slice(0, 3)
    : normalizedActions;
}

function resolveExecutableNextAction(nextAction: ChatTurnResult["next_action"]) {
  if (
    nextAction === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT ||
    nextAction === CHAT_ACTION_KINDS.CREATE_PROJECT ||
    nextAction === CHAT_ACTION_KINDS.CREATE_FEATURE
  ) {
    return nextAction;
  }

  return undefined;
}

function buildSyntheticAction(
  kind:
    | typeof CHAT_ACTION_KINDS.GENERATE_BLUEPRINT
    | typeof CHAT_ACTION_KINDS.CREATE_PROJECT
    | typeof CHAT_ACTION_KINDS.CREATE_FEATURE
) {
  if (kind === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT) {
    return {
      kind,
      title: "生成 Blueprint 草案",
      priority: "p0" as const,
      reason: "当前已经明确要先固化方案。",
    };
  }

  if (kind === CHAT_ACTION_KINDS.CREATE_PROJECT) {
    return {
      kind,
      title: "创建项目",
      priority: "p0" as const,
      reason: "当前已经明确要求开始创建项目。",
    };
  }

  return {
    kind,
    title: "提交候选 Features",
    priority: "p0" as const,
    reason: "当前已经明确要求提交候选 Features。",
  };
}

function buildSyntheticReadFeatureAction() {
  return {
    kind: CHAT_ACTION_KINDS.READ_FEATURE_LIST,
    title: "读取当前 Features",
    priority: "p0" as const,
    reason: "当前已经明确要求读取真实 Feature 列表并检查重点或重复项。",
  };
}

function filterRecommendedActionsByFeatureIntentType(input: {
  featureIntentType: ChatTurnResult["feature_intent_type"];
  actions: ChatTurnResult["recommended_actions"];
}) {
  if (input.featureIntentType === CHAT_FEATURE_INTENT_TYPES.GOVERN) {
    return input.actions.filter((action) => !isFeatureExecutorAction(action.kind));
  }

  if (input.featureIntentType === CHAT_FEATURE_INTENT_TYPES.READ) {
    return input.actions.filter(
      (action) =>
        !isFeatureExecutorAction(action.kind) ||
        action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
    );
  }

  if (input.featureIntentType === CHAT_FEATURE_INTENT_TYPES.EXECUTE) {
    return input.actions.filter(
      (action) =>
        !isFeatureExecutorAction(action.kind) ||
        action.kind !== CHAT_ACTION_KINDS.READ_FEATURE_LIST
    );
  }

  return input.actions;
}

function shouldAllowSyntheticAction(input: {
  featureIntentType: ChatTurnResult["feature_intent_type"];
  actionKind:
    | typeof CHAT_ACTION_KINDS.GENERATE_BLUEPRINT
    | typeof CHAT_ACTION_KINDS.CREATE_PROJECT
    | typeof CHAT_ACTION_KINDS.CREATE_FEATURE;
}) {
  if (input.actionKind !== CHAT_ACTION_KINDS.CREATE_FEATURE) {
    return true;
  }

  return input.featureIntentType === CHAT_FEATURE_INTENT_TYPES.EXECUTE;
}

function ensureFeatureIntentRecommendedActions(input: {
  featureIntentType: ChatTurnResult["feature_intent_type"];
  actions: ChatTurnResult["recommended_actions"];
}) {
  if (input.featureIntentType !== CHAT_FEATURE_INTENT_TYPES.READ) {
    return input.actions;
  }

  if (
    input.actions.some(
      (action) => action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
    )
  ) {
    return input.actions;
  }

  return [buildSyntheticReadFeatureAction(), ...input.actions].slice(0, 3);
}

function isFeatureExecutorAction(kind: ChatTurnResult["recommended_actions"][number]["kind"]) {
  return (
    kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST ||
    kind === CHAT_ACTION_KINDS.CREATE_FEATURE ||
    kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE ||
    kind === CHAT_ACTION_KINDS.UPDATE_FEATURE
  );
}
