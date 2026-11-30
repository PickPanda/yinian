import { z } from "zod";

export const IdeaStageSchema = z.enum([
  "explore",
  "shape",
  "review",
  "blueprint_ready",
  "converted",
]);

export const IdeaStatusSchema = z.enum([
  "draft",
  "active",
  "paused",
  "ready",
  "converted",
  "archived",
]);

export const IdeaSpecSchema = z.object({
  id: z.string(),
  title: z.string(),
  status: IdeaStatusSchema.default("draft"),
  stage: IdeaStageSchema.default("explore"),

  raw_input: z.string(),

  summary: z.string().default(""),

  intent: z.enum(["idea", "project", "feature", "task", "question"]),

  clarity: z.number().min(0).max(100).default(0),
  maturity: z.number().min(0).max(100).default(0),

  inferred_goal: z.string().default(""),

  target_users: z.array(z.string()).default([]),
  problems: z.array(z.string()).default([]),
  value_props: z.array(z.string()).default([]),

  product_shape: z.string().default(""),
  mvp_hypothesis: z.array(z.string()).default([]),

  risks: z.array(z.string()).default([]),
  open_questions: z.array(z.string()).default([]),

  smart_defaults: z.record(z.string(), z.any()).default({}),

  created_at: z.string(),
  updated_at: z.string(),
});

export type IdeaSpec = z.infer<typeof IdeaSpecSchema>;