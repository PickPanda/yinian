/**
 * Baseline A: action-policy 层
 * 锁定当前 applyChatActionPolicy 的阻塞/放行事实判断行为。
 * 不走 LLM，只测 policy 与 facts 收集。
 */
import { describe, expect, test } from "bun:test";
import { CHAT_ACTION_KINDS, CHAT_FEATURE_INTENT_TYPES, CHAT_INTERACTION_MODES } from "@workflow/protocol";
import { applyChatActionPolicy } from "@/modules/chat/actions/action-policy";
import { mkReasoner, mkStageMeta, mkSession, mkActionCandidate, mkFeatureCandidate, mkFeatureCandidatesState } from "./fixtures";
import { createTempWorkspace, seedBlueprint, seedRecipe } from "@/__support__/test-workspace";

function findAction(actions: Awaited<ReturnType<typeof applyChatActionPolicy>>, kind: string) {
  return actions.find((a) => a.kind === kind);
}

describe("baseline A · action-policy", () => {
  test("普通聊天不产生 executor 动作（baseline 1）", async () => {
    const ws = await createTempWorkspace();
    const actions = await applyChatActionPolicy({
      workflowRoot: ws.workflowRoot,
      stageMeta: mkStageMeta(),
      session: mkSession(),
      currentState: ws.baseState,
      reasoner: mkReasoner({
        interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
        feature_intent_type: CHAT_FEATURE_INTENT_TYPES.NONE,
        recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CONTINUE_CHAT)],
      }),
    });
    const executorKinds = [
      CHAT_ACTION_KINDS.CREATE_PROJECT,
      CHAT_ACTION_KINDS.CREATE_FEATURE,
      CHAT_ACTION_KINDS.READ_FEATURE_LIST,
      CHAT_ACTION_KINDS.DEDUPE_FEATURE,
      CHAT_ACTION_KINDS.UPDATE_FEATURE,
    ];
    for (const kind of executorKinds) {
      expect(findAction(actions, kind)).toBeUndefined();
    }
  });

  describe("CREATE_PROJECT（baseline 2）", () => {
    test("缺 blueprint 产物时被阻塞", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta({
          stage: "project_ready",
          readiness: { blueprint_ready: true, recipe_ready: true, project_ready: true, blueprint_missing: [], recipe_missing: [], missing_requirements: [] },
        }),
        session: mkSession(),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_PROJECT)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_PROJECT)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("missing_blueprint_artifact");
    });

    test("项目已存在时被阻塞（project_already_exists）", async () => {
      const ws = await createTempWorkspace({ withProject: true });
      await seedBlueprint(ws.workflowRoot);
      await seedRecipe(ws.workflowRoot);
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta({
          stage: "project_ready",
          readiness: { blueprint_ready: true, recipe_ready: true, project_ready: true, blueprint_missing: [], recipe_missing: [], missing_requirements: [] },
        }),
        session: mkSession({ related: { blueprint_id: "bp-test", recipe_id: "recipe-test" } }),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_PROJECT)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_PROJECT)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("project_already_exists");
    });

    test("readiness.project_ready=false 时被阻塞（project_not_ready）", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      await seedBlueprint(ws.workflowRoot);
      await seedRecipe(ws.workflowRoot);
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta({
          stage: "blueprint",
          readiness: { blueprint_ready: false, recipe_ready: false, project_ready: false, blueprint_missing: ["x"], recipe_missing: ["y"], missing_requirements: ["x", "y"] },
        }),
        session: mkSession({ related: { blueprint_id: "bp-test", recipe_id: "recipe-test" } }),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_PROJECT)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_PROJECT)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("project_not_ready");
    });

    test("条件满足时 enabled 且 confirmRequired=true", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      await seedBlueprint(ws.workflowRoot);
      await seedRecipe(ws.workflowRoot);
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta({
          stage: "project_ready",
          readiness: { blueprint_ready: true, recipe_ready: true, project_ready: true, blueprint_missing: [], recipe_missing: [], missing_requirements: [] },
        }),
        session: mkSession({ related: { blueprint_id: "bp-test", recipe_id: "recipe-test" } }),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_PROJECT)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_PROJECT)!;
      expect(action.enabled).toBe(true);
      expect(action.confirmRequired).toBe(true);
    });
  });

  describe("CREATE_FEATURE（baseline 3 前置）", () => {
    test("无 feature_candidates 时被阻塞", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_FEATURE)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_FEATURE)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("missing_feature_candidates");
    });

    test("无项目时被阻塞（missing_project）", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: { ...ws.baseState, ...mkFeatureCandidatesState([mkFeatureCandidate("A")]) },
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_FEATURE)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_FEATURE)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("missing_project");
    });

    test("reasoner 来源候选走 FEATURE_AGENT（payload 来源契约）", async () => {
      const ws = await createTempWorkspace();
      const candidates = [mkFeatureCandidate("Feature A")];
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: { ...ws.baseState, ...mkFeatureCandidatesState(candidates) },
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.CREATE_FEATURE)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.CREATE_FEATURE)!;
      expect(action.enabled).toBe(true);
      expect(action.payload?.feature_candidates_source).toBe("feature_agent");
    });
  });

  describe("READ_FEATURE_LIST（baseline 4 前置）", () => {
    test("无项目时被阻塞（missing_project）", async () => {
      const ws = await createTempWorkspace({ withProject: false });
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.READ_FEATURE_LIST)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.READ_FEATURE_LIST)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("missing_project");
    });

    test("有项目时 enabled（requireFeatureProjectReadiness）", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.READ,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.READ_FEATURE_LIST)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.READ_FEATURE_LIST)!;
      expect(action.enabled).toBe(true);
    });
  });

  describe("DEDUPE_FEATURE（baseline 6 前置）", () => {
    test("有项目但无 features 时被阻塞（missing_features）", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: ws.baseState,
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.DEDUPE_FEATURE)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.DEDUPE_FEATURE)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("missing_features");
    });

    test("有项目且有 features 时 enabled", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: { ...ws.baseState, feature_snapshot: { total: 2, items: [], project_workflow_root: ws.projectWorkflowRoot, created_count: 0, existing_count: 0 } },
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.DEDUPE_FEATURE)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.DEDUPE_FEATURE)!;
      expect(action.enabled).toBe(true);
    });
  });

  describe("UPDATE_FEATURE（baseline 5 前置）", () => {
    test("有 features 但无 selector 时被阻塞（missing_feature_selector）", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: { ...ws.baseState, feature_snapshot: { total: 1, items: [], project_workflow_root: ws.projectWorkflowRoot, created_count: 0, existing_count: 0 } },
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.UPDATE_FEATURE)],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.UPDATE_FEATURE)!;
      expect(action.enabled).toBe(false);
      expect(action.blockedBy).toContain("missing_feature_selector");
    });

    test("有 features + feature_id 时 enabled", async () => {
      const ws = await createTempWorkspace();
      const actions = await applyChatActionPolicy({
        workflowRoot: ws.workflowRoot,
        stageMeta: mkStageMeta(),
        session: mkSession(),
        currentState: { ...ws.baseState, feature_snapshot: { total: 1, items: [], project_workflow_root: ws.projectWorkflowRoot, created_count: 0, existing_count: 0 } },
        reasoner: mkReasoner({
          feature_intent_type: CHAT_FEATURE_INTENT_TYPES.EXECUTE,
          interaction_mode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
          recommended_actions: [mkActionCandidate(CHAT_ACTION_KINDS.UPDATE_FEATURE, { payload: { feature_id: "feat-a" } })],
        }),
      });
      const action = findAction(actions, CHAT_ACTION_KINDS.UPDATE_FEATURE)!;
      expect(action.enabled).toBe(true);
    });
  });
});
