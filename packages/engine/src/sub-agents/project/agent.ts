import {
  buildMessages,
  runLLM,
  safeParseJson,
} from "@workflow/llm";
import {
  summarizePromptMessages,
  summarizePromptState,
} from "../../prompt-context";
import { PROJECT_AGENT_PROMPT } from "./prompt";
import { parseProjectAgentResult } from "./contract";
export type { ProjectAgentResult, ProjectAgentOperationPlan } from "./contract";

export async function runProjectAgent(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  project_runtime?: Record<string, unknown> | null;
  feature_backlog?: Record<string, unknown> | null;
  project_adoption?: Record<string, unknown> | null;
  project_governance?: Record<string, unknown> | null;
}) {
  const response = await runLLM({
    profile: "strong_reasoning",
    responseFormat: "json",
    temperature: 0.2,
    messages: buildMessages({
      system: PROJECT_AGENT_PROMPT,
      user: buildProjectAgentUserPrompt(input),
    }),
  });
  const parsed = parseProjectAgentResult(safeParseJson(response.content));
  if (!parsed) {
    throw new Error("Project Agent returned invalid structured result");
  }

  return {
    result: parsed,
    llm_source: response.provider,
  };
}

function buildProjectAgentUserPrompt(input: {
  goal: string;
  reason: string;
  user_input?: string;
  messages?: Array<{ role: string; content: string }>;
  current_state?: Record<string, unknown>;
  project_runtime?: Record<string, unknown> | null;
  feature_backlog?: Record<string, unknown> | null;
  project_adoption?: Record<string, unknown> | null;
  project_governance?: Record<string, unknown> | null;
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

当前项目运行时摘要：
${JSON.stringify(input.project_runtime ?? null, null, 2)}

当前 Feature Backlog 摘要：
${JSON.stringify(input.feature_backlog ?? null, null, 2)}

当前 Project Adoption 摘要：
${JSON.stringify(input.project_adoption ?? null, null, 2)}

当前 Project Governance 摘要：
${JSON.stringify(input.project_governance ?? null, null, 2)}

请基于以上上下文输出 ProjectAgentResult JSON。
`;
}
