/**
 * 编排下一节点解析：
 * 负责把当前 delegation intent 映射到服务端编排节点。
 */
import type {
  ChatConversationStage,
  ChatDelegationIntent,
  ChatProjectMode,
  ChatSubAgentKind,
} from "@workflow/protocol";

export const CHAT_ORCHESTRATION_NODE_VALUES = [
  "main_chat",
  "product_agent",
  "roundtable_agent",
  "architecture_agent",
  "engineering_agent",
  "feature_agent",
  "project_agent",
] as const;

export type ChatOrchestrationNode =
  (typeof CHAT_ORCHESTRATION_NODE_VALUES)[number];

export function resolveNextNode(input: {
  projectMode: ChatProjectMode;
  conversationStage: ChatConversationStage;
  delegationIntent?: ChatDelegationIntent;
}) {
  if (!input.delegationIntent) {
    return {
      node: "main_chat" as const,
      reason: `当前处于 ${input.projectMode}/${input.conversationStage}，继续走主对话链路`,
    };
  }

  return {
    node: mapAgentToNode(input.delegationIntent.agent),
    reason: `当前处于 ${input.projectMode}/${input.conversationStage}，委托给 ${input.delegationIntent.agent} 节点`,
  };
}

function mapAgentToNode(agent: ChatSubAgentKind): ChatOrchestrationNode {
  switch (agent) {
    case "product":
      return "product_agent";
    case "roundtable":
      return "roundtable_agent";
    case "architecture":
      return "architecture_agent";
    case "engineering":
      return "engineering_agent";
    case "feature":
      return "feature_agent";
    case "project":
      return "project_agent";
  }
}
