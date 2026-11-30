import { z } from "zod";
import { ChatStageSchema } from "./stage";

export const ChatPurposeSchema = z.enum([
  "idea_incubation",
  "blueprint_generation",
  "feature_refinement",
  "flow_execution",
  "skill_review",
  "general",
]);

export const ChatSessionStatusSchema = z.enum([
  "active",
  "archived",
]);

export const ChatMessageRoleSchema = z.enum([
  "user",
  "assistant",
  "skill",
  "system",
]);

export const ChatMessageSchema = z.object({
  id: z.string(),

  role: ChatMessageRoleSchema,

  speaker: z.string().optional(),

  content: z.string(),

  created_at: z.string(),

  meta: z.record(z.string(), z.any()).default({}),
});

export const ChatSessionSchema = z.object({
  id: z.string(),

  purpose: ChatPurposeSchema,

  status: ChatSessionStatusSchema.default("active"),

  related: z
    .object({
      idea_id: z.string().optional(),
      blueprint_id: z.string().optional(),
      recipe_id: z.string().optional(),
      project_id: z.string().optional(),
      feature_id: z.string().optional(),
      flow_id: z.string().optional(),
      stage_id: z.string().optional(),
    })
    .default({}),

  stage: ChatStageSchema.default("explore"),

  messages: z.array(ChatMessageSchema).default([]),

  created_at: z.string(),
  updated_at: z.string(),
});

export type ChatPurpose = z.infer<typeof ChatPurposeSchema>;
export type ChatSessionStatus = z.infer<typeof ChatSessionStatusSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type ChatSession = z.infer<typeof ChatSessionSchema>;
