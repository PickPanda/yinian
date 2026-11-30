/**
 * engineering agent 适配层：
 * 负责组装 server 上下文，调用 engine engineering agent，并把结果映射回 chat state。
 */
import { runEngineeringAgent } from "@workflow/engine";
import type { ChatDelegationIntent, ChatSession } from "@workflow/protocol";
import { readRecord } from "../../../shared/value-readers";
import {
  loadSessionBlueprint,
  loadSessionRecipe,
} from "../session/session-artifacts";
import { applyEngineeringAgentOperationPlan } from "./engineering-agent-plan";

export async function executeEngineeringAgentDelegation(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: Record<string, unknown>;
  messages: Array<{ role: string; content: string }>;
  intent: ChatDelegationIntent;
}) {
  const [blueprint, recipe] = await Promise.all([
    loadSessionBlueprint(input.workflowRoot, input.session.related?.blueprint_id),
    loadSessionRecipe(input.workflowRoot, input.session.related?.recipe_id),
  ]);
  const execution = await runEngineeringAgent({
    goal: input.intent.goal,
    reason: input.intent.reason,
    user_input: input.userInput,
    messages: input.messages,
    current_state: input.state,
    blueprint: blueprint?.blueprint ?? null,
    recipe: recipe?.recipe ?? null,
    project_runtime: readRecord(input.state.project_runtime) ?? null,
    current_technical_decisions: readRecord(input.state.technical_decisions) ?? null,
    current_repo_layout: readRecord(input.state.repo_layout) ?? null,
    current_engineering_direction: readRecord(input.state.engineering_direction) ?? null,
  });

  return {
    llm_source: execution.llm_source,
    state: applyEngineeringAgentOperationPlan({
      state: input.state,
      summary: execution.result.summary,
      risks: execution.result.risks,
      recommended_next_step: execution.result.recommended_next_step,
      operation_plan: execution.result.operation_plan,
    }),
    result: execution.result,
  };
}
