/**
 * 圆桌讨论编排层：
 * 负责发起 roundtable 讨论，并把结果写回当前 chat 会话。
 */
import {
  appendChatMessage,
  enforceActiveChatSessionLimit,
  loadChatMessages,
  loadChatState,
  saveChatSession,
} from "@workflow/workspace";
import { CHAT_ACTION_KINDS } from "@workflow/protocol";
import { runRoundtable } from "@workflow/engine";
import { readTrimmedString } from "../../../shared/value-readers";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";
import { resolveStageMeta } from "../stage";
import { ensureActiveChatSession } from "../session/session-management";

export async function createRoundtableDiscussion(input: {
  workflowRoot: string;
  chatId: string;
  requestedSkillIds: string[];
  inputContext?: string;
}) {
  let session = await ensureActiveChatSession(input.workflowRoot, input.chatId);
  const messages = await loadChatMessages(input.workflowRoot, input.chatId);
  const state = await loadChatState<Record<string, unknown>>(
    input.workflowRoot,
    input.chatId,
    {}
  );
  const availableSkills = await ensureRoundtableSkills(input.workflowRoot);
  const selectedSkills = (
    input.requestedSkillIds.length
      ? availableSkills.filter((skill) => input.requestedSkillIds.includes(skill.id))
      : availableSkills
  ).filter((skill) => skill.enabled);

  if (!selectedSkills.length) {
    throw new Error("No enabled roundtable skills selected");
  }

  const previousAssistantMeta = [...messages]
    .reverse()
    .find((message) => message.role === "assistant")?.meta;

  const roundtable = await runRoundtable({
    idea_id: input.chatId,
    input_context:
      input.inputContext?.trim() || buildRoundtableInputContext(messages, state),
    skills: selectedSkills,
    messages,
    current_state: state,
  });

  const llmSource = formatRoundtableSource(roundtable.llm_sources);
  const message = await appendChatMessage(input.workflowRoot, input.chatId, {
    role: "skill",
    speaker: "Founder Council",
    content: renderRoundtableMessage(roundtable.run),
    meta: {
      kind: "roundtable",
      llm_source: llmSource,
      roundtable: roundtable.run,
      skill_ids: selectedSkills.map((skill) => skill.id),
      skill_names: selectedSkills.map((skill) => skill.name),
      stage:
        typeof previousAssistantMeta?.stage === "string"
          ? previousAssistantMeta.stage
          : session.stage,
      clarity:
        typeof previousAssistantMeta?.clarity === "number"
          ? previousAssistantMeta.clarity
          : 0,
      maturity:
        typeof previousAssistantMeta?.maturity === "number"
          ? previousAssistantMeta.maturity
          : 0,
      next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
      stage_meta: resolveStageMeta({
        meta:
          previousAssistantMeta && typeof previousAssistantMeta === "object"
            ? previousAssistantMeta
            : undefined,
        state,
        fallbackStage: session.stage,
        fallbackNextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
      }),
      questions: previousAssistantMeta?.questions ?? {
        critical: [],
        optional: [],
      },
      action_buttons: previousAssistantMeta?.action_buttons ?? [],
    },
  });

  session = await saveChatSession(input.workflowRoot, {
    ...session,
    status: "active",
  });
  await enforceActiveChatSessionLimit(input.workflowRoot, undefined, 20);

  return {
    chatId: input.chatId,
    message,
    state,
    roundtable: roundtable.run,
    llm_source: llmSource,
  };
}

function buildRoundtableInputContext(
  messages: Array<{ role: string; content: string }>,
  state: Record<string, unknown>
) {
  const summary = readTrimmedString(state.summary);
  const inferredGoal = readTrimmedString(state.inferred_goal);
  const lastUserMessage =
    [...messages].reverse().find((message) => message.role === "user")?.content ??
    "";

  return summary || inferredGoal || lastUserMessage || "请围绕当前方向做一轮圆桌讨论。";
}

function formatRoundtableSource(sources: string[]) {
  if (!sources.length) {
    return "founder-council/local_fallback";
  }

  if (sources.length === 1) {
    return `founder-council/${sources[0]}`;
  }

  return `founder-council/${sources.join("+")}`;
}

function renderRoundtableMessage(run: {
  opinions: Array<{
    skill_name: string;
    summary: string;
    observations: string[];
    risks: string[];
    suggestions: string[];
  }>;
  synthesis: {
    summary: string;
    consensus: string[];
    conflicts: string[];
    recommended_next_step: string;
  };
}) {
  const lines = [
    "Founder Council 圆桌会议",
    "",
    `参与人物：${run.opinions.map((item) => item.skill_name).join("、")}`,
    "",
    "综合结论",
    run.synthesis.summary,
    "",
    "共识",
    ...toBulletLines(run.synthesis.consensus),
    "",
    "关键分歧 / 风险",
    ...toBulletLines(run.synthesis.conflicts),
    "",
    "建议下一步",
    ...toBulletLines([run.synthesis.recommended_next_step]),
  ];

  for (const opinion of run.opinions) {
    lines.push(
      "",
      `${opinion.skill_name}`,
      opinion.summary,
      ...sectionLines("观察", opinion.observations),
      ...sectionLines("风险", opinion.risks),
      ...sectionLines("建议", opinion.suggestions)
    );
  }

  return lines.filter(Boolean).join("\n");
}

function sectionLines(title: string, items: string[]) {
  return [title, ...toBulletLines(items)];
}

function toBulletLines(items: string[]) {
  if (!items.length) {
    return ["- 暂无"];
  }

  return items.map((item) => `- ${item}`);
}
