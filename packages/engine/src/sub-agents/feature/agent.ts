import {
  buildMessages,
  runLLM,
  safeParseJson,
} from "@workflow/llm";
import {
  summarizePromptMessages,
  summarizePromptState,
} from "../../prompt-context";
import { FEATURE_AGENT_PROMPT } from "./prompt";
import { parseFeatureAgentResult } from "./contract";
export type { FeatureAgentResult } from "./contract";

export async function runFeatureAgent(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  blueprint?: Record<string, unknown> | null;
  feature_snapshot?: Record<string, unknown> | null;
  feature_context?: Record<string, unknown> | null;
}) {
  const response = await runLLM({
    profile: "strong_reasoning",
    responseFormat: "json",
    temperature: 0.2,
    messages: buildMessages({
      system: FEATURE_AGENT_PROMPT,
      user: buildFeatureAgentUserPrompt(input),
    }),
  });
  const raw = safeParseJson(response.content);
  const parsed = parseFeatureAgentResult(raw);
  if (!parsed) {
    throw new Error("Feature Agent returned invalid structured result");
  }

  return {
    result: parsed,
    llm_source: response.provider,
  };
}

function buildFeatureAgentUserPrompt(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  blueprint?: Record<string, unknown> | null;
  feature_snapshot?: Record<string, unknown> | null;
  feature_context?: Record<string, unknown> | null;
}) {
  return `
当前委托目标：
${input.goal}

委托原因：
${input.reason}

用户本轮输入：
${input.user_input ?? ""}

最近对话：
${JSON.stringify(
    summarizePromptMessages(input.messages, {
      limit: 4,
      maxCharsPerMessage: 220,
    }),
    null,
    2
  )}

当前结构化状态：
${JSON.stringify(summarizePromptState(input.current_state), null, 2)}

当前蓝图摘要：
${JSON.stringify(input.blueprint ?? null, null, 2)}

当前真实 Feature 快照：
${JSON.stringify(input.feature_snapshot ?? null, null, 2)}

当前来自 .yinian 与项目根目录浅层分析的运行时摘要：
${JSON.stringify(input.feature_context ?? null, null, 2)}

请输出 FeatureAgentResult JSON。
`;
}
