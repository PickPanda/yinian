import { z } from "zod";

export const BlueprintStatusSchema = z.enum([
  "draft",
  "reviewing",
  "confirmed",
  "converted",
]);

export const BlueprintSpecSchema = z.object({
  id: z.string(),
  idea_id: z.string(),

  version: z.number().int().positive().default(1),

  status: BlueprintStatusSchema.default("draft"),

  project: z.object({
    id: z.string(),
    name: z.string(),
    tagline: z.string().default(""),
    mission: z.string().default(""),
  }),

  positioning: z.object({
    target_users: z.array(z.string()).default([]),
    core_problem: z.array(z.string()).default([]),
    value_props: z.array(z.string()).default([]),
    differentiation: z.array(z.string()).default([]),
  }),

  mvp_scope: z.object({
    include: z.array(z.string()).default([]),
    exclude: z.array(z.string()).default([]),
  }),

  stack: z.object({
    frontend: z.string().optional(),
    backend: z.string().optional(),
    runtime: z.string().optional(),
    database: z.string().optional(),
    ai: z.string().optional(),
    notes: z.array(z.string()).default([]),
  }).default({}),

  milestones: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      goal: z.string(),
      order: z.number().int(),
    })
  ).default([]),

  features: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      description: z.string().default(""),
      priority: z.enum(["P0", "P1", "P2", "P3"]).default("P1"),
      stage: z.enum([
        "idea",
        "spec",
        "planning",
        "build",
        "review",
        "test",
        "launch",
      ]).default("idea"),
      depends_on: z.array(z.string()).default([]),
    })
  ).default([]),

  risks: z.array(z.string()).default([]),

  immediate_next_steps: z.array(z.string()).default([]),

  created_at: z.string(),
  updated_at: z.string(),
});

export type BlueprintSpec = z.infer<typeof BlueprintSpecSchema>;