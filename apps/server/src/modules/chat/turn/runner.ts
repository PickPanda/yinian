import { ChatTurnExecutionError } from "@workflow/engine";
import { loadChatMessages, loadChatSession } from "@workflow/workspace";
import { applyActivePersonaState, handlePersonaMentions } from "../persona";
import { RetryableChatError } from "../retryable-chat-error";
import { createChatThinkingController } from "../thinking";
import { findPreviousAssistantMeta } from "./context";
import { executeStandardChatTurn } from "./main-flow";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";

export async function runPreparedChatMessage(input: {
  workflowRoot: string;
  chatId: string;
  input: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
  sessionPersonaSkills: Awaited<ReturnType<typeof ensureRoundtableSkills>>;
  explicitMentionedSkills: Awaited<ReturnType<typeof ensureRoundtableSkills>>;
  messages: Awaited<ReturnType<typeof loadChatMessages>>;
  thinkingRequestId?: string;
}) {
  const personaState = applyActivePersonaState(
    input.state,
    input.sessionPersonaSkills
  );
  const thinking = createChatThinkingController({
    requestId: input.thinkingRequestId,
    chatId: input.chatId,
  });

  try {
    if (input.explicitMentionedSkills.length > 0) {
      thinking.publishRoundtableStarted(
        input.explicitMentionedSkills.map((skill) => skill.name)
      );
      const personaResult = await handlePersonaMentions({
        workflowRoot: input.workflowRoot,
        chatId: input.chatId,
        input: input.input,
        state: input.state,
        session: input.session,
        messages: input.messages,
        mentionedSkills: input.explicitMentionedSkills,
        personaState,
        previousAssistantMeta: findPreviousAssistantMeta(input.messages),
      });
      thinking.publishRoundtableCompleted();
      return personaResult;
    }

    return await executeStandardChatTurn({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      input: input.input,
      session: input.session,
      state: input.state,
      sessionPersonaSkills: input.sessionPersonaSkills,
      messages: input.messages,
      thinking,
    });
  } catch (error) {
    thinking.publishFailed(error);
    if (error instanceof ChatTurnExecutionError) {
      throw new RetryableChatError(
        `当前这轮对话生成失败了，请刷新后重试。${error.message ? ` ${error.message}` : ""}`,
        { chatId: input.chatId }
      );
    }

    throw error;
  }
}
