/**
 * @workflow/llm 模块 mock（test-only，不得被生产代码依赖）。
 *
 * 仅用于 executor / integration 测试需要走 composeGroundedReply / runLLM 的场景。
 * 用 bun:test 的 mock.module 替换 @workflow/llm，让 runLLM 返回 canned JSON，
 * 同时保留真实的 buildMessages / safeParseJson 以保证下游解析正常。
 *
 * 使用：
 *   import { setupLlmMock } from "@/__support__/llm-mock";
 *   beforeAll(() => setupLlmMock());
 *
 * 注意：mock.module 对整个进程生效，需在全量测试中检查污染。
 */
import { mock } from "bun:test";
import type { RunLLMParams, RunLLMResult, LLMMessage } from "@workflow/llm";

function realBuildMessages(input: {
  system?: string;
  user: string;
  history?: LLMMessage[];
}): LLMMessage[] {
  const messages: LLMMessage[] = [];
  if (input.system) messages.push({ role: "system", content: input.system });
  if (input.history?.length) messages.push(...input.history);
  messages.push({ role: "user", content: input.user });
  return messages;
}

function realSafeParseJson<T = unknown>(content: string): T {
  try {
    return JSON.parse(content) as T;
  } catch {
    const start = content.indexOf("{");
    if (start === -1) throw new Error("Invalid JSON from LLM");
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < content.length; i++) {
      const char = content[i];
      if (escaped) { escaped = false; continue; }
      if (char === "\\") { escaped = true; continue; }
      if (char === '"') { inString = !inString; continue; }
      if (inString) continue;
      if (char === "{") depth++;
      if (char === "}") depth--;
      if (depth === 0) return JSON.parse(content.slice(start, i + 1)) as T;
    }
    throw new Error("Invalid JSON from LLM");
  }
}

export type LlmMockResponder = (params: RunLLMParams) => RunLLMResult | Promise<RunLLMResult>;

/**
 * 安装 @workflow/llm 模块 mock。
 * 默认对所有 profile 返回一个有效的 {"reply_md":"..."} JSON，
 * 使 composeGroundedReply 走成功路径而非 fallback。
 */
export function setupLlmMock(responder?: LlmMockResponder) {
  const defaultResponder: LlmMockResponder = (params) => {
    // strong_reasoning → ChatTurnResult JSON；default → grounded reply JSON
    if (params.profile === "strong_reasoning") {
      return {
        content: JSON.stringify({
          reply_md: "test reply",
          stage: "explore",
          stage_meta: { stage: "explore", label: "探索阶段", objective: "", next_step: "", pending_signals: [], readiness: { blueprint_ready: false, recipe_ready: false, project_ready: false, blueprint_missing: [], recipe_missing: [], missing_requirements: [] } },
          clarity: 50,
          maturity: 30,
          state_patch: { changed: false, confidence: 0.8, patch: {} },
          agent_results: [],
          next_action: "continue_chat",
          interaction_mode: "discussion",
          feature_intent_type: "none",
          recommended_actions: [],
          pending_action_decision: { decision: "none", payload_patch: {} },
          delegation_intents: [],
          action_buttons: [],
        }),
        provider: "openai",
        model: "test",
      };
    }
    return {
      content: JSON.stringify({ reply_md: "executed ok" }),
      provider: "openai",
      model: "test",
    };
  };

  const activeResponder = responder ?? defaultResponder;

  mock.module("@workflow/llm", () => ({
    buildMessages: realBuildMessages,
    safeParseJson: realSafeParseJson,
    runLLM: async (params: RunLLMParams): Promise<RunLLMResult> => {
      return activeResponder(params);
    },
  }));
}
