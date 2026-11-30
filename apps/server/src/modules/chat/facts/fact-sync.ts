/**
 * chat facts 同步层：
 * 负责把统一解析后的 project facts / iteration facts 回写到 chat state。
 */
import { saveChatState } from "@workflow/workspace";
import type {
  ChatIterationFacts,
  ChatProjectFacts,
  ChatSession,
} from "@workflow/protocol";
import { resolveIterationFacts } from "./iteration-facts";
import { resolveProjectFacts } from "./project-facts";

type SessionRelated = Pick<ChatSession, "related">;

export function withProjectFacts<T extends Record<string, unknown>>(
  state: T,
  projectFacts: ChatProjectFacts
): T {
  return {
    ...state,
    project_facts: projectFacts,
  };
}

export function withIterationFacts<T extends Record<string, unknown>>(
  state: T,
  iterationFacts: ChatIterationFacts
): T {
  return {
    ...state,
    iteration_facts: iterationFacts,
  };
}

export function syncProjectFactsState<T extends Record<string, unknown>>(input: {
  session: SessionRelated;
  state: T;
}) {
  const projectFacts = resolveProjectFacts(input);
  const stateWithProjectFacts = withProjectFacts(input.state, projectFacts);
  const iterationFacts = resolveIterationFacts({
    state: stateWithProjectFacts,
  });
  const nextState = withIterationFacts(stateWithProjectFacts, iterationFacts);

  return {
    state: nextState,
    projectFacts,
    iterationFacts,
  };
}

export async function syncPersistedProjectFacts(input: {
  workflowRoot: string;
  chatId: string;
  session: SessionRelated;
  state: Record<string, unknown>;
}) {
  const synced = syncProjectFactsState(input);
  const previousProjectFacts = input.state.project_facts;
  const nextProjectFacts = synced.state.project_facts;
  const previousIterationFacts = input.state.iteration_facts;
  const nextIterationFacts = synced.state.iteration_facts;

  if (
    JSON.stringify(previousProjectFacts) !== JSON.stringify(nextProjectFacts) ||
    JSON.stringify(previousIterationFacts) !== JSON.stringify(nextIterationFacts)
  ) {
    await saveChatState(input.workflowRoot, input.chatId, synced.state);
  }

  return synced;
}
