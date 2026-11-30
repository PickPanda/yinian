import { runChatTurn } from "@workflow/engine";
import { syncProjectFactsState } from "../facts";
import {
  orchestrateDelegation,
  resolveProjectConversationStage,
  resolveProjectMode,
} from "../orchestration";
import { enhanceReplyWithDelegation } from "../response";
import { resolveStageMeta } from "../stage";
import type { createChatThinkingController } from "../thinking";
import { filterDelegationIntentsByFeatureIntentType } from "../feature-intent";
import { syncProjectRuntimeState } from "../../project-runtime/core";

export async function executeDelegationPhase(input: {
  workflowRoot: string;
  chatId: string;
  inputText: string;
  session: Awaited<ReturnType<typeof import("@workflow/workspace").loadChatSession>>;
  messages: Awaited<
    ReturnType<typeof import("@workflow/workspace").loadChatMessages>
  >;
  state: Record<string, unknown>;
  factSync: ReturnType<typeof syncProjectFactsState>;
  guardedResult: Awaited<ReturnType<typeof runChatTurn>>["result"];
  effectiveStageMeta: ReturnType<typeof resolveStageMeta>;
  thinking: ReturnType<typeof createChatThinkingController>;
}) {
  const projectMode = resolveProjectMode({
    session: input.session,
    state: input.state,
    projectFacts: input.factSync.projectFacts,
    requestedProjectMode: input.guardedResult.project_mode,
  });
  const conversationStage = resolveProjectConversationStage({
    session: input.session,
    state: input.state,
    projectMode,
    projectFacts: input.factSync.projectFacts,
    requestedConversationStage: input.guardedResult.conversation_stage,
    legacyStage: input.effectiveStageMeta.stage,
    nextAction: input.guardedResult.next_action,
  });
  const effectiveDelegationIntents = filterDelegationIntentsByFeatureIntentType({
    featureIntentType: input.guardedResult.feature_intent_type,
    intents: input.guardedResult.delegation_intents,
  });
  const delegationPlan = await orchestrateDelegation({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    userInput: input.inputText,
    session: input.session,
    state: input.state,
    messages: input.messages,
    projectMode,
    conversationStage,
    delegationIntents: effectiveDelegationIntents,
    onExecutionPlanned: (execution) => {
      if (!execution.active_intent) {
        return;
      }

      input.thinking.publishDelegationPlanned({
        agent: execution.active_intent.agent,
        goal: execution.active_intent.goal,
      });
    },
    onExecutionStarted: (execution) => {
      if (!execution.active_intent) {
        return;
      }

      input.thinking.publishAgentStarted({
        agent: execution.active_intent.agent,
        goal: execution.active_intent.goal,
      });
    },
    onExecutionCompleted: (execution) => {
      if (!execution.execution_result) {
        return;
      }

      input.thinking.publishAgentCompleted({
        agent: execution.execution_result.agent,
        summary: execution.execution_result.summary,
      });
    },
  });
  const postDelegationRuntime = await syncProjectRuntimeState({
    currentState: delegationPlan.nextState,
    projectFacts: input.factSync.projectFacts,
  });
  const finalFactSync = syncProjectFactsState({
    session: input.session,
    state: postDelegationRuntime.state,
  });
  const nextState = finalFactSync.state;
  const agentResults = delegationPlan.agentResults;
  const finalReplyMd = enhanceReplyWithDelegation({
    replyMd: input.guardedResult.reply_md,
    state: nextState,
    delegationExecution: delegationPlan.execution,
  });

  input.thinking.publishResponseComposing();

  return {
    nextState,
    projectMode,
    conversationStage,
    finalFactSync,
    agentResults,
    replyAwareResult: {
      ...input.guardedResult,
      delegation_intents: effectiveDelegationIntents,
      reply_md: finalReplyMd,
    },
  };
}
