import type {
  ChatInteractionMode,
  ChatSession,
  ChatStage,
  ChatStageMeta,
  ChatUiHint,
} from "@workflow/protocol";
import type { buildChatPromptContext } from "../prompt";

export type ChatSummaryView = ChatUiHint;

export type EvaluateChatSummaryViewInput = {
  workflowRoot?: string;
  input: string;
  stage: ChatStage;
  stageMeta: ChatStageMeta;
  session?: ChatSession;
  currentState?: Record<string, unknown>;
  replyMd: string;
  interactionMode: ChatInteractionMode;
  questions?: unknown;
  projectGovernanceResult?: unknown;
  projectExecutionResult?: unknown;
  featurePriorityResult?: unknown;
  recommendedActions?: unknown[];
};

export type SummaryViewPromptContext = Awaited<ReturnType<typeof buildChatPromptContext>>;
