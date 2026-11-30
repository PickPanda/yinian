import { z } from "zod";

export const ProjectStatusSchema = z.enum([
  "draft",
  "active",
  "paused",
  "completed",
  "archived",
]);

export const ProjectStageSchema = z.enum([
  "idea",
  "spec",
  "planning",
  "build",
  "review",
  "test",
  "launch",
  "growth",
]);

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),

  workflowVersion: z.string().default("1"),
  root: z.string(),
  workflowRoot: z.string(),

  source: z.object({
    idea_id: z.string().optional(),
    blueprint_id: z.string().optional(),
  }).default({}),

  status: ProjectStatusSchema.default("draft"),

  current_stage: ProjectStageSchema.default("idea"),

  priority: z.enum(["P0", "P1", "P2", "P3"]).default("P1"),

  progress: z.number().min(0).max(100).default(0),

  summary: z.string().default(""),

  goals: z.array(z.string()).default([]),

  feature_count: z.object({
    total: z.number().int().default(0),
    done: z.number().int().default(0),
    active: z.number().int().default(0),
    waiting: z.number().int().default(0),
  }).default({}),

  active_feature: z.object({
    id: z.string(),
    name: z.string(),
    priority: z.enum(["P0", "P1", "P2", "P3"]).default("P1"),
  }).optional(),

  next_move: z.string().default(""),

  created_at: z.string(),
  updated_at: z.string(),
});

export type ProjectInfo = z.infer<typeof ProjectSchema>;
