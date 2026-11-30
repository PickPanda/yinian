import { z } from "zod";

/**
 * FeatureOperation — Feature Agent 对 Feature 边界变化的判断动作。
 *
 * 仅作为 canonical protocol，不绑定执行语义。
 * 实际执行行为由后续 Proposal Adapter / Action Pipeline 实现。
 */
export const FeatureOperationSchema = z.enum([
  "create",
  "update",
  "delete",
  "split",
  "merge",
  "continue",
  "no_change",
]);

/**
 * FeatureProposal — Feature Agent 输出的统一判断协议。
 *
 * 核心原则：Agent produces Proposal, not direct state mutation。
 * 本协议独立于 LLM Provider / Main Agent / Feature Agent 实现 /
 * Action Executor / Project Runtime persistence。
 */
export const FeatureProposalSchema = z.object({
  operation: FeatureOperationSchema,

  target_feature_id: z.string().optional(),

  reason: z.string(),
  confidence: z.number(),

  changes: z.unknown().optional(),
  candidate: z.unknown().optional(),

  requires_clarification: z.boolean().optional(),
});

export type FeatureOperation = z.infer<typeof FeatureOperationSchema>;
export type FeatureProposal = z.infer<typeof FeatureProposalSchema>;
