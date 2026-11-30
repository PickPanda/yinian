import { z } from "zod";

const CHAT_STAGE_VALUES = [
  "explore",
  "blueprint",
  "tech_alignment",
  "project_ready",
  "project_created",
 ] as const;

const LEGACY_CHAT_STAGE_MAP: Record<string, (typeof CHAT_STAGE_VALUES)[number]> = {
  explore: "explore",
  shape: "blueprint",
  review: "blueprint",
  blueprint_ready: "blueprint",
  execution: "project_ready",
};

export const ChatStageSchema = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  return LEGACY_CHAT_STAGE_MAP[value] ?? value;
}, z.enum(CHAT_STAGE_VALUES));

export const ChatStageMetaSchema = z.object({
  stage: ChatStageSchema,
  label: z.string(),
  objective: z.string(),
  next_step: z.string(),
  pending_signals: z.array(z.string()).default([]),
  readiness: z.object({
    blueprint_ready: z.boolean().default(false),
    recipe_ready: z.boolean().default(false),
    project_ready: z.boolean().default(false),
    blueprint_missing: z.array(z.string()).default([]),
    recipe_missing: z.array(z.string()).default([]),
    missing_requirements: z.array(z.string()).default([]),
  }),
});

export type ChatStage = z.infer<typeof ChatStageSchema>;
export type ChatStageMeta = z.infer<typeof ChatStageMetaSchema>;
