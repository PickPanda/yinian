import { z } from "zod";

export const SkillKindSchema = z.enum([
  "persona",
  "capability",
  "tool",
]);

export const SkillSourceSchema = z.enum([
  "builtin",
  "user",
  "imported",
  "generated",
]);

export const SkillScopeSchema = z.enum([
  "roundtable",
  "system",
  "project",
  "workspace",
  "general",
]);

export const SkillVisibilitySchema = z.enum([
  "public",
  "internal",
]);

export const SkillCategorySchema = z.enum([
  "strategy",
  "product",
  "market",
  "tech",
  "user",
  "growth",
  "finance",
  "custom",
]);

export const SkillPromptRuntimeSchema = z.object({
  type: z.literal("prompt"),
});

export const SkillInstalledRuntimeSchema = z.object({
  type: z.literal("installed"),
  skill_id: z.string(),
  entry: z.string().default("SKILL.md"),
  files: z.record(z.string()).optional(),
});

export const SkillRuntimeSchema = z.discriminatedUnion("type", [
  SkillPromptRuntimeSchema,
  SkillInstalledRuntimeSchema,
]);

export const SkillSpecSchema = z.object({
  id: z.string(),
  name: z.string(),

  kind: SkillKindSchema.default("persona"),
  source: SkillSourceSchema.default("user"),
  scope: SkillScopeSchema.default("general"),
  visibility: SkillVisibilitySchema.default("public"),

  title: z.string(),
  category: SkillCategorySchema,

  description: z.string().default(""),

  avatar: z.string().optional(),

  prompt: z.string(),
  runtime: SkillRuntimeSchema.optional(),

  style: z.string().default("direct"),

  enabled: z.boolean().default(true),

  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});

export type SkillSpec = z.infer<typeof SkillSpecSchema>;
export type SkillKind = z.infer<typeof SkillKindSchema>;
export type SkillSource = z.infer<typeof SkillSourceSchema>;
export type SkillScope = z.infer<typeof SkillScopeSchema>;
export type SkillVisibility = z.infer<typeof SkillVisibilitySchema>;
export type SkillRuntime = z.infer<typeof SkillRuntimeSchema>;
export type SkillPromptRuntime = z.infer<typeof SkillPromptRuntimeSchema>;
export type SkillInstalledRuntime = z.infer<typeof SkillInstalledRuntimeSchema>;
