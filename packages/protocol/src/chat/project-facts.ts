import { z } from "zod";

export const ChatProjectSourceSchema = z.enum(["new", "imported"]);

export const ChatProjectFactsSchema = z.object({
  project_exists: z.boolean().default(false),
  project_source: ChatProjectSourceSchema.optional(),
  project_id: z.string().optional(),
  project_root: z.string().optional(),
  blueprint_id: z.string().optional(),
  recipe_id: z.string().optional(),
});

export type ChatProjectSource = z.infer<typeof ChatProjectSourceSchema>;
export type ChatProjectFacts = z.infer<typeof ChatProjectFactsSchema>;
