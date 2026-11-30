import { z } from "zod";

export const BuiltinFlowIdSchema = z.enum([
  /** 开发流程 */
  "development",
  /** 设计流程 */
  "design",
  /** 研究流程 */
   "research",
  /** 运营流程 */
  // "operation",
  /** 文案 / 官网 / PRD / 文档产出 */
  "content",
  /**  业务流程 */
  // "business",
  /** 自定义流程 */
  // "custom",
]);

export type BuiltinFlowId = z.infer<typeof BuiltinFlowIdSchema>;

export const FlowStageSchema = z.object({
  id: z.string(),
  name: z.string(),
  order: z.number().int(),
  description: z.string().default(""),
  output_artifacts: z.array(z.string()).default([]),
});

export type FlowStage = z.infer<typeof FlowStageSchema>;

export const FlowSpecSchema = z.object({
  id: BuiltinFlowIdSchema,
  name: z.string(),
  description: z.string().default(""),
  stages: z.array(FlowStageSchema),
});

export type FlowSpec = z.infer<typeof FlowSpecSchema>;

export const FeatureFlowBindingSchema = z.object({
  flow_id: BuiltinFlowIdSchema.default("development"),
  current_stage_id: z.string().default("intake"),
});

export type FeatureFlowBinding = z.infer<typeof FeatureFlowBindingSchema>;