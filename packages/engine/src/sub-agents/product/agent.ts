import {
  buildMessages,
  runLLM,
  safeParseJson,
} from "@workflow/llm";
import {
  summarizePromptMessages,
  summarizePromptState,
} from "../../prompt-context";
import { PRODUCT_AGENT_PROMPT } from "./prompt";
import { parseProductAgentResult } from "./contract";
export type { ProductAgentResult, ProductAgentOperationPlan } from "./contract";

export async function runProductAgent(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  blueprint?: Record<string, unknown> | null;
  current_product_direction?: Record<string, unknown> | null;
}) {
  const response = await runLLM({
    profile: "strong_reasoning",
    responseFormat: "json",
    temperature: 0.3,
    messages: buildMessages({
      system: PRODUCT_AGENT_PROMPT,
      user: buildProductAgentUserPrompt(input),
    }),
  });
  const parsed = parseProductAgentResult(safeParseJson(response.content));
  if (!parsed) {
    throw new Error("Product Agent returned invalid structured result");
  }

  return {
    result: parsed,
    llm_source: response.provider,
  };
}

function buildProductAgentUserPrompt(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  blueprint?: Record<string, unknown> | null;
  current_product_direction?: Record<string, unknown> | null;
}) {
  return `
当前委托目标：
${input.goal}

当前委托原因：
${input.reason}

用户本轮输入：
${input.user_input ?? ""}

最近对话摘要：
${JSON.stringify(
    summarizePromptMessages(input.messages, {
      limit: 4,
      maxCharsPerMessage: 220,
    }),
    null,
    2
  )}

当前结构化状态摘要：
${JSON.stringify(summarizePromptState(input.current_state), null, 2)}

当前 Blueprint 摘要：
${JSON.stringify(input.blueprint ?? null, null, 2)}

当前 Product Direction 摘要：
${JSON.stringify(input.current_product_direction ?? null, null, 2)}

请基于以上上下文输出 ProductAgentResult JSON。
`;
}
