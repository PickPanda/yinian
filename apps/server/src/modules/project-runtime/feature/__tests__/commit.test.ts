/**
 * Baseline E: commitFeatureCandidates
 * 锁定 Feature 候选提交的真实落盘行为（upsert 现状，不修正）。
 */
import { describe, expect, test } from "bun:test";
import { exists } from "@workflow/workspace";
import path from "node:path";
import { commitFeatureCandidates } from "@/modules/project-runtime/feature/commit";
import { createTempWorkspace, seedFeature } from "@/__support__/test-workspace";
import { mkFeatureCandidate } from "@/modules/chat/actions/__tests__/fixtures";

describe("baseline E · commitFeatureCandidates", () => {
  test("新候选创建 feature 文件，created_count=1", async () => {
    const ws = await createTempWorkspace();
    const snapshot = await commitFeatureCandidates({
      currentState: ws.baseState,
      payload: { feature_candidates: [mkFeatureCandidate("Auth Login", "登录功能")] },
    });
    expect(snapshot.created_count).toBe(1);
    expect(snapshot.existing_count).toBe(0);
    expect(snapshot.total).toBe(1);
    expect(snapshot.items[0].name).toBe("Auth Login");
    const fileExists = await exists(
      path.join(ws.projectWorkflowRoot, "features", "auth-login", "feature.yaml")
    );
    expect(fileExists).toBe(true);
  });

  test("title 命中已存在 id 时 upsert（existing_count=1，内容合并）", async () => {
    const ws = await createTempWorkspace();
    // 先种一个同名 feature
    await seedFeature(ws.projectWorkflowRoot, { id: "auth-login", name: "Auth Login", brief: { goal: "旧描述" } });
    const snapshot = await commitFeatureCandidates({
      currentState: ws.baseState,
      payload: { feature_candidates: [mkFeatureCandidate("Auth Login", "新描述")] },
    });
    expect(snapshot.created_count).toBe(0);
    expect(snapshot.existing_count).toBe(1);
    expect(snapshot.total).toBe(1);
  });

  test("空候选时抛错", async () => {
    const ws = await createTempWorkspace();
    await expect(
      commitFeatureCandidates({
        currentState: ws.baseState,
        payload: { feature_candidates: [] },
      })
    ).rejects.toThrow(/没有可提交的 Feature candidates/);
  });

  test("无 projectWorkflowRoot 时抛错", async () => {
    const ws = await createTempWorkspace({ withProject: false });
    await expect(
      commitFeatureCandidates({
        currentState: ws.baseState,
        payload: { feature_candidates: [mkFeatureCandidate("X")] },
      })
    ).rejects.toThrow(/没有真实项目工作区/);
  });

  test("多个候选混合新建与 upsert", async () => {
    const ws = await createTempWorkspace();
    await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
    const snapshot = await commitFeatureCandidates({
      currentState: ws.baseState,
      payload: {
        feature_candidates: [
          mkFeatureCandidate("Feature A", "已存在"),
          mkFeatureCandidate("Feature B", "新建"),
        ],
      },
    });
    expect(snapshot.created_count).toBe(1);
    expect(snapshot.existing_count).toBe(1);
    expect(snapshot.total).toBe(2);
  });
});
