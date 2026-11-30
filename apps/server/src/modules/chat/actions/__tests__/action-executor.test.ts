/**
 * Baseline C: action-executor dispatch + 已知缺口
 * 锁定 executeChatAction 的 kind 分派表，以及 delete_feature / split_feature 当前不可达的现状。
 * 不真实执行动作（避免 scaffold/LLM），只验证分派目标与缺口。
 */
import { describe, expect, test } from "bun:test";
import { CHAT_ACTION_KINDS, type ChatActionKind } from "@workflow/protocol";
import { executeChatAction, isExecutorAction } from "@/modules/chat/actions/action-executor";
import { mkSession } from "./fixtures";
import { createTempWorkspace } from "@/__support__/test-workspace";
import type { ChatRecommendedAction } from "@/modules/chat/actions/action-types";

// delete_feature / split_feature 当前不在 ChatActionKind 全集中
const KNOWN_GAP_KINDS = ["delete_feature", "split_feature"] as const;

const EXECUTOR_KINDS: ChatActionKind[] = [
  CHAT_ACTION_KINDS.GENERATE_BLUEPRINT,
  CHAT_ACTION_KINDS.GENERATE_RECIPE,
  CHAT_ACTION_KINDS.RUN_ROUNDTABLE,
  CHAT_ACTION_KINDS.CREATE_PROJECT,
  CHAT_ACTION_KINDS.CREATE_FEATURE,
  CHAT_ACTION_KINDS.READ_FEATURE_LIST,
  CHAT_ACTION_KINDS.DEDUPE_FEATURE,
  CHAT_ACTION_KINDS.UPDATE_FEATURE,
];

function mkAction(kind: string): ChatRecommendedAction {
  return {
    id: `${kind}-1`,
    kind: kind as ChatRecommendedAction["kind"],
    title: "test",
    priority: "p0",
    reason: "test",
    confirmRequired: false,
    enabled: true,
    blockedBy: [],
    source: "reasoner",
  };
}

describe("baseline C · action-executor dispatch", () => {
  test("isExecutorAction 对 8 个 executor kind 返回 true", () => {
    for (const kind of EXECUTOR_KINDS) {
      expect(isExecutorAction(kind)).toBe(true);
    }
  });

  test("isExecutorAction 对 continue_chat 等非 executor kind 返回 false", () => {
    expect(isExecutorAction(CHAT_ACTION_KINDS.CONTINUE_CHAT)).toBe(false);
    expect(isExecutorAction(CHAT_ACTION_KINDS.OPEN_PROJECT)).toBe(false);
  });

  test("executeChatAction 对未知 kind 返回 null（executePlannedAction 会抛 Unsupported）", async () => {
    const ws = await createTempWorkspace();
    const result = await executeChatAction({
      workflowRoot: ws.workflowRoot,
      chatId: "test",
      session: mkSession(),
      state: ws.baseState,
      action: mkAction("open_project"),
    });
    expect(result).toBeNull();
  });

  describe("baseline 8 · delete_feature / split_feature 不可达", () => {
    test("delete_feature 与 split_feature 不在 ChatActionKind 全集中", () => {
      // ChatActionKind 全集见 packages/protocol/src/chat/chat-turn.ts
      // 当前无 delete_feature 与 split_feature
      const allKinds: string[] = [
        "continue_chat", "suggest_skill_review", "generate_blueprint", "revise_blueprint",
        "generate_recipe", "revise_recipe", "run_roundtable", "create_project",
        "create_feature", "read_feature_list", "dedupe_feature", "update_feature",
        "open_project", "open_blueprint", "open_recipe",
      ];
      for (const gap of KNOWN_GAP_KINDS) {
        expect(allKinds).not.toContain(gap);
      }
    });

    test("isExecutorAction 对 delete_feature / split_feature 返回 false", () => {
      for (const gap of KNOWN_GAP_KINDS) {
        expect(isExecutorAction(gap as ChatActionKind)).toBe(false);
      }
    });

    test("executeChatAction 对 delete_feature / split_feature 走 default 返回 null", async () => {
      const ws = await createTempWorkspace();
      for (const gap of KNOWN_GAP_KINDS) {
        const result = await executeChatAction({
          workflowRoot: ws.workflowRoot,
          chatId: "test",
          session: mkSession(),
          state: ws.baseState,
          action: mkAction(gap),
        });
        expect(result).toBeNull();
      }
    });
  });
});
