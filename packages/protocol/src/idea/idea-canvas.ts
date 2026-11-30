import { z } from "zod";

export const IdeaCanvasSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.union([
    z.string(),
    z.array(z.string()),
    z.record(z.string(), z.any()),
  ]),
  source: z.enum(["ai", "user", "skill", "system"]).default("ai"),
  updated_at: z.string(),
});

export const IdeaCanvasSchema = z.object({
  idea_id: z.string(),

  current_idea: z.string().default(""),

  core_problem: z.array(z.string()).default([]),

  target_users: z.array(z.string()).default([]),

  product_shape: z.object({
    name: z.string().default(""),
    positioning: z.string().default(""),
    core_experience: z.array(z.string()).default([]),
  }),

  mvp_scope: z.object({
    p0: z.array(z.string()).default([]),
    p1: z.array(z.string()).default([]),
    excluded: z.array(z.string()).default([]),
  }),

  feature_candidates: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string().default(""),
      priority: z.enum(["P0", "P1", "P2", "P3"]).default("P1"),
      source: z.string().default("conversation"),
    })
  ).default([]),

  council_insights: z.array(z.string()).default([]),

  open_questions: z.array(z.string()).default([]),

  sections: z.array(IdeaCanvasSectionSchema).default([]),

  updated_at: z.string(),
});

export type IdeaCanvas = z.infer<typeof IdeaCanvasSchema>;
export type IdeaCanvasSection = z.infer<typeof IdeaCanvasSectionSchema>;