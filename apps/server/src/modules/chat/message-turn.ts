/**
 * 主对话单轮编排入口：
 * 负责衔接请求上下文准备、用户消息落盘与标准 turn runner。
 */
import { appendChatMessage, loadChatMessages } from "@workflow/workspace";
import { createChatThinkingController } from "./thinking";
import {
  prepareChatTurnContext,
  prepareRetryChatTurnContext,
  runPreparedChatMessage,
} from "./turn";

export async function handleChatMessage(input: {
  workflowRoot: string;
  input: string;
  chatId?: string;
  mentionSkillIds?: unknown;
  sessionPersonaSkillIds?: unknown;
  clientContext?: unknown;
  thinkingRequestId?: string;
}) {
  const context = await prepareChatTurnContext(input);
  const thinking = createChatThinkingController({
    requestId: input.thinkingRequestId,
    chatId: context.chatId,
  });

  thinking.publishTurnStarted({ inputText: input.input });

  await appendChatMessage(input.workflowRoot, context.chatId, {
    role: "user",
    content: input.input,
    meta: {
      mention_skill_ids: context.explicitMentionedSkills.map((skill) => skill.id),
      mention_skill_names: context.explicitMentionedSkills.map(
        (skill) => skill.name
      ),
    },
  });

  const messages = await loadChatMessages(input.workflowRoot, context.chatId);
  return await runPreparedChatMessage({
    workflowRoot: input.workflowRoot,
    chatId: context.chatId,
    input: input.input,
    session: context.session,
    state: context.state,
    sessionPersonaSkills: context.sessionPersonaSkills,
    explicitMentionedSkills: context.explicitMentionedSkills,
    messages,
    thinkingRequestId: input.thinkingRequestId,
  });
}

export async function retryChatMessage(input: {
  workflowRoot: string;
  chatId: string;
  sessionPersonaSkillIds?: unknown;
  clientContext?: unknown;
  thinkingRequestId?: string;
}) {
  const context = await prepareRetryChatTurnContext(input);
  const thinking = createChatThinkingController({
    requestId: input.thinkingRequestId,
    chatId: input.chatId,
  });

  thinking.publishTurnStarted({ inputText: context.input, retry: true });

  return await runPreparedChatMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    input: context.input,
    session: context.session,
    state: context.state,
    sessionPersonaSkills: context.sessionPersonaSkills,
    explicitMentionedSkills: context.explicitMentionedSkills,
    messages: context.messages,
    thinkingRequestId: input.thinkingRequestId,
  });
}
