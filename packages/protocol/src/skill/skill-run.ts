import { z } from "zod";

export const SkillRunModeSchema = z.enum([
  "single",
  "roundtable",
  "auto_suggested",
]);

export const SkillOpinionSchema = z.object({
  skill_id: z.string(),
  skill_name: z.string(),

  summary: z.string(),

  observations: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),

  decision_impact: z.string().default(""),

  should_update_canvas: z.boolean().default(true),
});

export const SkillSchema = z.object({
  id: z.string(),
  idea_id: z.string(),

  mode: SkillRunModeSchema,

  skill_ids: z.array(z.string()),

  input_context: z.string(),

  opinions: z.array(SkillOpinionSchema).default([]),

  synthesis: z.object({
    summary: z.string().default(""),
    consensus: z.array(z.string()).default([]),
    conflicts: z.array(z.string()).default([]),
    recommended_next_step: z.string().default(""),
  }).default({}),

  created_at: z.string(),
});

export type SkillOpinion = z.infer<typeof SkillOpinionSchema>;
export type Skill = z.infer<typeof SkillSchema>;