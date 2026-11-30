/**
 * agent results 沉淀层：
 * 负责从 delegation execution 中提取结构化 agent results，并回写到 chat state。
 */
import type { ChatAgentResult } from "@workflow/protocol";
import type { ChatDelegationExecution } from "./delegation-types";

export function extractAgentResults(
  execution: ChatDelegationExecution
): ChatAgentResult[] {
  return execution.execution_result ? [execution.execution_result] : [];
}

export function withAgentResults<T extends Record<string, unknown>>(
  state: T,
  agentResults: ChatAgentResult[]
): T {
  if (agentResults.length === 0) {
    return state;
  }

  const previousResults = Array.isArray(state.agent_results)
    ? state.agent_results
    : [];
  const mergedResults = dedupeAgentResults([
    ...agentResults,
    ...previousResults,
  ]).slice(0, 10);

  return {
    ...state,
    agent_results: mergedResults,
    latest_agent_result: mergedResults[0],
  };
}

function dedupeAgentResults(results: unknown[]) {
  const seen = new Set<string>();
  const deduped: ChatAgentResult[] = [];

  for (const item of results) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      continue;
    }

    const record = item as Record<string, unknown>;
    const agent = typeof record.agent === "string" ? record.agent : "";
    const goal = typeof record.goal === "string" ? record.goal : "";
    const summary = typeof record.summary === "string" ? record.summary : "";
    const status = typeof record.status === "string" ? record.status : "";
    const key = `${agent}::${goal}::${status}::${summary}`;

    if (!agent || !goal || !summary || !status || seen.has(key)) {
      continue;
    }

    seen.add(key);
    deduped.push(record as ChatAgentResult);
  }

  return deduped;
}
