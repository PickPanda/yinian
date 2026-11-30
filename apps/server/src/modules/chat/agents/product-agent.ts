/**
 * product agent 适配层：
 * 负责组装 server 上下文，调用 engine product agent，并把结果映射回 chat state。
 */
import { runProductAgent } from "@workflow/engine";
import type { ChatDelegationIntent, ChatSession } from "@workflow/protocol";
import { readRecord } from "@/shared/value-readers";
import { loadSessionBlueprint } from "../session/session-artifacts";
import { applyProductAgentOperationPlan } from "./product-agent-plan";

export async function executeProductAgentDelegation(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: Record<string, unknown>;
  messages: Array<{ role: string; content: string }>;
  intent: ChatDelegationIntent;
}) {
  const blueprint = await loadSessionBlueprint(
    input.workflowRoot,
    input.session.related?.blueprint_id
  );
  const execution = await runProductAgent({
    goal: input.intent.goal,
    reason: input.intent.reason,
    user_input: input.userInput,
    messages: input.messages,
    current_state: input.state,
    blueprint: blueprint?.blueprint ?? null,
    current_product_direction: readRecord(input.state.product_direction) ?? null,
  });

  return {
    llm_source: execution.llm_source,
    state: applyProductAgentOperationPlan({
      state: input.state,
      summary: execution.result.summary,
      recommended_next_step: execution.result.recommended_next_step,
      operation_plan: execution.result.operation_plan,
    }),
    result: execution.result,
  };
}
