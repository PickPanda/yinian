/**
 * Baseline D: feature-action-executor → runtime 桥接
 * 只验证 executor 正确调用 runtime 并回写 state/messages，不重复 runtime 内部细节。
 * 需要 mock LLM（appendExecutorAssistantMessage → composeGroundedReply）+ 真实 chat session。
 */
import { describe, expect, test, beforeAll } from "bun:test";
import { createChatSession, loadChatState } from "@workflow/workspace";
import {
  CHAT_ACTION_KINDS,
} from "@workflow/protocol";
import {
  executeCreateFeatureAction,
  executeReadFeatureListAction,
  executeDedupeFeatureAction,
  executeUpdateFeatureAction,
} from "@/modules/chat/actions/feature-action-executor";
import { setupLlmMock } from "@/__support__/llm-mock";
import { createTempWorkspace, seedFeature } from "@/__support__/test-workspace";
import { mkFeatureCandidate } from "@/modules/chat/actions/__tests__/fixtures";
import type { ChatRecommendedAction } from "@/modules/chat/actions/action-types";

function mkAction(kind: string, payload?: Record<string, unknown>): ChatRecommendedAction {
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
    payload,
  };
}

describe("baseline D · feature-action-executor 桥接", () => {
  beforeAll(() => setupLlmMock());

  test("executeCreateFeatureAction 调 commitFeatureCandidates 并回写 state（upsert 现状）", async () => {
    const ws = await createTempWorkspace();
    const session = await createChatSession({
      root: ws.workflowRoot,
      purpose: "idea_incubation",
    });
    const result = await executeCreateFeatureAction({
      workflowRoot: ws.workflowRoot,
      chatId: session.id,
      session,
      state: ws.baseState,
      action: mkAction(CHAT_ACTION_KINDS.CREATE_FEATURE, {
        feature_candidates: [mkFeatureCandidate("Auth Login", "登录")],
        feature_candidates_source: "feature_agent",
      }),
    });
    expect(result.kind).toBe(CHAT_ACTION_KINDS.CREATE_FEATURE);
    expect(result.messages).toHaveLength(1);
    expect(result.feature_snapshot.created_count).toBe(1);
    // state 回写
    const savedState = await loadChatState(ws.workflowRoot, session.id, {} as never);
    expect(savedState.feature_snapshot).toBeDefined();
  });

  test("executeCreateFeatureAction 空 candidates 抛错", async () => {
    const ws = await createTempWorkspace();
    const session = await createChatSession({
      root: ws.workflowRoot,
      purpose: "idea_incubation",
    });
    await expect(
      executeCreateFeatureAction({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        state: ws.baseState,
        action: mkAction(CHAT_ACTION_KINDS.CREATE_FEATURE, {
          feature_candidates: [],
          feature_candidates_source: "feature_agent",
        }),
      })
    ).rejects.toThrow(/authoritative feature_candidates/);
  });

  test("executeCreateFeatureAction 非 trusted source 抛错", async () => {
    const ws = await createTempWorkspace();
    const session = await createChatSession({
      root: ws.workflowRoot,
      purpose: "idea_incubation",
    });
    await expect(
      executeCreateFeatureAction({
        workflowRoot: ws.workflowRoot,
        chatId: session.id,
        session,
        state: ws.baseState,
        action: mkAction(CHAT_ACTION_KINDS.CREATE_FEATURE, {
          feature_candidates: [mkFeatureCandidate("X")],
          feature_candidates_source: "unknown",
        }),
      })
    ).rejects.toThrow(/trusted feature_candidates source/);
  });

  test("executeReadFeatureListAction 调 readProjectFeatureList 并回写 state", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
    const session = await createChatSession({
      root: ws.workflowRoot,
      purpose: "idea_incubation",
    });
    const result = await executeReadFeatureListAction({
      workflowRoot: ws.workflowRoot,
      chatId: session.id,
      session,
      state: ws.baseState,
      action: mkAction(CHAT_ACTION_KINDS.READ_FEATURE_LIST),
    });
    expect(result.kind).toBe(CHAT_ACTION_KINDS.READ_FEATURE_LIST);
    expect(result.messages).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.feature_snapshot.total).toBe(1);
    const savedState = await loadChatState(ws.workflowRoot, session.id, {} as never);
    expect(savedState.feature_snapshot).toBeDefined();
  });

  test("executeDedupeFeatureAction 调 dedupeProjectFeatures", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "dup-1", name: "Dup" });
    await seedFeature(ws.projectWorkflowRoot, { id: "dup-2", name: "Dup" });
    const session = await createChatSession({
      root: ws.workflowRoot,
      purpose: "idea_incubation",
    });
    const result = await executeDedupeFeatureAction({
      workflowRoot: ws.workflowRoot,
      chatId: session.id,
      session,
      state: ws.baseState,
      action: mkAction(CHAT_ACTION_KINDS.DEDUPE_FEATURE),
    });
    expect(result.kind).toBe(CHAT_ACTION_KINDS.DEDUPE_FEATURE);
    expect(result.messages).toHaveLength(1);
    expect(result.removed_feature_ids.length).toBe(1);
    expect(result.feature_snapshot.total).toBe(1);
  });

  test("executeUpdateFeatureAction 调 updateProjectFeature", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
    const session = await createChatSession({
      root: ws.workflowRoot,
      purpose: "idea_incubation",
    });
    const result = await executeUpdateFeatureAction({
      workflowRoot: ws.workflowRoot,
      chatId: session.id,
      session,
      state: ws.baseState,
      action: mkAction(CHAT_ACTION_KINDS.UPDATE_FEATURE, {
        feature_id: "feature-a",
        priority: "P0",
      }),
    });
    expect(result.kind).toBe(CHAT_ACTION_KINDS.UPDATE_FEATURE);
    expect(result.messages).toHaveLength(1);
    expect(result.changed_fields).toContain("priority");
    expect(result.feature_id).toBe("feature-a");
  });
});
