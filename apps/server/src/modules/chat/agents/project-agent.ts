/**
 * project agent 适配层：
 * 负责消费 runtime / adoption / governance 事实，输出项目推进判断。
 */
import { runProjectAgent } from "@workflow/engine";
import type { ChatDelegationIntent, ChatSession } from "@workflow/protocol";
import { readRecord } from "../../../shared/value-readers";
import { applyProjectAgentOperationPlan } from "./project-agent-plan";

export async function executeProjectAgentDelegation(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: Record<string, unknown>;
  messages: Array<{ role: string; content: string }>;
  intent: ChatDelegationIntent;
}) {
  const execution = await runProjectAgent({
    goal: input.intent.goal,
    reason: input.intent.reason,
    user_input: input.userInput,
    messages: input.messages,
    current_state: input.state,
    project_runtime: readRecord(input.state.project_runtime) ?? null,
    feature_backlog: readRecord(input.state.feature_backlog) ?? null,
    project_adoption: readRecord(input.state.project_adoption) ?? null,
    project_governance: readRecord(input.state.project_governance) ?? null,
  });

  return {
    llm_source: execution.llm_source,
    state: applyProjectAgentOperationPlan({
      state: input.state,
      summary: execution.result.summary,
      project_status: execution.result.project_status,
      adoption_status: execution.result.adoption_status,
      runtime_signals: execution.result.runtime_signals,
      governance_focus: execution.result.governance_focus,
      top_blockers: execution.result.top_blockers,
      recommended_next_step: execution.result.recommended_next_step,
      operation_plan: execution.result.operation_plan,
    }),
    result: execution.result,
  };
}
