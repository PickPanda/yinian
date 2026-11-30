/**
 * Baseline B: pending-action-orchestrator
 * 锁定 CREATE_PROJECT 的 pending → confirm → execute / cancel 状态机，以及 selectAutoRequestedAction 选择逻辑。
 * 不走 LLM，不跑真实 scaffold（CREATE_PROJECT execute happy-path 本次排除）。
 */
import { describe, expect, test } from "bun:test";
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
  CHAT_REQUESTED_ACTION_PLAN_STATUSES,
  CHAT_REQUESTED_ACTION_SOURCES,
  type ChatRecommendedAction,
} from "@workflow/protocol";
import {
  planRequestedAction,
  selectAutoRequestedAction,
  handlePendingActionDecision,
} from "@/modules/chat/actions/pending-action-orchestrator";
import { readPendingAction, clearPendingAction } from "@/modules/chat/actions/confirmation";
import { mkReasoner, mkStageMeta, mkSession, mkActionCandidate, mkProjectReadyState } from "./fixtures";
import { createTempWorkspace, seedBlueprint, seedRecipe } from "@/__support__/test-workspace";

describe("baseline B · pending-action-orchestrator", () => {
  describe("CREATE_PROJECT pending 状态机（baseline 7）", () => {
    test("未确认时进入 PENDING 并写入 pending_action", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      await seedBlueprint(ws.workflowRoot);
      await seedRecipe(ws.workflowRoot);
      const session = mkSession({ related: { blueprint_id: "bp-test", recipe_id: "recipe-test" } });
      const planned = await planRequestedAction({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        state: { ...ws.baseState, ...mkProjectReadyState() },
        source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
        requestedAction: { kind: CHAT_ACTION_KINDS.CREATE_PROJECT },
        confirmed: false,
      });
      expect(planned.status).toBe(CHAT_REQUESTED_ACTION_PLAN_STATUSES.PENDING);
      expect(planned.action.enabled).toBe(true);
      expect(readPendingAction(planned.nextState ?? {})).not.toBeNull();
    });

    test("确认后状态为 EXECUTE 并清理 pending_action", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      await seedBlueprint(ws.workflowRoot);
      await seedRecipe(ws.workflowRoot);
      const session = mkSession({ related: { blueprint_id: "bp-test", recipe_id: "recipe-test" } });
      const planned = await planRequestedAction({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        state: { ...ws.baseState, ...mkProjectReadyState() },
        source: CHAT_REQUESTED_ACTION_SOURCES.PENDING_ACTION,
        requestedAction: { kind: CHAT_ACTION_KINDS.CREATE_PROJECT },
        confirmed: true,
      });
      expect(planned.status).toBe(CHAT_REQUESTED_ACTION_PLAN_STATUSES.EXECUTE);
      expect(readPendingAction(planned.nextState ?? {})).toBeNull();
    });

    test("条件不满足时状态为 BLOCKED", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      const session = mkSession();
      const planned = await planRequestedAction({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        state: ws.baseState,
        source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
        requestedAction: { kind: CHAT_ACTION_KINDS.CREATE_PROJECT },
        confirmed: false,
      });
      expect(planned.status).toBe(CHAT_REQUESTED_ACTION_PLAN_STATUSES.BLOCKED);
      expect(planned.action.enabled).toBe(false);
    });

    test("cancel 决策后清理 pending_action 且不执行", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      await seedBlueprint(ws.workflowRoot);
      await seedRecipe(ws.workflowRoot);
      const session = mkSession({ related: { blueprint_id: "bp-test", recipe_id: "recipe-test" } });
      // 先进入 pending
      const pending = await planRequestedAction({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        state: { ...ws.baseState, ...mkProjectReadyState() },
        source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
        requestedAction: { kind: CHAT_ACTION_KINDS.CREATE_PROJECT },
        confirmed: false,
      });
      const pendingAction = readPendingAction(pending.nextState ?? {})!;
      expect(pendingAction).not.toBeNull();

      // cancel
      const cancelResult = await handlePendingActionDecision({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        nextState: pending.nextState!,
        pendingAction,
        result: {
          pending_action_decision: { decision: "cancel", payload_patch: {} },
        } as never,
        stageMeta: mkStageMeta(),
        recommendedActions: [],
        llmSource: "test",
        persistProgress: async ({ nextState, stage }) => {
          return { ...session, stage } as never;
        },
        buildDetailResponse: async () => ({ ok: true }),
      });
      expect(readPendingAction(cancelResult.nextState ?? {})).toBeNull();
    });
  });

  describe("selectAutoRequestedAction 选择逻辑", () => {
    function mkRecommendedAction(kind: string, enabled: boolean): ChatRecommendedAction {
      return {
        id: `${kind}-1`,
        kind: kind as ChatRecommendedAction["kind"],
        title: "test",
        priority: "p0",
        reason: "test",
        confirmRequired: false,
        enabled,
        blockedBy: [],
        source: "reasoner",
      };
    }

    test("存在 pending_action 时不选自动动作", () => {
      const selected = selectAutoRequestedAction({
        pendingAction: { kind: "create_project", title: "x", payload: {} },
        interactionMode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        featureIntentType: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
        recommendedActions: [mkRecommendedAction(CHAT_ACTION_KINDS.CREATE_FEATURE, true)],
      });
      expect(selected).toBeUndefined();
    });

    test("feature_intent_type=read 时选首个 enabled 的 READ_FEATURE_LIST", () => {
      const selected = selectAutoRequestedAction({
        pendingAction: null,
        interactionMode: CHAT_INTERACTION_MODES.DISCUSSION,
        featureIntentType: CHAT_FEATURE_INTENT_TYPES.READ,
        recommendedActions: [
          mkRecommendedAction(CHAT_ACTION_KINDS.READ_FEATURE_LIST, true),
        ],
      });
      expect(selected?.kind).toBe(CHAT_ACTION_KINDS.READ_FEATURE_LIST);
    });

    test("interaction_mode=action_requested 时选首个 enabled executor 动作", () => {
      const selected = selectAutoRequestedAction({
        pendingAction: null,
        interactionMode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        featureIntentType: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
        recommendedActions: [
          mkRecommendedAction(CHAT_ACTION_KINDS.DEDUPE_FEATURE, true),
        ],
      });
      expect(selected?.kind).toBe(CHAT_ACTION_KINDS.DEDUPE_FEATURE);
    });

    test("非 action_requested 且非 read 意图时不选自动动作", () => {
      const selected = selectAutoRequestedAction({
        pendingAction: null,
        interactionMode: CHAT_INTERACTION_MODES.DISCUSSION,
        featureIntentType: CHAT_FEATURE_INTENT_TYPES.NONE,
        recommendedActions: [mkRecommendedAction(CHAT_ACTION_KINDS.DEDUPE_FEATURE, true)],
      });
      expect(selected).toBeUndefined();
    });
  });
});
