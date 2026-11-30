/**
 * delegation 编排入口：
 * 负责消费 delegation_intents，并把最小 delegation 计划同步回 state。
 */
import type {
  ChatConversationStage,
  ChatDelegationIntent,
  ChatSession,
  ChatProjectMode,
} from "@workflow/protocol";
import { extractAgentResults } from "./agent-results";
import { executeDelegation } from "./delegation-executor";
import { withDelegationExecutionState } from "./delegation-state";
import { resolveDelegationExecution } from "./delegation-router";

export async function orchestrateDelegation<T extends Record<string, unknown>>(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: T;
  messages: Array<{ role: string; content: string }>;
  projectMode: ChatProjectMode;
  conversationStage: ChatConversationStage;
  delegationIntents: ChatDelegationIntent[];
  onExecutionPlanned?: (
    execution: Awaited<ReturnType<typeof resolveDelegationExecution>>
  ) => void;
  onExecutionStarted?: (
    execution: Awaited<ReturnType<typeof resolveDelegationExecution>>
  ) => void;
  onExecutionCompleted?: (execution: Awaited<ReturnType<typeof executeDelegation>>["execution"]) => void;
}) {
  const plannedExecution = resolveDelegationExecution({
    projectMode: input.projectMode,
    conversationStage: input.conversationStage,
    delegationIntents: input.delegationIntents,
  });
  input.onExecutionPlanned?.(plannedExecution);
  if (plannedExecution.status === "planned") {
    input.onExecutionStarted?.(plannedExecution);
  }
  const executed = await executeDelegation({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    userInput: input.userInput,
    session: input.session,
    state: input.state,
    messages: input.messages,
    execution: plannedExecution,
  });
  input.onExecutionCompleted?.(executed.execution);
  const nextState = withDelegationExecutionState(executed.nextState, executed.execution);

  return {
    execution: executed.execution,
    nextState,
    agentResults: extractAgentResults(executed.execution),
  };
}
