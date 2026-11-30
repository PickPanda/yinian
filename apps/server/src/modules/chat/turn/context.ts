import {
  createChatSession,
  loadChatMessages,
  loadChatSession,
  loadChatState,
  saveChatSession,
} from "@workflow/workspace";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";
import {
  coerceSkillIdList,
  findMentionedSkills,
  getActivePersonaSkillIds,
} from "../persona";
import {
  ensureChatProjectBindingConsistency,
  mergeClientContext,
} from "../session";

export async function prepareChatTurnContext(input: {
  workflowRoot: string;
  input: string;
  chatId?: string;
  mentionSkillIds?: unknown;
  sessionPersonaSkillIds?: unknown;
  clientContext?: unknown;
}) {
  const hasExplicitMentionSelection = Array.isArray(input.mentionSkillIds);
  const requestedMentionSkillIds = coerceSkillIdList(input.mentionSkillIds);
  const context = await loadBaseChatTurnContext({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    sessionPersonaSkillIds: input.sessionPersonaSkillIds,
    clientContext: input.clientContext,
  });
  const explicitMentionedSkills = (
    hasExplicitMentionSelection
      ? context.sessionPersonaSkills.filter((skill) =>
          requestedMentionSkillIds.includes(skill.id)
        )
      : findMentionedSkills(input.input, context.sessionPersonaSkills)
  ).filter((skill) => skill.enabled);

  return {
    ...context,
    explicitMentionedSkills,
  };
}

export async function prepareRetryChatTurnContext(input: {
  workflowRoot: string;
  chatId: string;
  sessionPersonaSkillIds?: unknown;
  clientContext?: unknown;
}) {
  const context = await loadBaseChatTurnContext(input);
  const messages = await loadChatMessages(input.workflowRoot, input.chatId);
  const lastMessage = messages[messages.length - 1];

  if (!lastMessage || lastMessage.role !== "user") {
    throw new Error("当前没有可重试的失败对话。");
  }

  const messageMeta =
    lastMessage.meta && typeof lastMessage.meta === "object"
      ? (lastMessage.meta as Record<string, unknown>)
      : undefined;
  const mentionedSkillIds = coerceSkillIdList(messageMeta?.mention_skill_ids);
  const explicitMentionedSkills = (
    mentionedSkillIds.length > 0
      ? context.sessionPersonaSkills.filter((skill) =>
          mentionedSkillIds.includes(skill.id)
        )
      : findMentionedSkills(lastMessage.content, context.sessionPersonaSkills)
  ).filter((skill) => skill.enabled);

  return {
    ...context,
    input: lastMessage.content,
    messages,
    explicitMentionedSkills,
  };
}

async function loadBaseChatTurnContext(input: {
  workflowRoot: string;
  chatId?: string;
  sessionPersonaSkillIds?: unknown;
  clientContext?: unknown;
}) {
  const hasSessionPersonaSelection = Array.isArray(input.sessionPersonaSkillIds);
  const requestedSessionPersonaSkillIds = coerceSkillIdList(
    input.sessionPersonaSkillIds
  );

  let chatId = input.chatId;
  let session;

  if (!chatId) {
    session = await createChatSession({
      root: input.workflowRoot,
      purpose: "idea_incubation",
    });
    chatId = session.id;
  } else {
    session = await loadChatSession(input.workflowRoot, chatId);
    if (session.status === "archived") {
      session = await saveChatSession(input.workflowRoot, {
        ...session,
        status: "active",
      });
    }
  }

  const rawState = await loadChatState<Record<string, unknown>>(
    input.workflowRoot,
    chatId,
    {}
  );
  const state = mergeClientContext(rawState, input.clientContext);
  const normalized = await ensureChatProjectBindingConsistency({
    workflowRoot: input.workflowRoot,
    chatId,
    session,
    state,
  });
  const personaSkills = await ensureRoundtableSkills(input.workflowRoot);
  const persistedPersonaSkillIds = getActivePersonaSkillIds(normalized.state);
  const sessionPersonaSkillIds = hasSessionPersonaSelection
    ? requestedSessionPersonaSkillIds
    : persistedPersonaSkillIds;
  const sessionPersonaSkills = sessionPersonaSkillIds.length
    ? personaSkills.filter((skill) => sessionPersonaSkillIds.includes(skill.id))
    : [];

  return {
    chatId,
    session: normalized.session,
    state: normalized.state,
    sessionPersonaSkills,
  };
}

export function findPreviousAssistantMeta(
  messages: Awaited<ReturnType<typeof loadChatMessages>>
) {
  const previousAssistantMessage = messages
    .slice()
    .reverse()
    .find((message) => message.role === "assistant");

  if (
    !previousAssistantMessage?.meta ||
    typeof previousAssistantMessage.meta !== "object"
  ) {
    return undefined;
  }

  return previousAssistantMessage.meta as Record<string, unknown>;
}
