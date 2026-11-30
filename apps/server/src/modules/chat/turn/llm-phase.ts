import {
  mergeChatStatePatch,
  resolveConversationStage,
  runChatTurn,
} from "@workflow/engine";
import { readPendingAction } from "../actions";
import { syncProjectFactsState } from "../facts";
import { applyActivePersonaState } from "../persona";
import { buildChatPrompt, type ChatPromptDebugInfo } from "../prompt";
import { buildChatReasonerOutput } from "../reasoner";
import { guardUnverifiedProjectReply } from "../response/project-reply-guard";
import {
  readProjectPresenceFromState,
  syncPendingActionState,
  withProjectPresenceFact,
} from "../session";
import { resolveStageMeta } from "../stage";
import type { createChatThinkingController } from "../thinking";
import { syncProjectRuntimeState } from "../../project-runtime/core";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";

export async function executeChatLlmPhase(input: {
  workflowRoot: string;
  inputText: string;
  session: Awaited<ReturnType<typeof import("@workflow/workspace").loadChatSession>>;
  state: Record<string, unknown>;
  sessionPersonaSkills: Awaited<ReturnType<typeof ensureRoundtableSkills>>;
  messages: Awaited<
    ReturnType<typeof import("@workflow/workspace").loadChatMessages>
  >;
  thinking: ReturnType<typeof createChatThinkingController>;
}) {
  const personaState = applyActivePersonaState(
    input.state,
    input.sessionPersonaSkills
  );

  input.thinking.publishContextPrepared(input.session);

  const llmState = withProjectPresenceFact(
    personaState,
    readProjectPresenceFromState(personaState)
  );
  const initialFacts = syncProjectFactsState({
    session: input.session,
    state: llmState,
  });
  const initialRuntime = await syncProjectRuntimeState({
    currentState: initialFacts.state,
    projectFacts: initialFacts.projectFacts,
  });
  const llmFactState = syncProjectFactsState({
    session: input.session,
    state: initialRuntime.state,
  }).state;
  const pendingAction = readPendingAction(personaState);
  const promptStage = resolveConversationStage({
    session: input.session,
    currentState: llmFactState,
  });
  const prompt = await buildChatPrompt({
    workflowRoot: input.workflowRoot,
    input: input.inputText,
    stage: promptStage,
    session: {
      ...input.session,
      messages: input.messages,
    },
    currentState: llmFactState,
    uiEnabled: false,
  });

  input.thinking.publishMainAgentAnalyzing();

  const chatTurn = await runChatTurn({
    input: input.inputText,
    session: {
      ...input.session,
      messages: input.messages,
    },
    current_state: llmFactState,
    prompt,
  });
  const promptDebug = buildPromptDebugInfo(prompt.debug, chatTurn.stage_debug);
  const result = chatTurn.result;
  const reasoner = buildChatReasonerOutput(result);

  let nextState: Record<string, unknown> = applyActivePersonaState(
    mergeChatStatePatch(personaState, result.state_patch),
    input.sessionPersonaSkills
  ) as Record<string, unknown>;
  nextState = syncPendingActionState(nextState);

  const presenceAwareState = withProjectPresenceFact(
    nextState,
    readProjectPresenceFromState(nextState)
  );
  const preDelegationFacts = syncProjectFactsState({
    session: input.session,
    state: presenceAwareState,
  });
  const runtimeSyncedState = await syncProjectRuntimeState({
    currentState: preDelegationFacts.state,
    projectFacts: preDelegationFacts.projectFacts,
  });
  const factSync = syncProjectFactsState({
    session: input.session,
    state: runtimeSyncedState.state,
  });
  const stageAwareState = factSync.state;

  input.thinking.publishRuntimeValidated(stageAwareState);

  const effectiveStageMeta = resolveStageMeta({
    meta: {
      stage: result.stage,
      next_action: result.next_action,
    },
    state: stageAwareState,
    fallbackStage: result.stage,
    fallbackNextAction: result.next_action,
  });
  const guardedResult = {
    ...result,
    reply_md: guardUnverifiedProjectReply({
      replyMd: result.reply_md,
      currentState: stageAwareState,
      stage: effectiveStageMeta.stage,
      nextAction: result.next_action,
      interactionMode: reasoner.interaction_mode,
    }),
  };

  return {
    chatTurn,
    promptDebug,
    pendingAction,
    reasoner,
    stageAwareState,
    factSync,
    effectiveStageMeta,
    guardedResult,
  };
}

function buildPromptDebugInfo(
  promptDebug: ChatPromptDebugInfo,
  stageDebug: Awaited<ReturnType<typeof runChatTurn>>["stage_debug"]
): ChatPromptDebugInfo {
  const stageDebugRecord = stageDebug as Record<string, unknown>;

  return {
    ...promptDebug,
    prompt_stage: stageDebug.prompt_stage,
    prompt_stage_resolution:
      readStageResolutionDebug(stageDebugRecord.prompt_stage_resolution) ??
      promptDebug.prompt_stage_resolution,
    raw_llm_stage: stageDebug.raw_llm_stage,
    final_stage: stageDebug.final_stage,
    final_stage_resolution: readStageResolutionDebug(
      stageDebugRecord.final_stage_resolution
    ),
  };
}

function readStageResolutionDebug(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}
