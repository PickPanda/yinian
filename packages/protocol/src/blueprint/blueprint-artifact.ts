import { z } from "zod";

export const BlueprintArtifactTypeSchema = z.enum([
  "blueprint_md",
  "roadmap_md",
  "feature_backlog_md",
  "stack_md",
  "project_yaml",
]);

export const BlueprintArtifactSchema = z.object({
  id: z.string(),
  blueprint_id: z.string(),

  type: BlueprintArtifactTypeSchema,

  title: z.string(),

  content: z.string(),

  path: z.string().optional(),

  version: z.number().int().positive().default(1),

  created_at: z.string(),
});

export type BlueprintArtifact = z.infer<typeof BlueprintArtifactSchema>;