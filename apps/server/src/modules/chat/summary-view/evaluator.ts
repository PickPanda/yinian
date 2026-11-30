import { buildMessages, runLLM, safeParseJson } from "@workflow/llm";
import { ChatUiHintSchema } from "@workflow/protocol";
import { buildChatPromptContext } from "../prompt";
import { buildFallbackSummaryView } from "./fallback";
import {
  buildSummaryViewSystemPrompt,
  buildSummaryViewUserPrompt,
} from "./prompt";
import type { ChatSummaryView, EvaluateChatSummaryViewInput } from "./types";

export async function evaluateChatSummaryView(
  input: EvaluateChatSummaryViewInput,
): Promise<ChatSummaryView> {
  const promptContext = await buildChatPromptContext({
    workflowRoot: input.workflowRoot,
    input: input.input,
    stage: input.stage,
    session: input.session,
    currentState: input.currentState,
    uiEnabled: true,
  });

  const fallback = buildFallbackSummaryView({
    ...input,
    promptContext,
  });

  try {
    const response = await runLLM({
      profile: "default",
      responseFormat: "json",
      temperature: 0.2,
      messages: buildMessages({
        system: buildSummaryViewSystemPrompt(),
        user: buildSummaryViewUserPrompt({
          ...input,
          promptContext,
          fallback,
        }),
      }),
    });

    const parsed = ChatUiHintSchema.safeParse(safeParseJson(response.content));
    if (parsed.success) {
      return parsed.data;
    }

    throw new Error(parsed.error.message);
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.warn("[yinian-debug] chat:summary_view fallback", {
        error:
          error instanceof Error ? error.message : "unknown summary view error",
        stage: input.stage,
      });
    }

    return fallback;
  }
}
