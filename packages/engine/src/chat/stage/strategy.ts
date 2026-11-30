import { CHAT_ACTION_KINDS, type ChatTurnResult, type ChatStage } from "@workflow/protocol";
import {
  getStageAvoidLine,
  getStageStrategyLine,
} from "./guidance";
import { buildChatStageMeta, formatPendingSignalsText } from "./meta";
import { buildChatReadiness } from "./rules";

export function buildStagePromptGuidance(input: {
  stage: ChatStage;
  currentState?: Record<string, unknown>;
}) {
  const stageMeta = buildChatStageMeta({
    stage: input.stage,
    currentState: input.currentState,
  });

  return [
    `当前阶段：${stageMeta.stage}`,
    `阶段标签：${stageMeta.label}`,
    `阶段目标：${stageMeta.objective}`,
    `下一步建议：${stageMeta.next_step}`,
    `待补齐信号：${formatPendingSignalsText(stageMeta.pending_signals)}`,
    `阶段策略：${getStageStrategyLine(stageMeta.stage)}`,
    `当前阶段不要做的事：${getStageAvoidLine(stageMeta.stage)}`,
  ].join("\n");
}

export function applyStageStrategyToResult(input: {
  result: ChatTurnResult;
  currentState?: Record<string, unknown>;
}): ChatTurnResult {
  const currentState = input.currentState ?? {};
  const nextAction = normalizeStageNextAction(
    input.result.next_action,
    currentState
  );
  const stageMeta = buildChatStageMeta({
    stage: input.result.stage,
    currentState,
    nextAction,
  });

  return {
    ...input.result,
    stage_meta: stageMeta,
    questions: input.result.questions,
    next_action: nextAction,
    action_buttons: buildReasonedActionButtons(input.result.recommended_actions),
  };
}

function normalizeStageNextAction(
  nextAction: ChatTurnResult["next_action"],
  currentState: Record<string, unknown>
) {
  const readiness = buildChatReadiness(currentState);

  if (nextAction === CHAT_ACTION_KINDS.CREATE_PROJECT) {
    return readiness.project_ready ? nextAction : CHAT_ACTION_KINDS.CONTINUE_CHAT;
  }

  if (nextAction === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT) {
    return nextAction;
  }

  return nextAction ?? CHAT_ACTION_KINDS.CONTINUE_CHAT;
}

function buildReasonedActionButtons(
  recommendedActions: ChatTurnResult["recommended_actions"]
) {
  if (!recommendedActions.length) {
    return [];
  }

  return recommendedActions.slice(0, 3).map((action, index) => ({
    id: `${action.kind}-${index + 1}`,
    label: action.title,
    action: action.kind,
    primary: action.priority === "p0" || index === 0,
  }));
}
