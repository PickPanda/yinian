import type { ChatSession, ChatStage } from "@workflow/protocol";
import { buildMessages, runLLM, type LLMProvider } from "@workflow/llm";
import { summarizePromptMessages, summarizePromptState } from "../prompt-context";
import { ChatTurnExecutionError } from "./error";
import { CHAT_BASE_PROMPT } from "./prompt";
import { parseChatTurnResult } from "./parser/result-parser";
import { resolveConversationStage } from "./stage";
import {
  applyStageStrategyToResult,
  buildStagePromptGuidance,
} from "./stage/strategy";

export type RunChatTurnInput = {
  input: string;
  session?: ChatSession;
  current_state?: Record<string, unknown>;
  prompt?: {
    system?: string;
    user?: string;
  };
};

export type ChatLLMSource = LLMProvider;

export type RunChatTurnResult = {
  result: ReturnType<typeof applyStageStrategyToResult>;
  llm_source: ChatLLMSource;
  stage_debug: {
    prompt_stage: ChatStage;
    raw_llm_stage?: string;
    final_stage: ChatStage;
  };
};

export async function runChatTurn({
  input,
  session,
  current_state,
  prompt,
}: RunChatTurnInput): Promise<RunChatTurnResult> {
  const currentStage = resolveConversationStage({
    session,
    currentState: current_state,
  });
  const systemPrompt = prompt?.system ?? CHAT_BASE_PROMPT;
  const userPrompt =
    prompt?.user ??
    buildChatUserPrompt({
      input,
      session,
      current_state,
      currentStage,
    });

  try {
    const response = await runLLM({
      profile: "strong_reasoning",
      responseFormat: "json",
      temperature: 0.4,
      messages: buildMessages({
        system: systemPrompt,
        user: userPrompt,
      }),
    });

    const parsed = parseChatTurnResult(response.content, {
      input,
      session,
      current_state,
    });
    if (!parsed.success) {
      throw new Error(`ChatTurnResult parse failed: ${parsed.error.message}`);
    }

    return {
      result: applyStageStrategyToResult({
        result: parsed.data,
        currentState: {
          ...(current_state ?? {}),
          ...parsed.data.state_patch.patch,
        },
      }),
      llm_source: response.provider,
      stage_debug: {
        prompt_stage: currentStage,
        raw_llm_stage: parsed.stage_debug.raw_llm_stage,
        final_stage: parsed.data.stage,
      },
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "unknown chat turn error";
    console.warn("[chat/runChatTurn] chat turn failed", {
      error: errorMessage,
      stage: currentStage,
    });
    throw new ChatTurnExecutionError(errorMessage, {
      stage: currentStage,
      cause: error,
    });
  }
}

function buildChatUserPrompt(input: {
  input: string;
  session?: ChatSession;
  current_state?: Record<string, unknown>;
  currentStage: ChatStage;
}) {
  const recentMessages = summarizePromptMessages(input.session?.messages, {
    limit: 4,
    maxCharsPerMessage: 240,
  });
  const summarizedState = summarizePromptState(input.current_state);
  const stageGuidance = buildStagePromptGuidance({
    stage: input.currentStage,
    currentState: input.current_state,
  });

  return `
用户当前输入：

${input.input}

当前 Chat Session：

${JSON.stringify(
  {
    purpose: input.session?.purpose,
    related: input.session?.related,
    stage: input.session?.stage,
    recent_messages: recentMessages,
  },
  null,
  2,
)}

当前结构化状态：

${JSON.stringify(summarizedState, null, 2)}

当前阶段策略：

${stageGuidance}

如果当前结构化状态里存在 pending_action，请优先围绕它理解这一轮用户意图，并输出 pending_action_decision。

请输出 ChatTurnResult JSON。
`;
}
