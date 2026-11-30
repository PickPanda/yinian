import { z } from "zod";

export const CHAT_CONVERSATION_STAGE_VALUES = [
  "direction_exploration",
  "roundtable_discussion",
  "blueprint_design",
  "project_design",
  "project_ready",
  "import_assessment",
  "project_scan",
  "feature_structuring",
  "feature_iteration",
  "release_preparation",
] as const;

export const ChatConversationStageSchema = z.enum(
  CHAT_CONVERSATION_STAGE_VALUES
);

export type ChatConversationStage = z.infer<
  typeof ChatConversationStageSchema
>;
