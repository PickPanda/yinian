import { z } from "zod";

export const ProjectRecipeStatusSchema = z.enum([
  "draft",
  "clarifying",
  "reviewing",
  "confirmed",
  "materialized",
]);

export const ProjectRecipeSchema = z.object({
  id: z.string(),
  blueprint_id: z.string(),
  idea_id: z.string().optional(),

  status: ProjectRecipeStatusSchema.default("draft"),

  project: z.object({
    id: z.string(),
    name: z.string(),
    tagline: z.string().default(""),
    mission: z.string().default(""),
  }),

  source: z.object({
    blueprint_id: z.string(),
    idea_id: z.string().optional(),
  }),

  product_scope: z.object({
    summary: z.string().default(""),
    target_users: z.array(z.string()).default([]),
    mvp_goal: z.string().default(""),
    feature_titles: z.array(z.string()).default([]),
  }),

  technical_decisions: z.object({
    frontend: z.string().default(""),
    backend: z.string().default(""),
    database: z.string().default(""),
    auth: z.string().default(""),
    deployment: z.string().default(""),
    repo_strategy: z.string().default(""),
  }),

  architecture_rules: z.array(z.string()).default([]),

  ui_rules: z.object({
    design_principles: z.array(z.string()).default([]),
    token_strategy: z.string().default(""),
    component_strategy: z.string().default(""),
    layout_guideline: z.string().default(""),
  }),

  repo_layout: z.object({
    root_structure: z.array(z.string()).default([]),
    apps: z.array(z.string()).default([]),
    packages: z.array(z.string()).default([]),
    notes: z.array(z.string()).default([]),
  }),

  open_decisions: z.array(z.string()).default([]),
  assumptions: z.array(z.string()).default([]),
  recommended_defaults: z.array(z.string()).default([]),
  decision_log: z.array(z.string()).default([]),

  feature_bootstrap_policy: z.object({
    source: z.string().default("blueprint_features"),
    initial_stage: z.string().default("idea"),
    notes: z.array(z.string()).default([]),
  }),

  created_at: z.string(),
  updated_at: z.string(),
});

export type ProjectRecipe = z.infer<typeof ProjectRecipeSchema>;
export type ProjectRecipeStatus = z.infer<typeof ProjectRecipeStatusSchema>;
