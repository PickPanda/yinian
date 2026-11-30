/**
 * delegation 状态同步：
 * 负责把 server 侧 delegation 计划回写到 chat state。
 */
import type { ChatDelegationIntent } from "@workflow/protocol";
import { extractAgentResults, withAgentResults } from "./agent-results";
import type { ChatDelegationExecution } from "./delegation-types";

export function withDelegationExecutionState<T extends Record<string, unknown>>(
  state: T,
  execution: ChatDelegationExecution
): T {
  const nextState = {
    ...state,
    delegation_state: buildDelegationStateRecord(execution),
  };

  return withAgentResults(nextState, extractAgentResults(execution));
}

function buildDelegationStateRecord(execution: ChatDelegationExecution) {
  return {
    status: execution.status,
    node: execution.node,
    reason: execution.reason,
    project_mode: execution.project_mode,
    conversation_stage: execution.conversation_stage,
    active_intent: normalizeIntent(execution.active_intent),
    skipped_intents: execution.skipped_intents.map(normalizeIntent).filter(Boolean),
    execution_result: execution.execution_result,
    updated_at: new Date().toISOString(),
  };
}

function normalizeIntent(intent?: ChatDelegationIntent) {
  if (!intent) {
    return undefined;
  }

  return {
    agent: intent.agent,
    goal: intent.goal,
    reason: intent.reason,
    input_scope: intent.input_scope,
    expected_outputs: intent.expected_outputs,
    confirm_required: intent.confirm_required,
    payload: intent.payload,
  };
}
