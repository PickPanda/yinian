/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import {
  FeatureOperationSchema,
  FeatureProposalSchema,
} from "./feature-proposal";

describe("FeatureProposal Protocol", () => {
  describe("FeatureOperation", () => {
    test("恰好允许 7 个 canonical operation", () => {
      expect(
        FeatureOperationSchema.options,
      ).toStrictEqual([
        "create",
        "update",
        "delete",
        "split",
        "merge",
        "continue",
        "no_change",
      ]);
    });
  });

  describe("Test 1 — create proposal 合法", () => {
    test("通过校验并保留 candidate 未知结构", () => {
      const result = FeatureProposalSchema.parse({
        operation: "create",
        reason: "用户明确要求增加登录能力",
        confidence: 0.9,
        candidate: { name: "登录" },
      });
      expect(result.operation).toBe("create");
      expect(result.candidate).toEqual({ name: "登录" });
    });
  });

  describe("Test 2 — update proposal 合法", () => {
    test("通过校验并保留 changes 未知结构", () => {
      const result = FeatureProposalSchema.parse({
        operation: "update",
        target_feature_id: "feature-login",
        reason: "用户希望登录方式改为验证码",
        confidence: 0.8,
        changes: { login_method: "otp" },
      });
      expect(result.operation).toBe("update");
      expect(result.target_feature_id).toBe("feature-login");
      expect(result.changes).toEqual({ login_method: "otp" });
    });
  });

  describe("Test 3 — no_change 最小结构合法", () => {
    test("通过校验，optional 字段未出现", () => {
      const result = FeatureProposalSchema.parse({
        operation: "no_change",
        reason: "用户只是在查看当前功能",
        confidence: 0.95,
      });
      expect(result.operation).toBe("no_change");
      expect(result.target_feature_id).toBeUndefined();
      expect(result.changes).toBeUndefined();
      expect(result.candidate).toBeUndefined();
      expect(result.requires_clarification).toBeUndefined();
    });
  });

  describe("Test 4 — 非法 operation reject", () => {
    test("rename 应被拒绝", () => {
      const result = FeatureProposalSchema.safeParse({
        operation: "rename",
        reason: "x",
        confidence: 0.5,
      });
      expect(result.success).toBe(false);
    });
  });

  describe("Test 5 — reason 缺失 reject", () => {
    test("应失败", () => {
      const result = FeatureProposalSchema.safeParse({
        operation: "update",
        confidence: 0.5,
      });
      expect(result.success).toBe(false);
    });
  });

  describe("Test 6 — confidence 缺失 reject", () => {
    test("应失败", () => {
      const result = FeatureProposalSchema.safeParse({
        operation: "no_change",
        reason: "x",
      });
      expect(result.success).toBe(false);
    });
  });

  describe("Test 7 — unknown payload 保持开放", () => {
    test("changes 接受任意结构", () => {
      const arbitraryChanges = {
        nested: { deep: { value: 1, list: [1, 2, 3] } },
        flags: { a: true, b: false },
      };
      const result = FeatureProposalSchema.parse({
        operation: "update",
        target_feature_id: "feature-x",
        reason: "变化",
        confidence: 0.5,
        changes: arbitraryChanges,
      });
      expect(result.changes).toEqual(arbitraryChanges);
    });

    test("candidate 接受任意结构", () => {
      const arbitraryCandidate = {
        specs: [{ name: "a" }, { name: "b" }],
        meta: { source: "agent" },
      };
      const result = FeatureProposalSchema.parse({
        operation: "split",
        target_feature_id: "feature-y",
        reason: "拆分",
        confidence: 0.6,
        candidate: arbitraryCandidate,
      });
      expect(result.candidate).toEqual(arbitraryCandidate);
    });

    test("changes 与 candidate 可同时省略", () => {
      const result = FeatureProposalSchema.parse({
        operation: "continue",
        target_feature_id: "feature-z",
        reason: "继续",
        confidence: 0.7,
      });
      expect(result.changes).toBeUndefined();
      expect(result.candidate).toBeUndefined();
    });
  });
});
