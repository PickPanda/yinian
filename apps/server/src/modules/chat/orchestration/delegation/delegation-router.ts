/**
 * delegation 路由层：
 * 负责从 Main Agent 给出的 intents 中选择当前最小可执行计划。
 */
import type {
  ChatConversationStage,
  ChatDelegationIntent,
  ChatProjectMode,
} from "@workflow/protocol";
import { resolveNextNode } from "../router";
import {
  CHAT_DELEGATION_EXECUTION_STATUSES,
  type ChatDelegationExecution,
} from "./delegation-types";

export function resolveDelegationExecution(input: {
  projectMode: ChatProjectMode;
  conversationStage: ChatConversationStage;
  delegationIntents: ChatDelegationIntent[];
}): ChatDelegationExecution {
  const intents = input.delegationIntents.filter(isUsableDelegationIntent);

  if (intents.length === 0) {
    const nextNode = resolveNextNode({
      projectMode: input.projectMode,
      conversationStage: input.conversationStage,
    });

    return {
      status: CHAT_DELEGATION_EXECUTION_STATUSES.IDLE,
      node: nextNode.node,
      reason: "当前没有可执行的 delegation_intents，继续走主对话链路",
      project_mode: input.projectMode,
      conversation_stage: input.conversationStage,
      skipped_intents: [],
    };
  }

  const activeIntent = intents[0];
  if (!activeIntent) {
    const nextNode = resolveNextNode({
      projectMode: input.projectMode,
      conversationStage: input.conversationStage,
    });

    return {
      status: CHAT_DELEGATION_EXECUTION_STATUSES.IDLE,
      node: nextNode.node,
      reason: "当前没有可执行的 delegation_intents，继续走主对话链路",
      project_mode: input.projectMode,
      conversation_stage: input.conversationStage,
      skipped_intents: [],
    };
  }

  const skippedIntents = intents.slice(1);
  const nextNode = resolveNextNode({
    projectMode: input.projectMode,
    conversationStage: input.conversationStage,
    delegationIntent: activeIntent,
  });

  if (activeIntent.confirm_required) {
    return {
      status: CHAT_DELEGATION_EXECUTION_STATUSES.PENDING_CONFIRMATION,
      node: nextNode.node,
      reason: "当前 delegation 需要用户确认，先记录待确认计划",
      project_mode: input.projectMode,
      conversation_stage: input.conversationStage,
      active_intent: activeIntent,
      skipped_intents: skippedIntents,
    };
  }

  return {
    status: CHAT_DELEGATION_EXECUTION_STATUSES.PLANNED,
    node: nextNode.node,
    reason:
      skippedIntents.length > 0
        ? "当前仅支持串行 delegation，已选择第一个 intent 进入计划"
        : "当前 delegation 已进入最小可执行计划",
    project_mode: input.projectMode,
    conversation_stage: input.conversationStage,
    active_intent: activeIntent,
    skipped_intents: skippedIntents,
  };
}

function isUsableDelegationIntent(intent: ChatDelegationIntent) {
  return intent.goal.trim().length > 0 && intent.reason.trim().length > 0;
}
