/**
 * delegation 编排类型：
 * 负责定义 server 侧最小 delegation 消费结果。
 */
import type {
  ChatAgentResult,
  ChatConversationStage,
  ChatDelegationIntent,
  ChatProjectMode,
} from "@workflow/protocol";
import type { ChatOrchestrationNode } from "../router/resolve-next-node";

export const CHAT_DELEGATION_EXECUTION_STATUSES = {
  IDLE: "idle",
  PLANNED: "planned",
  PENDING_CONFIRMATION: "pending_confirmation",
  SKIPPED: "skipped",
} as const;

export type ChatDelegationExecutionStatus =
  (typeof CHAT_DELEGATION_EXECUTION_STATUSES)[keyof typeof CHAT_DELEGATION_EXECUTION_STATUSES];

export type ChatDelegationExecution = {
  status: ChatDelegationExecutionStatus;
  node: ChatOrchestrationNode;
  reason: string;
  project_mode: ChatProjectMode;
  conversation_stage: ChatConversationStage;
  active_intent?: ChatDelegationIntent;
  skipped_intents: ChatDelegationIntent[];
  execution_result?: ChatAgentResult;
};
