/**
 * Baseline G: deleteProjectFeature / splitProjectFeature 死代码可达性
 * 锁定 delete / split 能力实现本身可用，但 executor 未分派的现状（baseline 8）。
 */
import { describe, expect, test } from "bun:test";
import { exists } from "@workflow/workspace";
import path from "node:path";
import {
  deleteProjectFeature,
  splitProjectFeature,
} from "@/modules/project-runtime/feature/mutation-operations";
import { createTempWorkspace, seedFeature } from "@/__support__/test-workspace";

describe("baseline G · mutation-operations 死代码可达性", () => {
  describe("deleteProjectFeature（当前未接入 executor，但实现可用）", () => {
    test("按 feature_id 删除指定 feature，文件被移除", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-b", name: "Feature B" });
      const result = await deleteProjectFeature({
        currentState: ws.baseState,
        payload: { feature_id: "feature-a" },
      });
      expect(result.deleted_feature_id).toBe("feature-a");
      expect(result.feature_snapshot.total).toBe(1);
      const dirExists = await exists(
        path.join(ws.projectWorkflowRoot, "features", "feature-a")
      );
      expect(dirExists).toBe(false);
    });

    test("无 selector 时抛错", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await expect(
        deleteProjectFeature({ currentState: ws.baseState, payload: {} })
      ).rejects.toThrow(/没有找到要删除的 Feature/);
    });

    test("删除不存在的 feature 抛错", async () => {
      const ws = await createTempWorkspace();
      await expect(
        deleteProjectFeature({
          currentState: ws.baseState,
          payload: { feature_id: "nope" },
        })
      ).rejects.toThrow(/没有找到要删除的 Feature/);
    });
  });

  describe("splitProjectFeature（当前未接入 executor，但实现可用）", () => {
    test("拆分并移除原 feature，新建子 feature", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      const result = await splitProjectFeature({
        currentState: ws.baseState,
        payload: {
          feature_id: "feature-a",
          remove_original: true,
          new_features: [
            { title: "Feature A1", description: "子功能1" },
            { title: "Feature A2", description: "子功能2" },
          ],
        },
      });
      expect(result.source_feature_id).toBe("feature-a");
      expect(result.removed_original).toBe(true);
      expect(result.created_feature_titles).toHaveLength(2);
      const originalExists = await exists(
        path.join(ws.projectWorkflowRoot, "features", "feature-a")
      );
      expect(originalExists).toBe(false);
    });

    test("拆分不移除原 feature 时，原 feature 仍存在", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      const result = await splitProjectFeature({
        currentState: ws.baseState,
        payload: {
          feature_id: "feature-a",
          remove_original: false,
          new_features: [{ title: "Feature A1", description: "子功能1" }],
        },
      });
      expect(result.removed_original).toBe(false);
      const originalExists = await exists(
        path.join(ws.projectWorkflowRoot, "features", "feature-a")
      );
      expect(originalExists).toBe(true);
    });

    test("无 new_features 时抛错", async () => {
      const ws = await createTempWorkspace();
      await seedFeature(ws.projectWorkflowRoot, { id: "feature-a", name: "Feature A" });
      await expect(
        splitProjectFeature({
          currentState: ws.baseState,
          payload: { feature_id: "feature-a", new_features: [] },
        })
      ).rejects.toThrow(/没有可用于拆分的新 Feature 定义/);
    });
  });
});
