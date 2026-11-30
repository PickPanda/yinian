import {
  type ChatHistoryResponse,
  type ChatMessageResponse,
} from "@/services/client";
import {
  CHAT_ACTION_KINDS,
  CHAT_INTERACTION_MODES,
  CHAT_LLM_SOURCES,
} from "@workflow/protocol";
import { getDefaultStageMeta } from "../../utils/defaultStageMeta";
import { asStringArray } from "../../utils/startState";

export type ConversationMessage = {
  id: string;
  role: "user" | "assistant" | "skill";
  body: string;
  meta?: string;
  model?: string;
  speaker?: string;
  skillNames?: string[];
  project?: {
    id: string;
    name: string;
    root: string;
    workflowRoot?: string;
  };
};

export function findLatestUserMessageBody(messages: ConversationMessage[]) {
  return [...messages].reverse().find((message) => message.role === "user")
    ?.body;
}

export function getActivePersonaSkillIds(state: Record<string, unknown>) {
  return asStringArray(state.active_persona_skill_ids);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findMentionedPersonaIds(
  input: string,
  options: Array<{ id: string; name: string }>,
) {
  return options
    .filter((option) =>
      new RegExp(`(^|\\s)@${escapeRegExp(option.name)}(?=\\s|$)`).test(input),
    )
    .map((option) => option.id);
}

export function getModelLabel(value?: string) {
  if (!value) return "AI";

  const normalized = value.trim();
  if (!normalized) return "AI";

  const parts = normalized
    .split(/[/:@]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 2) return normalized;

  const source = parts[0];
  const model = parts.at(-1) ?? normalized;
  return source === model ? model : `${source} / ${model}`;
}

export function mapHistoryMessages(history: ChatHistoryResponse) {
  return history.messages
    .filter(
      (
        message,
      ): message is ChatHistoryResponse["messages"][number] & {
        role: "user" | "assistant" | "skill";
      } =>
        message.role === "user" ||
        message.role === "assistant" ||
        message.role === "skill",
    )
    .map(mapConversationMessage)
    .filter((message): message is ConversationMessage => Boolean(message));
}

export function mapConversationMessage(message: {
  id: string;
  role: string;
  content: string;
  speaker?: string;
  meta?: Record<string, unknown>;
}): ConversationMessage | null {
  if (message.role === "user") {
    const skillNames = asStringArray(
      message.meta?.mention_skill_names ?? message.meta?.skill_names,
    );
    return {
      id: message.id,
      role: "user",
      body: message.content,
      meta: skillNames.length ? `You · 人物：${skillNames.join("、")}` : "You",
    };
  }

  if (message.role === "assistant") {
    const projectId =
      typeof message.meta?.project_id === "string"
        ? message.meta.project_id
        : "";
    const projectName =
      typeof message.meta?.project_name === "string"
        ? message.meta.project_name
        : "";
    const projectRoot =
      typeof message.meta?.project_root === "string"
        ? message.meta.project_root
        : "";
    const projectWorkflowRoot =
      typeof message.meta?.project_workflow_root === "string"
        ? message.meta.project_workflow_root
        : undefined;
    return {
      id: message.id,
      role: "assistant",
      body: message.content,
      model: getModelLabel(
        typeof message.meta?.llm_source === "string"
          ? message.meta.llm_source
          : undefined,
      ),
      project:
        projectId && projectName && projectRoot
          ? {
              id: projectId,
              name: projectName,
              root: projectRoot,
              workflowRoot: projectWorkflowRoot,
            }
          : undefined,
    };
  }

  if (message.role === "skill") {
    return {
      id: message.id,
      role: "skill",
      body: message.content,
      model: getModelLabel(
        typeof message.meta?.llm_source === "string"
          ? message.meta.llm_source
          : undefined,
      ),
      speaker:
        typeof message.speaker === "string" && message.speaker.trim()
          ? message.speaker
          : "Founder Council",
      skillNames: [
        ...asStringArray(message.meta?.skill_names),
        ...(typeof message.meta?.skill_name === "string" &&
        message.meta.skill_name.trim()
          ? [message.meta.skill_name]
          : []),
      ].filter((item, index, array) => array.indexOf(item) === index),
    };
  }

  return null;
}

export function mapLastResult(
  history: ChatHistoryResponse,
): ChatMessageResponse | null {
  if (!history.last_result) return null;

  return {
    chatId: history.chatId,
    reply_md: "",
    state: history.state ?? {},
    stage: history.last_result.stage ?? "explore",
    stage_meta:
      history.last_result.stage_meta ??
      getDefaultStageMeta(history.last_result.stage ?? "explore"),
    clarity: history.last_result.clarity ?? 0,
    maturity: history.last_result.maturity ?? 0,
    next_action:
      history.last_result.next_action ?? CHAT_ACTION_KINDS.CONTINUE_CHAT,
    interaction_mode:
      history.last_result.interaction_mode ?? CHAT_INTERACTION_MODES.DISCUSSION,
    reasoning_summary: history.last_result.reasoning_summary,
    ui_hint: history.last_result.ui_hint,
    project_assessment: history.last_result.project_assessment,
    project_execution_assessment:
      history.last_result.project_execution_assessment,
    feature_snapshot: history.last_result.feature_snapshot,
    feature_prioritization: history.last_result.feature_prioritization,
    prompt_debug: history.last_result.prompt_debug,
    recommended_actions: history.last_result.recommended_actions ?? [],
    llm_source: history.last_result.llm_source ?? CHAT_LLM_SOURCES.UNKNOWN,
    action_buttons: history.last_result.action_buttons ?? [],
    questions: {
      critical: history.last_result.questions?.critical ?? [],
      optional: history.last_result.questions?.optional ?? [],
      suggested_focus: history.last_result.questions?.suggested_focus,
    },
  };
}
