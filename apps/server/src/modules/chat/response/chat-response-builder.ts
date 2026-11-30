/**
 * chat 响应组装层：
 * 负责把 session detail、turn result 与动作处理结果整形成最终响应。
 */
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  type ChatAgentResult,
  type ChatConversationStage,
  type ChatFeatureIntentType,
  type ChatInteractionMode,
  type ChatIterationFacts,
  type ChatProjectFacts,
  type ChatProjectMode,
  type ChatTurnResult,
  type ChatUiHint,
} from "@workflow/protocol";
import type { ChatPromptDebugInfo } from "../prompt";
import { appendChatMessage } from "@workflow/workspace";
import { readRecord } from "../../../shared/value-readers";
import { applyChatActionPolicy } from "../actions/action-policy";
import {
  readActionButtons,
  readAgentResults,
  readConversationStage,
  readDelegationIntents,
  readFeatureIntentType,
  readInteractionMode,
  readIterationFacts,
  readLlmSource,
  readPrimaryProject,
  readProjectFacts,
  readProjectMode,
  readQuestions,
  readRecommendedActions,
  readReasoningSummary,
  readResponseClarity,
  readResponseMaturity,
  readResponseNextAction,
  readResponseStage,
  readStageMeta,
  readUiHint,
} from "./chat-response-readers";
import { buildChatReasonerOutput } from "../reasoner";
import { getChatSessionDetail } from "../session/session-management";
import {
  resolveProjectConversationStage,
  resolveProjectMode,
} from "../orchestration/router";
import { resolveStageMeta } from "../stage";

export type ChatResponseMessage = {
  id: string;
  role: string;
  speaker?: string;
  content: string;
  created_at: string;
  meta?: Record<string, unknown>;
};

export function buildAssistantMessageMeta(input: {
  stageMeta: ReturnType<typeof resolveStageMeta>;
  clarity: number;
  maturity: number;
  nextAction: string;
  questions: unknown;
  interactionMode: ChatInteractionMode;
  featureIntentType?: ChatFeatureIntentType;
  reasoningSummary?: string;
  uiHint?: ChatUiHint;
  projectMode?: ChatProjectMode;
  conversationStage?: ChatConversationStage;
  projectFacts?: ChatProjectFacts;
  iterationFacts?: ChatIterationFacts;
  agentResults?: ChatAgentResult[];
  delegationIntents?: unknown[];
  promptDebug?: ChatPromptDebugInfo;
  recommendedActions: unknown[];
  actionButtons: unknown[];
  llmSource: string;
  extra?: Record<string, unknown>;
}) {
  return {
    stage: input.stageMeta.stage,
    clarity: input.clarity,
    maturity: input.maturity,
    next_action: input.nextAction,
    stage_meta: input.stageMeta,
    questions: input.questions,
    interaction_mode: input.interactionMode,
    feature_intent_type:
      input.featureIntentType ?? CHAT_FEATURE_INTENT_TYPES.NONE,
    reasoning_summary: input.reasoningSummary,
    ui_hint: input.uiHint,
    project_mode: input.projectMode,
    conversation_stage: input.conversationStage,
    project_facts: input.projectFacts,
    iteration_facts: input.iterationFacts,
    agent_results: input.agentResults,
    delegation_intents: input.delegationIntents,
    prompt_debug: input.promptDebug,
    recommended_actions: input.recommendedActions,
    action_buttons: input.actionButtons,
    llm_source: input.llmSource,
    ...input.extra,
  };
}

export function buildChatResponseFromDetail(
  detail: Awaited<ReturnType<typeof getChatSessionDetail>>,
  responseMessages: ChatResponseMessage[]
) {
  const primaryMessage = responseMessages[responseMessages.length - 1];
  const lastResult = readRecord(detail.last_result);
  const primaryMeta = readRecord(primaryMessage?.meta);
  const detailStateRecord = readRecord(detail.state) ?? {};
  const primaryProject = readPrimaryProject(primaryMeta);
  const fallbackStageMeta = resolveStageMeta({
    meta: undefined,
    state: detail.state,
    fallbackStage: detail.session.stage,
    fallbackNextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
  });
  const projectFacts =
    readProjectFacts(primaryMeta, lastResult, detailStateRecord) ??
    detail.project_facts;
  const iterationFacts =
    readIterationFacts(primaryMeta, lastResult, detailStateRecord) ??
    detail.iteration_facts;
  const agentResults = readAgentResults(primaryMeta, lastResult, detailStateRecord);
  const projectMode =
    readProjectMode(primaryMeta, lastResult) ??
    resolveProjectMode({
      session: detail.session,
      state: detailStateRecord,
      projectFacts: projectFacts ?? {
        project_exists: false,
      },
    });
  const conversationStage =
    readConversationStage(primaryMeta, lastResult) ??
    resolveProjectConversationStage({
      session: detail.session,
      state: detailStateRecord,
      projectMode,
      projectFacts: projectFacts ?? {
        project_exists: false,
      },
      legacyStage: fallbackStageMeta.stage,
      nextAction:
        readResponseNextAction(lastResult) ?? CHAT_ACTION_KINDS.CONTINUE_CHAT,
    });

  return {
    chatId: detail.chatId,
    message: primaryMessage,
    messages: responseMessages,
    reply_md: primaryMessage?.content ?? "",
    reply_role: primaryMessage?.role === "skill" ? "skill" : "assistant",
    speaker: primaryMessage?.speaker,
    state: detail.state,
    session_persona_skill_ids: detail.session_persona_skill_ids,
    stage: readResponseStage(lastResult, detail.session.stage),
    project_mode: projectMode,
    conversation_stage: conversationStage,
    clarity: readResponseClarity(lastResult),
    maturity: readResponseMaturity(lastResult),
    next_action:
      readResponseNextAction(lastResult) ?? CHAT_ACTION_KINDS.CONTINUE_CHAT,
    stage_meta: readStageMeta(primaryMeta, lastResult, fallbackStageMeta),
    project_facts: projectFacts,
    iteration_facts: iterationFacts,
    agent_results: agentResults,
    interaction_mode: readInteractionMode(primaryMeta, lastResult),
    feature_intent_type: readFeatureIntentType(primaryMeta, lastResult),
    reasoning_summary: readReasoningSummary(primaryMeta, lastResult),
    ui_hint: readUiHint(primaryMeta, lastResult),
    prompt_debug:
      (readRecord(primaryMeta?.prompt_debug) ??
        readRecord(lastResult?.prompt_debug)) ||
      undefined,
    recommended_actions: readRecommendedActions(primaryMeta, lastResult),
    delegation_intents: readDelegationIntents(primaryMeta, lastResult),
    action_buttons: readActionButtons(primaryMeta, lastResult),
    questions: readQuestions(primaryMeta, lastResult),
    llm_source: readLlmSource(primaryMeta, lastResult),
    blueprint: detail.blueprint,
    recipe: detail.recipe,
    project: primaryProject,
  };
}

export async function appendAssistantTurnMessage(input: {
  workflowRoot: string;
  chatId: string;
  result: ChatTurnResult;
  reasoner: ReturnType<typeof buildChatReasonerOutput>;
  recommendedActions: Awaited<ReturnType<typeof applyChatActionPolicy>>;
  stageMeta: ReturnType<typeof resolveStageMeta>;
  projectMode?: ChatProjectMode;
  conversationStage?: ChatConversationStage;
  projectFacts?: ChatProjectFacts;
  iterationFacts?: ChatIterationFacts;
  agentResults?: ChatAgentResult[];
  llmSource: string;
  promptDebug?: ChatPromptDebugInfo;
  uiHint?: ChatUiHint;
}) {
  return await appendChatMessage(input.workflowRoot, input.chatId, {
    role: "assistant",
    content: input.result.reply_md,
    meta: buildAssistantMessageMeta({
      stageMeta: input.stageMeta,
      clarity: input.result.clarity,
      maturity: input.result.maturity,
      nextAction: input.result.next_action,
      questions: input.result.questions,
      interactionMode: input.reasoner.interaction_mode,
      featureIntentType: input.reasoner.feature_intent_type,
      reasoningSummary: input.reasoner.reasoning_summary,
      uiHint: input.uiHint,
      projectMode: input.projectMode,
      conversationStage: input.conversationStage,
      projectFacts: input.projectFacts,
      iterationFacts: input.iterationFacts,
      agentResults: input.agentResults,
      delegationIntents: input.result.delegation_intents,
      promptDebug: input.promptDebug,
      recommendedActions: input.recommendedActions,
      actionButtons: input.result.action_buttons,
      llmSource: input.llmSource,
    }),
  });
}
