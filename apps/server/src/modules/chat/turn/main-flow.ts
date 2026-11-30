import type { createChatThinkingController } from "../thinking";
import { executeDelegationPhase } from "./delegation-phase";
import { executeChatLlmPhase } from "./llm-phase";
import { finalizeChatTurnResponse } from "./response";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";

export async function executeStandardChatTurn(input: {
  workflowRoot: string;
  chatId: string;
  input: string;
  session: Awaited<ReturnType<typeof import("@workflow/workspace").loadChatSession>>;
  state: Record<string, unknown>;
  sessionPersonaSkills: Awaited<ReturnType<typeof ensureRoundtableSkills>>;
  messages: Awaited<ReturnType<typeof import("@workflow/workspace").loadChatMessages>>;
  thinking: ReturnType<typeof createChatThinkingController>;
}) {
  const llmPhase = await executeChatLlmPhase({
    workflowRoot: input.workflowRoot,
    inputText: input.input,
    session: input.session,
    state: input.state,
    sessionPersonaSkills: input.sessionPersonaSkills,
    messages: input.messages,
    thinking: input.thinking,
  });
  const delegationPhase = await executeDelegationPhase({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    inputText: input.input,
    session: input.session,
    messages: input.messages,
    state: llmPhase.stageAwareState,
    factSync: llmPhase.factSync,
    guardedResult: llmPhase.guardedResult,
    effectiveStageMeta: llmPhase.effectiveStageMeta,
    thinking: input.thinking,
  });
  return await finalizeChatTurnResponse({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    inputText: input.input,
    session: input.session,
    messages: input.messages,
    nextState: delegationPhase.nextState,
    pendingAction: llmPhase.pendingAction,
    replyAwareResult: delegationPhase.replyAwareResult,
    effectiveStageMeta: llmPhase.effectiveStageMeta,
    reasoner: llmPhase.reasoner,
    projectMode: delegationPhase.projectMode,
    conversationStage: delegationPhase.conversationStage,
    finalFactSync: delegationPhase.finalFactSync,
    agentResults: delegationPhase.agentResults,
    llmSource: llmPhase.chatTurn.llm_source,
    promptDebug: llmPhase.promptDebug,
    thinking: input.thinking,
  });
}
