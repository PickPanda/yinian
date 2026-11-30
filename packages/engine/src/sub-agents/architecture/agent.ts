import {
  buildMessages,
  runLLM,
  safeParseJson,
} from "@workflow/llm";
import {
  summarizePromptMessages,
  summarizePromptState,
} from "../../prompt-context";
import { ARCHITECTURE_AGENT_PROMPT } from "./prompt";
import { parseArchitectureAgentResult } from "./contract";
export type {
  ArchitectureAgentResult,
  ArchitectureAgentOperationPlan,
} from "./contract";

export async function runArchitectureAgent(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  blueprint?: Record<string, unknown> | null;
  recipe?: Record<string, unknown> | null;
  project_runtime?: Record<string, unknown> | null;
  current_architecture_direction?: Record<string, unknown> | null;
  current_repo_layout?: Record<string, unknown> | null;
  current_engineering_direction?: Record<string, unknown> | null;
}) {
  const response = await runLLM({
    profile: "strong_reasoning",
    responseFormat: "json",
    temperature: 0.2,
    messages: buildMessages({
      system: ARCHITECTURE_AGENT_PROMPT,
      user: buildArchitectureUserPrompt(input),
    }),
  });
  const parsed = parseArchitectureAgentResult(safeParseJson(response.content));
  if (!parsed) {
    throw new Error("Architecture Agent returned invalid structured result");
  }

  return {
    result: parsed,
    llm_source: response.provider,
  };
}

function buildArchitectureUserPrompt(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  blueprint?: Record<string, unknown> | null;
  recipe?: Record<string, unknown> | null;
  project_runtime?: Record<string, unknown> | null;
  current_architecture_direction?: Record<string, unknown> | null;
  current_repo_layout?: Record<string, unknown> | null;
  current_engineering_direction?: Record<string, unknown> | null;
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

当前 Recipe 摘要：
${JSON.stringify(input.recipe ?? null, null, 2)}

当前项目运行时摘要：
${JSON.stringify(input.project_runtime ?? null, null, 2)}

当前 Architecture Direction 摘要：
${JSON.stringify(input.current_architecture_direction ?? null, null, 2)}

当前 Repo 布局摘要：
${JSON.stringify(input.current_repo_layout ?? null, null, 2)}

当前 Engineering Direction 摘要：
${JSON.stringify(input.current_engineering_direction ?? null, null, 2)}

请基于以上上下文输出 ArchitectureAgentResult JSON。
`;
}
