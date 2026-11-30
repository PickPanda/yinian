import { z } from "zod";

export const ConversationRoleSchema = z.enum([
  "user",
  "assistant",
  "skill",
  "system",
]);

export const ConversationMessageSchema = z.object({
  id: z.string(),
  idea_id: z.string(),

  role: ConversationRoleSchema,

  speaker: z.string().optional(),

  content: z.string(),

  stage: z.enum([
    "explore",
    "shape",
    "review",
    "blueprint_ready",
    "converted",
  ]),

  metadata: z.record(z.string(), z.any()).default({}),

  created_at: z.string(),
});

export const IdeaSessionSchema = z.object({
  id: z.string(),
  idea_id: z.string(),

  title: z.string(),

  messages: z.array(ConversationMessageSchema).default([]),

  current_stage: z.enum([
    "explore",
    "shape",
    "review",
    "blueprint_ready",
    "converted",
  ]),

  created_at: z.string(),
  updated_at: z.string(),
});

export type ConversationMessage = z.infer<typeof ConversationMessageSchema>;
export type IdeaSession = z.infer<typeof IdeaSessionSchema>;