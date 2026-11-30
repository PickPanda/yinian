import { composeGroundedReply, runChatTurn } from "@workflow/engine";
import { loadChatSession } from "@workflow/workspace";
import {
  applyChatActionPolicy,
  handleAutoRequestedAction,
  handlePendingActionDecision,
  selectAutoRequestedAction,
} from "../actions";
import { syncProjectFactsState } from "../facts";
import {
  resolveProjectConversationStage,
  resolveProjectMode,
  orchestrateDelegation,
} from "../orchestration";
import { getActivePersonaSkillIds } from "../persona";
import type { ChatPromptDebugInfo } from "../prompt";
import { buildChatReasonerOutput } from "../reasoner";
import { appendAssistantTurnMessage } from "../response";
import {
  readFeaturePriorityResult,
  readProjectExecutionResult,
  readProjectGovernanceResult,
} from "../response/chat-response-readers";
import { resolveStageMeta } from "../stage";
import { evaluateChatSummaryView } from "../summary-view";
import type { createChatThinkingController } from "../thinking";
import { buildDetailResponse, persistChatProgress } from "./progress";

export async function finalizeChatTurnResponse(input: {
  workflowRoot: string;
  chatId: string;
  inputText: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  messages: Awaited<
    ReturnType<typeof import("@workflow/workspace").loadChatMessages>
  >;
  nextState: Record<string, unknown>;
  pendingAction: ReturnType<typeof import("../actions").readPendingAction>;
  replyAwareResult: Awaited<ReturnType<typeof runChatTurn>>["result"];
  effectiveStageMeta: ReturnType<typeof resolveStageMeta>;
  reasoner: ReturnType<typeof buildChatReasonerOutput>;
  projectMode: ReturnType<typeof resolveProjectMode>;
  conversationStage: ReturnType<typeof resolveProjectConversationStage>;
  finalFactSync: ReturnType<typeof syncProjectFactsState>;
  agentResults: Awaited<
    ReturnType<typeof orchestrateDelegation>
  >["agentResults"];
  llmSource: Awaited<ReturnType<typeof runChatTurn>>["llm_source"];
  promptDebug: ChatPromptDebugInfo;
  thinking: ReturnType<typeof createChatThinkingController>;
}) {
  const recommendedActions = await applyChatActionPolicy({
    workflowRoot: input.workflowRoot,
    stageMeta: input.effectiveStageMeta,
    session: input.session,
    currentState: input.nextState,
    reasoner: input.reasoner,
  });
  const autoRequestedAction = selectAutoRequestedAction({
    pendingAction: input.pendingAction,
    interactionMode: input.reasoner.interaction_mode,
    featureIntentType: input.reasoner.feature_intent_type,
    recommendedActions,
  });
  const pendingResponse = input.pendingAction
    ? await handlePendingActionDecision({
        workflowRoot: input.workflowRoot,
        chatId: input.chatId,
        session: input.session,
        nextState: input.nextState,
        pendingAction: input.pendingAction,
        result: input.replyAwareResult,
        stageMeta: input.effectiveStageMeta,
        recommendedActions,
        llmSource: input.llmSource,
        persistProgress: ({ nextState, stage }) =>
          persistChatProgress({
            workflowRoot: input.workflowRoot,
            chatId: input.chatId,
            session: input.session,
            nextState,
            stage,
          }),
        buildDetailResponse: (messages) =>
          buildDetailResponse(input.workflowRoot, input.chatId, messages),
      })
    : null;
  if (pendingResponse && "response" in pendingResponse) {
    input.thinking.publishCompleted({
      title: "分析完成",
      execution:
        "execution" in pendingResponse ? pendingResponse.execution : undefined,
    });
    return pendingResponse.response;
  }

  const progressedState = pendingResponse
    ? pendingResponse.nextState
    : input.nextState;
  const autoRequestedResponse = autoRequestedAction
    ? await handleAutoRequestedAction({
        workflowRoot: input.workflowRoot,
        chatId: input.chatId,
        session: input.session,
        nextState: progressedState,
        autoRequestedAction,
        result: input.replyAwareResult,
        stageMeta: input.effectiveStageMeta,
        recommendedActions,
        llmSource: input.llmSource,
        persistProgress: ({ nextState, stage }) =>
          persistChatProgress({
            workflowRoot: input.workflowRoot,
            chatId: input.chatId,
            session: input.session,
            nextState,
            stage,
          }),
        buildDetailResponse: (messages) =>
          buildDetailResponse(input.workflowRoot, input.chatId, messages),
      })
    : null;
  if (autoRequestedResponse) {
    input.thinking.publishCompleted({
      title: "回复已准备好",
      execution:
        "execution" in autoRequestedResponse
          ? autoRequestedResponse.execution
          : undefined,
    });
    return autoRequestedResponse.response;
  }

  const finalReply = await composeGroundedReply({
    userInput: input.inputText,
    executionResult: {
      runtime_available: Boolean(progressedState.project_runtime),
    },
    currentFacts: {
      project_facts: input.finalFactSync.projectFacts,
      iteration_facts: input.finalFactSync.iterationFacts,
      project_runtime: progressedState.project_runtime,
      feature_snapshot: progressedState.feature_snapshot,
    },
    discussionContext: {
      draft: input.replyAwareResult.reply_md,
      recent_messages: input.messages.slice(-6),
      discussed_state: progressedState,
      agent_results: input.agentResults,
      questions: input.replyAwareResult.questions,
      pending_action: progressedState.pending_action,
    },
    fallbackReply: "本轮回复生成失败，暂时无法给出可靠的文字总结。请查看当前项目状态。",
  });
  const finalResult = { ...input.replyAwareResult, reply_md: finalReply.replyMd };
  const summaryView = await evaluateChatSummaryView({
    workflowRoot: input.workflowRoot,
    input: input.inputText,
    stage: input.effectiveStageMeta.stage,
    stageMeta: input.effectiveStageMeta,
    session: {
      ...input.session,
      messages: input.messages,
    },
    currentState: progressedState,
    replyMd: finalResult.reply_md,
    interactionMode: input.reasoner.interaction_mode,
    questions: finalResult.questions,
    projectGovernanceResult: readProjectGovernanceResult(
      { agent_results: input.agentResults },
      finalResult,
      progressedState
    ),
    projectExecutionResult: readProjectExecutionResult(
      { agent_results: input.agentResults },
      finalResult,
      progressedState
    ),
    featurePriorityResult: readFeaturePriorityResult(
      { agent_results: input.agentResults },
      finalResult,
      progressedState
    ),
    recommendedActions: input.reasoner.recommended_actions,
  });
  const persistedSession = await persistChatProgress({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    nextState: progressedState,
    stage: input.effectiveStageMeta.stage,
  });
  const assistantMessage = await appendAssistantTurnMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    result: finalResult,
    reasoner: input.reasoner,
    recommendedActions,
    stageMeta: input.effectiveStageMeta,
    projectMode: input.projectMode,
    conversationStage: input.conversationStage,
    projectFacts: input.finalFactSync.projectFacts,
    iterationFacts: input.finalFactSync.iterationFacts,
    agentResults: input.agentResults,
    llmSource: finalReply.llmSource,
    promptDebug: input.promptDebug,
    uiHint: summaryView,
  });
  input.thinking.publishCompleted({
    title: "分析完成",
  });

  return {
    chatId: input.chatId,
    message: assistantMessage,
    reply_md: finalResult.reply_md,
    reply_role: "assistant",
    state: progressedState,
    session_persona_skill_ids: getActivePersonaSkillIds(progressedState),
    stage: persistedSession.stage,
    project_mode: input.projectMode,
    conversation_stage: input.conversationStage,
    clarity: input.replyAwareResult.clarity,
    maturity: input.replyAwareResult.maturity,
    next_action: input.replyAwareResult.next_action,
    stage_meta: input.effectiveStageMeta,
    project_facts: input.finalFactSync.projectFacts,
    iteration_facts: input.finalFactSync.iterationFacts,
    agent_results: input.agentResults,
    interaction_mode: input.reasoner.interaction_mode,
    feature_intent_type: input.reasoner.feature_intent_type,
    reasoning_summary: input.reasoner.reasoning_summary,
    ui_hint: summaryView,
    prompt_debug: input.promptDebug,
    recommended_actions: recommendedActions,
    delegation_intents: input.replyAwareResult.delegation_intents,
    action_buttons: input.replyAwareResult.action_buttons,
    questions: input.replyAwareResult.questions,
    llm_source: finalReply.llmSource,
  };
}
