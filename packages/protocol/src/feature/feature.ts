import { z } from "zod";
import { BuiltinFlowIdSchema } from "../flow";
import { FeatureStatusSchema } from "./status";
import {
  FlowStagesSchema,
  StageNameNormalizedSchema,
} from "./stage";
import {
  ChangePolicySchema,
  DebugPolicySchema,
  FlowModeSchema,
  RepoSchema,
} from "./policy";

export const FeatureBriefPrioritySchema = z.enum(["p0", "p1", "p2"]);
export const FeaturePrioritySchema = z.enum(["P0", "P1", "P2", "P3"]);
export const FeatureSourceKindSchema = z.enum(["human", "yinian", "mixed"]);

export const FeatureSourceSchema = z.object({
  kind: FeatureSourceKindSchema.default("yinian"),
  created_by: FeatureSourceKindSchema.default("yinian"),
  last_updated_by: FeatureSourceKindSchema.default("yinian"),
});

export const FeatureBriefSchema = z.object({
  goal: z.string(),
  scope: z.array(z.string()).default([]),
  out_of_scope: z.array(z.string()).default([]),
  acceptance_criteria: z.array(z.string()).default([]),
  priority: FeatureBriefPrioritySchema.default("p1"),
});

export const BaseFeatureSchema = z.object({
  id: z.string(),
  name: z.string(),

  flow_mode: FlowModeSchema.default("lite"),

  flow_id: BuiltinFlowIdSchema.default("development"),

  status: FeatureStatusSchema.default("draft"),

  current_stage_id: z.string().optional(),

  current_stage: StageNameNormalizedSchema.optional(),

  change_policy: ChangePolicySchema.default("changelog_first"),
  debug_policy: DebugPolicySchema.default("on_test_failure_only"),

  repo: RepoSchema,

  stages: FlowStagesSchema.default({}),

  priority: FeaturePrioritySchema.default("P1"),

  brief: FeatureBriefSchema.optional(),

  source: FeatureSourceSchema.default({
    kind: "yinian",
    created_by: "yinian",
    last_updated_by: "yinian",
  }),
});

export const FeatureSchema = BaseFeatureSchema.transform((feature) => {
  const currentStageId =
    feature.current_stage_id ?? feature.current_stage ?? "intake";

  return {
    ...feature,
    current_stage_id: currentStageId,
    current_stage: feature.current_stage ?? currentStageId,
  };
});

export type Feature = z.infer<typeof FeatureSchema>;
export type FeaturePriority = z.infer<typeof FeaturePrioritySchema>;
export type FeatureSource = z.infer<typeof FeatureSourceSchema>;
