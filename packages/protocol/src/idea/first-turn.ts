import { z } from "zod";

export const FirstTurnIntentSchema = z.enum([
  "idea",
  "project",
  "feature",
  "task",
  "question",
]);

export const FirstTurnNextActionSchema = z.enum([
  "continue_chat",
  "shape_idea",
  "generate_blueprint",
  "create_project",
  "create_feature",
  "answer_directly",
]);

export const FirstTurnResultSchema = z.object({
  intent: FirstTurnIntentSchema,

  clarity: z.number().min(0).max(100),
  confidence: z.number().min(0).max(1),

  user_visible: z.object({
    title: z.string(),
    understanding: z.string(),
    suggested_direction: z.string(),
    answer: z.string(),
  }),

  inferred: z.object({
    goal: z.string().default(""),
    target_users: z.array(z.string()).default([]),
    problems: z.array(z.string()).default([]),
    value_props: z.array(z.string()).default([]),
    product_shape: z.string().default(""),
    possible_features: z.array(z.string()).default([]),
  }),

  missing_critical_info: z.array(z.string()).default([]),

  ask_only_one_question: z.string().optional(),

  next_action: FirstTurnNextActionSchema,

  action_buttons: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      action: FirstTurnNextActionSchema,
      primary: z.boolean().default(false),
    })
  ).default([]),
});

export type FirstTurnResult = z.infer<typeof FirstTurnResultSchema>;