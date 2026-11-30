import {
  ChatUiHintSchema,
  type ChatStage,
} from "@workflow/protocol";
import {
  inferResponseClarity,
  inferResponseMaturity,
} from "./state-enrichment";

export function normalizeChatQuestions(value: unknown) {
  // 兼容真实 LLM 漂移：把 `questions: ["问题1", "问题2"]` 归一化为 canonical
  // object。array 未表达 critical/optional 语义，保守映射到 optional，不擅自
  // 提升为 critical。非 string 元素被过滤以保持 canonical 形态合法。
  if (Array.isArray(value)) {
    return {
      critical: [],
      optional: value.filter(
        (item): item is string => typeof item === "string",
      ),
    };
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const record = value as Record<string, unknown>;
  return {
    ...record,
    critical: Array.isArray(record.critical)
      ? record.critical.slice(0, 2)
      : record.critical,
    suggested_focus:
      typeof record.suggested_focus === "string"
        ? record.suggested_focus
        : undefined,
  };
}

export function normalizeUiHint(value: unknown) {
  const parsed = ChatUiHintSchema.safeParse(value);
  return parsed.success ? parsed.data : undefined;
}

export function extractJsonObject(content: string) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    return null;
  }

  return content.slice(start, end + 1);
}

export function readRawLlmStage(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  const stage = (value as Record<string, unknown>).stage;
  return typeof stage === "string" && stage.trim() ? stage.trim() : undefined;
}

export function normalizeChatClarity(
  value: unknown,
  state?: Record<string, unknown>,
) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(100, value));
  }

  return inferResponseClarity(state);
}

export function normalizeChatMaturity(
  value: unknown,
  stage: ChatStage,
  state?: Record<string, unknown>,
) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.min(100, value));
  }

  return inferResponseMaturity(stage, state);
}
