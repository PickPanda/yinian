/**
 * 人物提及处理层：
 * 负责处理人物触发的独立回复链路，并同步相关会话状态。
 */
import {
  appendChatMessage,
  enforceActiveChatSessionLimit,
  loadChatMessages,
  loadChatSession,
  saveChatSession,
  saveChatState,
} from "@workflow/workspace";
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
  CHAT_LLM_SOURCE_PREFIXES,
} from "@workflow/protocol";
import { runPersonaReply } from "@workflow/engine";
import { getActivePersonaSkillIds } from "./persona-state";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";
import { resolveStageMeta } from "../stage";

export async function handlePersonaMentions(input: {
  workflowRoot: string;
  chatId: string;
  input: string;
  state: Record<string, unknown>;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  messages: Awaited<ReturnType<typeof loadChatMessages>>;
  mentionedSkills: Awaited<ReturnType<typeof ensureRoundtableSkills>>;
  personaState: Record<string, unknown>;
  previousAssistantMeta?: Record<string, unknown>;
}) {
  const appendedMessages = [];

  for (const skill of input.mentionedSkills) {
    const personaReply = await runPersonaReply({
      skill,
      input: input.input,
      messages: input.messages,
      current_state: input.state,
    });

    const message = await appendChatMessage(input.workflowRoot, input.chatId, {
      role: "skill",
      speaker: skill.name,
      content: personaReply.content,
      meta: {
        kind: "persona_reply",
        skill_id: skill.id,
        skill_name: skill.name,
        skill_kind: skill.kind,
        skill_title: skill.title,
        llm_source: `${CHAT_LLM_SOURCE_PREFIXES.PERSONA}/${personaReply.llm_source}`,
        mentions: input.mentionedSkills.map((item) => item.id),
        stage:
          typeof input.previousAssistantMeta?.stage === "string"
            ? input.previousAssistantMeta.stage
            : input.session.stage,
        clarity:
          typeof input.previousAssistantMeta?.clarity === "number"
            ? input.previousAssistantMeta.clarity
            : 0,
        maturity:
          typeof input.previousAssistantMeta?.maturity === "number"
            ? input.previousAssistantMeta.maturity
            : 0,
        next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
        stage_meta: resolveStageMeta({
          meta: input.previousAssistantMeta,
          state: input.state,
          fallbackStage: input.session.stage,
          fallbackNextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
        }),
        questions: input.previousAssistantMeta?.questions ?? {
          critical: [],
          optional: [],
        },
        interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.NONE,
        reasoning_summary: undefined,
        recommended_actions: [],
        action_buttons: [],
      },
    });

    appendedMessages.push(message);
  }

  const primaryMessage = appendedMessages[0];
  if (!primaryMessage) {
    throw new Error("No mentioned skill found");
  }

  await saveChatSession(input.workflowRoot, {
    ...input.session,
    status: "active",
  });
  await saveChatState(input.workflowRoot, input.chatId, input.personaState);
  await enforceActiveChatSessionLimit(input.workflowRoot, undefined, 20);

  return {
    chatId: input.chatId,
    message: primaryMessage,
    messages: appendedMessages,
    reply_md: primaryMessage.content,
    reply_role: "skill" as const,
    speaker: primaryMessage.speaker,
    state: input.personaState,
    session_persona_skill_ids: getActivePersonaSkillIds(input.personaState),
    stage:
      typeof input.previousAssistantMeta?.stage === "string"
        ? input.previousAssistantMeta.stage
        : input.session.stage,
    stage_meta: resolveStageMeta({
      meta: input.previousAssistantMeta,
      state: input.state,
      fallbackStage: input.session.stage,
      fallbackNextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
    }),
    clarity:
      typeof input.previousAssistantMeta?.clarity === "number"
        ? input.previousAssistantMeta.clarity
        : 0,
    maturity:
      typeof input.previousAssistantMeta?.maturity === "number"
        ? input.previousAssistantMeta.maturity
        : 0,
    next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
    interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
    feature_intent_type: CHAT_FEATURE_INTENT_TYPES.NONE,
    reasoning_summary: undefined,
    recommended_actions: [],
    action_buttons: [],
    questions: input.previousAssistantMeta?.questions ?? {
      critical: [],
      optional: [],
    },
    llm_source:
      appendedMessages.length > 1
        ? `${CHAT_LLM_SOURCE_PREFIXES.PERSONA}/multi`
        : String(
            primaryMessage.meta?.llm_source ??
              `${CHAT_LLM_SOURCE_PREFIXES.PERSONA}/unknown`
          ),
  };
}
