import { z } from "zod";
import { BuiltinFlowIdSchema } from "../flow";

export const ChatStatePatchSchema = z.object({
  changed: z.boolean(),

  confidence: z.number().min(0).max(1).default(0.8),

  patch: z
    .object({
      summary: z.string().optional(),
      inferred_goal: z.string().optional(),
      project_name: z.string().optional(),
      project_root: z.string().optional(),
      default_project_root: z.string().optional(),

      target_users: z.array(z.string()).optional(),
      problems: z.array(z.string()).optional(),
      value_props: z.array(z.string()).optional(),

      product_shape: z.string().optional(),
      mvp_hypothesis: z.array(z.string()).optional(),

      risks: z.array(z.string()).optional(),
      open_questions: z.array(z.string()).optional(),

      feature_candidates: z
        .array(
          z.object({
            title: z.string(),
            description: z.string().default(""),
            flow_id: BuiltinFlowIdSchema.default("development"),
          })
        )
        .optional(),

      technical_decisions: z.record(z.string(), z.string()).optional(),

      repo_layout: z
        .object({
          root_structure: z.array(z.string()).optional(),
        })
        .optional(),

      smart_defaults: z.record(z.string(), z.any()).optional(),
    })
    .default({}),
});

export type ChatStatePatch = z.infer<typeof ChatStatePatchSchema>;
