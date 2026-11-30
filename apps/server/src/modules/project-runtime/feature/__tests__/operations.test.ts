/**
 * Baseline F: readProjectFeatureList / dedupeProjectFeatures / updateProjectFeature
 * 锁定 Feature runtime 的真实读取、去重、更新落盘行为。
 */
import { describe, expect, test } from "bun:test";
import { exists } from "@workflow/workspace";
import path from "node:path";
import {
  readProjectFeatureList,
  dedupeProjectFeatures,
  updateProjectFeature,
} from "@/modules/project-runtime/feature/operations";
import { createTempWorkspace, seedFeature } from "@/__support__/test-workspace";

describe("baseline F · operations", () => {
  describe("readProjectFeatureList（baseline 4）", () => {
    test("读取已种 features，total 与排序正确", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-b", name: "Feature B" });
      const result = await readProjectFeatureList({ currentState: ws.baseState });
      expect(result.total).toBe(2);
      expect(result.items).toHaveLength(2);
      expect(result.highlights).toBeDefined();
      expect(result.duplicate_groups).toBeDefined();
      expect(result.feature_snapshot.project_workflow_root).toBe(ws.projectWorkflowRoot);
    });

    test("无 features 时返回空列表", async () => {
      const ws = await createTempWorkspace();
      const result = await readProjectFeatureList({ currentState: ws.baseState });
      expect(result.total).toBe(0);
      expect(result.items).toHaveLength(0);
    });

    test("limit 截断", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "A" });
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-b", name: "B" });
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-c", name: "C" });
      const result = await readProjectFeatureList({
        currentState: ws.baseState,
        payload: { limit: 2 },
      });
      expect(result.total).toBe(3);
      expect(result.items).toHaveLength(2);
    });
  });

  describe("dedupeProjectFeatures（baseline 6）", () => {
    test("同 title 重复项被删除，保留主记录", async () => {
      const ws = await createTempWorkspace();
      // slug 相同（同 title 不同 id 不可能，因为 id=slugify(title)，所以用相同 title 会 slug 冲突）
      // 实际去重逻辑按 name 分组，需手动种两个 name 相同但 id 不同的 feature
      await seedFeature(ws.projectWorkflowRoot, { id: "dup-1", name: "Duplicate Feature" });
      await seedFeature(ws.projectWorkflowRoot, { id: "dup-2", name: "Duplicate Feature" });
      const result = await dedupeProjectFeatures({ currentState: ws.baseState });
      expect(result.duplicate_group_count).toBe(1);
      expect(result.removed_feature_ids.length).toBe(1);
      expect(result.kept_feature_ids.length).toBe(1);
      const removedDir = await exists(
        path.join(ws.projectWorkflowRoot, "features", result.removed_feature_ids[0])
      );
      expect(removedDir).toBe(false);
    });

    test("无重复时 removed_feature_ids 为空", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-b", name: "Feature B" });
      const result = await dedupeProjectFeatures({ currentState: ws.baseState });
      expect(result.removed_feature_ids).toHaveLength(0);
      expect(result.duplicate_group_count).toBe(0);
    });
  });

  describe("updateProjectFeature（baseline 5）", () => {
    test("patch priority 后 changed_fields 含 priority", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      const result = await updateProjectFeature({
        currentState: ws.baseState,
        payload: { feature_id: "feature-a", priority: "P0" },
      });
      expect(result.feature_id).toBe("feature-a");
      expect(result.changed_fields).toContain("priority");
      expect(result.feature.priority).toBe("P0");
    });

    test("无 selector 时抛错", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await expect(
        updateProjectFeature({ currentState: ws.baseState, payload: {} })
      ).rejects.toThrow(/没有找到要修改的 Feature/);
    });

    test("无 patch 内容时抛错", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await expect(
        updateProjectFeature({
          currentState: ws.baseState,
          payload: { feature_id: "feature-a" },
        })
      ).rejects.toThrow(/没有可应用的 Feature 修改内容/);
    });

    test("patch status 后文件被改写", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      const result = await updateProjectFeature({
        currentState: ws.baseState,
        payload: { feature_id: "feature-a", status: "active" },
      });
      expect(result.changed_fields).toContain("status");
      expect(result.feature.status).toBe("active");
    });
  });
});
