/**
 * feature agent 适配层：
 * 负责组装 server 上下文，调用 engine feature agent，并把结果映射回 chat state。
 */
import { runFeatureAgent } from "@workflow/engine";
import type { ChatDelegationIntent, ChatSession } from "@workflow/protocol";
import {
  FEATURE_CANDIDATE_SOURCES,
  buildFeatureSnapshotFromState,
  loadFeatureAgentContext,
} from "../../project-runtime/feature";
import { readRecord } from "@/shared/value-readers";
import { loadSessionBlueprint } from "../session/session-artifacts";

export async function executeFeatureAgentDelegation(input: {
  workflowRoot: string;
  chatId: string;
  userInput: string;
  session: ChatSession;
  state: Record<string, unknown>;
  messages: Array<{ role: string; content: string }>;
  intent: ChatDelegationIntent;
}) {
  const [featureSnapshot, featureContext, blueprint] = await Promise.all([
    buildFeatureSnapshotFromState({
      currentState: input.state,
    }),
    loadFeatureAgentContext({
      currentState: input.state,
      payload: input.intent.payload,
    }),
    loadSessionBlueprint(input.workflowRoot, input.session.related?.blueprint_id),
  ]);
  const execution = await runFeatureAgent({
    goal: input.intent.goal,
    reason: input.intent.reason,
    user_input: input.userInput,
    messages: input.messages,
    current_state: input.state,
    blueprint: blueprint?.blueprint ?? null,
    feature_snapshot: featureSnapshot ?? null,
    feature_context: featureContext ?? null,
  });

  return {
    llm_source: execution.llm_source,
    state: applyFeatureAgentResultToState({
      state: input.state,
      result: execution.result,
      featureSnapshot: featureSnapshot ?? undefined,
      featureContext,
    }),
    result: execution.result,
  };
}

function applyFeatureAgentResultToState(input: {
  state: Record<string, unknown>;
  result: Awaited<ReturnType<typeof runFeatureAgent>>["result"];
  featureSnapshot: Awaited<ReturnType<typeof buildFeatureSnapshotFromState>>;
  featureContext: Awaited<ReturnType<typeof loadFeatureAgentContext>>;
}) {
  const currentDirection = readRecord(input.state.feature_direction) ?? {};

  return {
    ...input.state,
    feature_candidates: input.result.feature_candidates,
    feature_candidates_source: FEATURE_CANDIDATE_SOURCES.FEATURE_AGENT,
    feature_candidates_updated_at: new Date().toISOString(),
    feature_prioritization: input.result.feature_prioritization,
    feature_snapshot: input.featureSnapshot ?? input.state.feature_snapshot,
    feature_context: input.featureContext ?? input.state.feature_context,
    feature_direction: {
      ...currentDirection,
      summary: input.result.summary,
      recommended_next_step: input.result.recommended_next_step,
      top_feature_title: input.result.feature_prioritization.top_feature_title,
      top_feature_reason: input.result.feature_prioritization.top_feature_reason,
      source: "feature_agent",
      updated_at: new Date().toISOString(),
    },
  };
}
