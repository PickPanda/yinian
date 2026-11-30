import { composeGroundedReply } from "@workflow/engine";
import { appendChatMessage, loadChatMessages } from "@workflow/workspace";
import {
  CHAT_ACTION_KINDS,
  CHAT_INTERACTION_MODES,
  type ChatSession,
} from "@workflow/protocol";
import { buildAssistantMessageMeta } from "../response/chat-response-builder";
import { resolveFeatureIntentTypeFromActionKind } from "../feature-intent";
import { resolveStageMeta } from "../stage";
import type { ChatRecommendedAction } from "./action-types";

export async function appendExecutorAssistantMessage(input: {
  workflowRoot: string;
  chatId: string;
  session: ChatSession;
  action: ChatRecommendedAction;
  content: string;
  executionResult?: unknown;
  state: Record<string, unknown>;
  llmSource: string;
  extra?: Record<string, unknown>;
}) {
  const messages = await loadChatMessages(input.workflowRoot, input.chatId);
  const reply = await composeGroundedReply({
    userInput: messages.findLast((message) => message.role === "user")?.content ?? input.action.title,
    executionResult: {
      kind: input.action.kind,
      result: input.executionResult ?? input.extra,
      system_summary: input.content,
    },
    currentFacts: {
      feature_snapshot: input.state.feature_snapshot,
      execution_artifacts: input.extra,
    },
    discussionContext: { recent_messages: messages.slice(-6) },
    fallbackReply: input.content,
  });
  return await appendChatMessage(input.workflowRoot, input.chatId, {
    role: "assistant",
    speaker: "YINIAN",
    content: reply.replyMd,
    meta: buildActionMessageMeta({
      action: input.action,
      state: input.state,
      session: input.session,
      llmSource: reply.llmSource,
      extra: { ...input.extra, execution_source: input.llmSource },
    }),
  });
}

function buildActionMessageMeta(input: {
  action: ChatRecommendedAction;
  state: Record<string, unknown>;
  session: ChatSession;
  llmSource: string;
  extra?: Record<string, unknown>;
}) {
  const stageMeta = resolveStageMeta({
    meta: {
      next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
    },
    state: input.state,
    fallbackStage: input.session.stage,
    fallbackNextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
  });

  return buildAssistantMessageMeta({
    stageMeta,
    clarity: 0,
    maturity: 0,
    nextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
    questions: {
      critical: [],
      optional: [],
    },
    interactionMode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
    featureIntentType: resolveFeatureIntentTypeFromActionKind(input.action.kind),
    reasoningSummary: input.action.reason,
    recommendedActions: [],
    actionButtons: [],
    llmSource: input.llmSource,
    extra: input.extra,
  });
}
