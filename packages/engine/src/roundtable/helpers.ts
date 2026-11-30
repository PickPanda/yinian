import { SkillOpinionSchema, type SkillOpinion, type SkillSpec } from "@workflow/protocol";
import { safeParseJson } from "@workflow/llm";
import { summarizePromptMessages, summarizePromptState } from "../prompt-context";

export function buildSkillUserPrompt(input: {
  input_context: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
}) {
  const recentMessages = summarizePromptMessages(input.messages, {
    limit: 4,
    maxCharsPerMessage: 220,
  });
  const summarizedState = summarizePromptState(input.current_state);

  return `
本轮圆桌主题：

${input.input_context}

最近对话上下文：

${JSON.stringify(recentMessages, null, 2)}

当前结构化状态：

${JSON.stringify(summarizedState, null, 2)}

请从你的角色立场输出 SkillOpinionSchema JSON。
`;
}

export function buildPersonaUserPrompt(input: {
  input: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
}) {
  const recentMessages = summarizePromptMessages(input.messages, {
    limit: 4,
    maxCharsPerMessage: 220,
  });
  const summarizedState = summarizePromptState(input.current_state);

  return `
用户这次是直接点名让你发言。

用户输入：
${input.input}

最近对话上下文：
${JSON.stringify(recentMessages, null, 2)}

当前结构化状态：
${JSON.stringify(summarizedState, null, 2)}

请以你的身份，直接给出你的观点和建议。
`;
}

export function parseSkillOpinion(content: string, skill: SkillSpec) {
  const direct = SkillOpinionSchema.safeParse(
    normalizeSkillOpinionPayload(safeParseJson(content), skill)
  );

  if (direct.success) {
    return direct.data;
  }

  const extracted = extractJsonObject(content);
  if (!extracted) {
    return null;
  }

  const parsed = SkillOpinionSchema.safeParse(
    normalizeSkillOpinionPayload(safeParseJson(extracted), skill)
  );

  return parsed.success ? parsed.data : null;
}

export function sanitizePersonaReply(content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    return "";
  }

  const lines = trimmed
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return "";
  }

  return lines
    .filter((line, index) => index > 1 || !isPersonaDisclaimerLine(line))
    .join("\n")
    .trim();
}

export function buildSynthesis(opinions: SkillOpinion[]) {
  const summaries = opinions.map((item) => `${item.skill_name}：${item.summary}`).slice(0, 4);
  const consensus = dedupeStrings(opinions.flatMap((item) => item.suggestions)).slice(0, 5);
  const conflicts = dedupeStrings(opinions.flatMap((item) => item.risks)).slice(0, 3);

  const summary = summaries.join(" ").trim();
  const recommendedNextStep = consensus[0];
  if (!summary || !recommendedNextStep) {
    throw new Error("Roundtable synthesis requires valid summaries and consensus");
  }

  return {
    summary,
    consensus,
    conflicts,
    recommended_next_step: recommendedNextStep,
  };
}

function normalizeSkillOpinionPayload(value: unknown, skill: SkillSpec) {
  const record =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};

  const summary =
    typeof record.summary === "string" && record.summary.trim()
      ? record.summary.trim()
      : "";

  return {
    skill_id: skill.id,
    skill_name: skill.name,
    summary,
    observations: normalizeStringArray(record.observations),
    risks: normalizeStringArray(record.risks),
    suggestions: normalizeStringArray(record.suggestions),
    decision_impact:
      typeof record.decision_impact === "string" ? record.decision_impact : "",
    should_update_canvas:
      typeof record.should_update_canvas === "boolean"
        ? record.should_update_canvas
        : true,
  };
}

function normalizeStringArray(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (typeof value === "string" && value.trim()) {
    return value
      .split(/\n|[;；]/g)
      .map((item) => item.replace(/^[-*•]\s*/, "").trim())
      .filter(Boolean);
  }

  return [];
}

function isPersonaDisclaimerLine(line: string) {
  return (
    /^我以.+视角和你聊[，,。.]?$/u.test(line) ||
    /^我是.+[，,。.]?$/u.test(line) ||
    /^作为.+[，,。.]?$/u.test(line) ||
    /^基于公开(信息|言论)推断[，,。.]?$/u.test(line) ||
    /^非本人观点[，,。.]?$/u.test(line) ||
    /^以下基于公开(信息|言论)推断[，,。.]?$/u.test(line)
  );
}

function dedupeStrings(items: string[]) {
  return Array.from(new Set(items.map((item) => item.trim()).filter(Boolean)));
}

function extractJsonObject(content: string) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    return null;
  }

  return content.slice(start, end + 1);
}
