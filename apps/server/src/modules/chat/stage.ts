/**
 * 对话阶段推导层：
 * 负责根据当前 state 与 meta 解析阶段和阶段元信息。
 */
import {
  buildChatStageMeta,
  normalizeChatStage,
  resolveConversationStage,
} from "@workflow/engine";

type StageInput = {
  meta?: Record<string, unknown>;
  state: Record<string, unknown>;
  fallbackStage: string;
  fallbackNextAction?: string;
};

export function resolveStage(input: StageInput) {
  return resolveConversationStage({
    requestedStage:
      typeof input.meta?.stage === "string" ? input.meta.stage : input.fallbackStage,
    session: {
      stage: normalizeChatStage(input.fallbackStage),
    },
    currentState: input.state,
    nextAction:
      typeof input.meta?.next_action === "string"
        ? input.meta.next_action
        : input.fallbackNextAction,
  });
}

export function resolveStageMeta(input: StageInput) {
  const stage = resolveStage(input);

  return buildChatStageMeta({
    stage,
    currentState: input.state,
    nextAction:
      typeof input.meta?.next_action === "string"
        ? input.meta.next_action
        : input.fallbackNextAction,
  });
}
