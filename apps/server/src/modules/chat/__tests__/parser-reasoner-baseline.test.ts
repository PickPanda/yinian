/**
 * Baseline I: parser / reasoner 关键词补全与路由现状
 * 锁定当前 parseChatTurnResult / buildChatReasonerOutput 对 Feature read/dedupe 等意图的处理。
 * 只测现状，不新增规则。
 */
import { describe, expect, test } from "bun:test";
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
  ChatTurnResultSchema,
  type ChatTurnResult,
} from "@workflow/protocol";
import { parseChatTurnResult } from "../../../../../../packages/engine/src/chat/parser/result-parser";
import { buildChatReasonerOutput } from "@/modules/chat/reasoner";

function mkTurnResultJson(overrides: Partial<ChatTurnResult> = {}): string {
  return JSON.stringify({
    reply_md: "test",
    stage: "explore",
    stage_meta: {
      stage: "explore",
      label: "探索阶段",
      objective: "",
      next_step: "",
      pending_signals: [],
      readiness: {
        blueprint_ready: false,
        recipe_ready: false,
        project_ready: false,
        blueprint_missing: [],
        recipe_missing: [],
        missing_requirements: [],
      },
    },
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
    ...overrides,
  });
}

describe("baseline I · parser/reasoner", () => {
  describe("parser · Feature read 关键词补全", () => {
    test("feature_intent_type=read 时补全 READ_FEATURE_LIST 动作", () => {
      const content = mkTurnResultJson({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ as never,
      });
      const parsed = parseChatTurnResult(content, { input: "看看当前有哪些 feature" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        const actions = parsed.data.recommended_actions;
        expect(actions.some((a) => a.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST)).toBe(true);
      }
    });

    test("read + 去重检查关键词 → read_mode=duplicates_only", () => {
      const content = mkTurnResultJson({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ as never,
      });
      const parsed = parseChatTurnResult(content, { input: "看下还有没有重复的 feature" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        const readAction = parsed.data.recommended_actions.find(
          (a) => a.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
        );
        expect(readAction?.payload?.read_mode).toBe("duplicates_only");
      }
    });

    test("read + 普通查询 → 无 read_mode", () => {
      const content = mkTurnResultJson({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ as never,
      });
      const parsed = parseChatTurnResult(content, { input: "列出当前 features" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        const readAction = parsed.data.recommended_actions.find(
          (a) => a.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
        );
        expect(readAction?.payload?.read_mode).toBeUndefined();
      }
    });
  });

  describe("parser · Feature dedupe 关键词补全", () => {
    test("execute intent + 去重关键词 → 补全 DEDUPE_FEATURE 动作", () => {
      const content = mkTurnResultJson({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE as never,
      });
      const parsed = parseChatTurnResult(content, { input: "帮我去重这些重复的 feature" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        const actions = parsed.data.recommended_actions;
        expect(actions.some((a) => a.kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE)).toBe(true);
      }
    });

    test("execute intent + 无去重关键词 → 不补全 DEDUPE", () => {
      const content = mkTurnResultJson({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE as never,
      });
      const parsed = parseChatTurnResult(content, { input: "随便做点什么" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(actionsHaveKind(parsed.data.recommended_actions, CHAT_ACTION_KINDS.DEDUPE_FEATURE)).toBe(false);
      }
    });

    test("none intent + 去重关键词 → 不补全（intent 不匹配）", () => {
      const content = mkTurnResultJson({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.NONE as never,
      });
      const parsed = parseChatTurnResult(content, { input: "去重这些重复的 feature" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(actionsHaveKind(parsed.data.recommended_actions, CHAT_ACTION_KINDS.DEDUPE_FEATURE)).toBe(false);
      }
    });
  });

  describe("parser · feature_intent_type 路由", () => {
    test("next_action=create_feature → feature_intent_type=execute", () => {
      const content = mkTurnResultJson({
        next_action: CHAT_ACTION_KINDS.CREATE_FEATURE as never,
      });
      const parsed = parseChatTurnResult(content, { input: "" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.feature_intent_type).toBe(CHAT_FEATURE_INTENT_TYPES.EXECUTE);
      }
    });

    test("recommended READ_FEATURE_LIST → feature_intent_type=read", () => {
      const content = mkTurnResultJson({
        recommended_actions: [
          { kind: CHAT_ACTION_KINDS.READ_FEATURE_LIST, title: "读", priority: "p0", reason: "r" },
        ] as never,
      });
      const parsed = parseChatTurnResult(content, { input: "" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.feature_intent_type).toBe(CHAT_FEATURE_INTENT_TYPES.READ);
      }
    });
  });

  describe("parser · questions.critical 上限", () => {
    test("critical 超过 2 个时只保留前 2 个，且解析成功", () => {
      const content = mkTurnResultJson({
        questions: {
          critical: ["问题一", "问题二", "问题三"],
          optional: ["可选问题"],
        } as never,
      });
      const parsed = parseChatTurnResult(content, { input: "" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.questions.critical).toEqual(["问题一", "问题二"]);
        expect(parsed.data.questions.optional).toEqual(["可选问题"]);
      }
    });

    test("critical 恰好 2 个时保持不变", () => {
      const content = mkTurnResultJson({
        questions: {
          critical: ["问题一", "问题二"],
          optional: [],
        } as never,
      });
      const parsed = parseChatTurnResult(content, { input: "" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.questions.critical).toEqual(["问题一", "问题二"]);
      }
    });

    test("critical 缺省时仍为空数组（行为兼容）", () => {
      const content = mkTurnResultJson();
      const parsed = parseChatTurnResult(content, { input: "" });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.questions.critical).toEqual([]);
      }
    });
  });

  describe("reasoner · recommended_actions 收口", () => {
    test("read intent 补全 READ_FEATURE_LIST（若缺失）", () => {
      const reasoner = buildChatReasonerOutput({
        interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ,
        recommended_actions: [],
        next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
      });
      expect(
        reasoner.recommended_actions.some((a) => a.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST)
      ).toBe(true);
    });

    test("govern intent 过滤掉 feature executor 动作", () => {
      const reasoner = buildChatReasonerOutput({
        interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.GOVERN,
        recommended_actions: [
          { kind: CHAT_ACTION_KINDS.CREATE_FEATURE, title: "x", priority: "p0", reason: "r" },
          { kind: CHAT_ACTION_KINDS.CONTINUE_CHAT, title: "y", priority: "p1", reason: "r" },
        ] as never,
        next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
      });
      expect(reasoner.recommended_actions.every((a) => a.kind !== CHAT_ACTION_KINDS.CREATE_FEATURE)).toBe(true);
    });

    test("action_requested + next_action=create_feature → 合成 CREATE_FEATURE", () => {
      const reasoner = buildChatReasonerOutput({
        interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
        recommended_actions: [],
        next_action: CHAT_ACTION_KINDS.CREATE_FEATURE,
      });
      expect(
        reasoner.recommended_actions.some((a) => a.kind === CHAT_ACTION_KINDS.CREATE_FEATURE)
      ).toBe(true);
    });

    test("action_requested + create_feature + 非 execute intent → 不合成（guarded）", () => {
      const reasoner = buildChatReasonerOutput({
        interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ,
        recommended_actions: [],
        next_action: CHAT_ACTION_KINDS.CREATE_FEATURE,
      });
      expect(
        reasoner.recommended_actions.some((a) => a.kind === CHAT_ACTION_KINDS.CREATE_FEATURE)
      ).toBe(false);
    });
  });
});

describe("pre-phase-2 · questions array compatibility", () => {
  test("Test 1: array 两项 → critical 空，optional 保留全部，parse 成功", () => {
    const content = mkTurnResultJson({
      questions: ["问题1", "问题2"] as never,
    });
    const parsed = parseChatTurnResult(content, { input: "" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.questions.critical).toEqual([]);
      expect(parsed.data.questions.optional).toEqual(["问题1", "问题2"]);
    }
  });

  test("Test 2: 空数组 → canonical 合法", () => {
    const content = mkTurnResultJson({
      questions: [] as never,
    });
    const parsed = parseChatTurnResult(content, { input: "" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.questions.critical).toEqual([]);
      expect(parsed.data.questions.optional).toEqual([]);
    }
  });

  test("Test 3: canonical object 不回归", () => {
    const content = mkTurnResultJson({
      questions: {
        critical: ["A", "B"],
        optional: ["C"],
      } as never,
    });
    const parsed = parseChatTurnResult(content, { input: "" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.questions.critical).toEqual(["A", "B"]);
      expect(parsed.data.questions.optional).toEqual(["C"]);
    }
  });

  test("Test 4: critical > 2 仍按 Task 1.2 行为截断（不回归）", () => {
    const content = mkTurnResultJson({
      questions: {
        critical: ["A", "B", "C"],
        optional: [],
      } as never,
    });
    const parsed = parseChatTurnResult(content, { input: "" });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.questions.critical).toEqual(["A", "B"]);
      expect(parsed.data.questions.optional).toEqual([]);
    }
  });

  test("Test 5: primitive string 不被过度修复（继续 reject）", () => {
    const content = mkTurnResultJson({
      questions: "问题" as never,
    });
    const parsed = parseChatTurnResult(content, { input: "" });
    expect(parsed.success).toBe(false);
  });
});

describe("baseline I · ChatTurnResultSchema questions.critical backstop", () => {
  function mkTurnResultPayload() {
    return JSON.parse(mkTurnResultJson()) as Record<string, unknown>;
  }

  test("critical 超过 2 个时 Schema 直接判定为不合法", () => {
    const payload = mkTurnResultPayload();
    const result = ChatTurnResultSchema.safeParse({
      ...payload,
      questions: { critical: ["a", "b", "c"], optional: [] },
    });
    expect(result.success).toBe(false);
  });

  test("critical 恰好 2 个时 Schema 判定为合法", () => {
    const payload = mkTurnResultPayload();
    const result = ChatTurnResultSchema.safeParse({
      ...payload,
      questions: { critical: ["a", "b"], optional: [] },
    });
    expect(result.success).toBe(true);
  });
});

function actionsHaveKind(
  actions: ChatTurnResult["recommended_actions"],
  kind: string
) {
  return actions.some((a) => a.kind === kind);
}
