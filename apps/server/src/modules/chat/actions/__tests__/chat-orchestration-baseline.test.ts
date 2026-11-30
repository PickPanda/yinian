/**
 * Baseline H: chat-orchestration 纵向 integration
 * 走 policy → auto selection → plan → executor → real feature runtime → temp workspace。
 * 覆盖 READ / UPDATE / DEDUPE / CREATE(feature)。跳过 runChatTurn（LLM 推理），
 * 从 applyChatActionPolicy 起，用 mock LLM 满足 executor 内的 composeGroundedReply。
 */
import { describe, expect, test, beforeAll } from "bun:test";
import {
  createChatSession,
  loadChatState,
} from "@workflow/workspace";
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
} from "@workflow/protocol";
import {
  applyChatActionPolicy,
  selectAutoRequestedAction,
  handleAutoRequestedAction,
} from "@/modules/chat/actions";
import { persistChatProgress, buildDetailResponse } from "@/modules/chat/turn/progress";
import { setupLlmMock } from "@/__support__/llm-mock";
import { createTempWorkspace, seedFeature } from "@/__support__/test-workspace";
import {
  mkReasoner,
  mkStageMeta,
  mkActionCandidate,
  mkFeatureCandidate,
  mkFeatureCandidatesState,
} from "@/modules/chat/actions/__tests__/fixtures";

const MINIMAL_RESULT = { pending_action_decision: { decision: "none", payload_patch: {} } } as never;

async function runAutoChain(input: {
  ws: Awaited<ReturnType<typeof createTempWorkspace>>;
  reasoner: ReturnType<typeof mkReasoner>;
}) {
  const session = await createChatSession({
    root: input.ws.workflowRoot,
    purpose: "idea_incubation",
  });
  const recommendedActions = await applyChatActionPolicy({
    workflowRoot: input.ws.workflowRoot,
    stageMeta: mkStageMeta(),
    session,
    currentState: input.ws.baseState,
    reasoner: input.reasoner,
  });
  const autoRequestedAction = selectAutoRequestedAction({
    pendingAction: null,
    interactionMode: input.reasoner.interaction_mode,
    featureIntentType: input.reasoner.feature_intent_type,
    recommendedActions,
  });
  if (!autoRequestedAction) {
    throw new Error("no auto requested action selected");
  }
  const response = await handleAutoRequestedAction({
    workflowRoot: input.ws.workflowRoot,
    chatId: session.id,
    session,
    nextState: input.ws.baseState,
    autoRequestedAction,
    result: MINIMAL_RESULT,
    stageMeta: mkStageMeta(),
    recommendedActions,
    llmSource: "test",
    persistProgress: ({ nextState, stage }) =>
      persistChatProgress({
        workflowRoot: input.ws.workflowRoot,
        chatId: session.id,
        session,
        nextState,
        stage,
      }),
    buildDetailResponse: (messages) =>
      buildDetailResponse(input.ws.workflowRoot, session.id, messages),
  });
  return { session, response, recommendedActions, autoRequestedAction };
}

describe("baseline H · chat-orchestration 纵向 integration", () => {
  beforeAll(() => setupLlmMock());

  test("READ: policy→auto→executor→readProjectFeatureList→temp ws", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
    await seedFeature(ws.projectWorkflowRoot, { id: "feature-b", name: "Feature B" });
    const { session, response, autoRequestedAction } = await runAutoChain({
      ws,
      reasoner: mkReasoner({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ,
        interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
        recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.READ_FEATURE_LIST)],
      }),
    });
    expect(autoRequestedAction.kind).toBe(CHAT_ACTION_KINDS.READ_FEATURE_LIST);
    expect(response.execution).toBeDefined();
    expect(response.execution.feature_snapshot.total).toBe(2);
    // state 回写（executor 内 saveChatState）
    const saved = await loadChatState(ws.workflowRoot, session.id, {} as never);
    expect(saved.feature_snapshot).toBeDefined();
  });

  test("DEDUPE: policy→auto→executor→dedupeProjectFeatures→真实删文件", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "dup-1", name: "Dup Feature" });
    await seedFeature(ws.projectWorkflowRoot, { id: "dup-2", name: "Dup Feature" });
    const { response, autoRequestedAction } = await runAutoChain({
      ws: {
        ...ws,
        baseState: {
          ...ws.baseState,
          feature_snapshot: { total: 2, items: [], project_workflow_root: ws.projectWorkflowRoot, created_count: 0, existing_count: 0 },
        },
      },
      reasoner: mkReasoner({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
        interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.DEDUPE_FEATURE)],
      }),
    });
    expect(autoRequestedAction.kind).toBe(CHAT_ACTION_KINDS.DEDUPE_FEATURE);
    expect(response.execution).toBeDefined();
    expect(response.execution.removed_feature_ids).toHaveLength(1);
    expect(response.execution.feature_snapshot.total).toBe(1);
  });

  test("UPDATE: policy→auto→executor→updateProjectFeature→真实改写", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
    const { response, autoRequestedAction } = await runAutoChain({
      ws: {
        ...ws,
        baseState: {
          ...ws.baseState,
          feature_snapshot: { total: 1, items: [], project_workflow_root: ws.projectWorkflowRoot, created_count: 0, existing_count: 0 },
        },
      },
      reasoner: mkReasoner({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
        interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        recommended_actions: [
          mkActionCandidate(CHAT_ACTION_KINDS.UPDATE_FEATURE, { payload: { feature_id: "feature-a", priority: "P0" } }),
        ],
      }),
    });
    expect(autoRequestedAction.kind).toBe(CHAT_ACTION_KINDS.UPDATE_FEATURE);
    expect(response.execution).toBeDefined();
    expect(response.execution.changed_fields).toContain("priority");
    expect(response.execution.feature_id).toBe("feature-a");
  });

  test("CREATE(feature): policy→auto→executor→commitFeatureCandidates→真实落盘", async () => {
    const ws = await createTempWorkspace();
    const candidates = [mkFeatureCandidate("Auth Login", "登录功能")];
    const { response, autoRequestedAction } = await runAutoChain({
      ws: {
        ...ws,
        baseState: { ...ws.baseState, ...mkFeatureCandidatesState(candidates) },
      },
      reasoner: mkReasoner({
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
        interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
        recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_FEATURE)],
      }),
    });
    expect(autoRequestedAction.kind).toBe(CHAT_ACTION_KINDS.CREATE_FEATURE);
    expect(response.execution).toBeDefined();
    expect(response.execution.created_count).toBe(1);
    expect(response.execution.feature_snapshot.total).toBe(1);
    // feature 真实落盘
    const { exists } = await import("@workflow/workspace");
    const path = await import("node:path");
    const fileExists = await exists(
      path.join(ws.projectWorkflowRoot, "features", "auth-login", "feature.yaml")
    );
    expect(fileExists).toBe(true);
  });
});
