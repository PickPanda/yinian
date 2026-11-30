import { z } from "zod";
import { ChatSubAgentKindSchema } from "./agent-delegation";
import { ChatStatePatchSchema } from "./state-patch";

export const ChatAgentArtifactRefSchema = z.object({
  kind: z.string(),
  id: z.string(),
});

export const ChatAgentExecutionStatusSchema = z.enum([
  "completed",
  "blocked",
  "skipped",
]);

export const ChatAgentResultSchema = z.object({
  agent: ChatSubAgentKindSchema,
  goal: z.string(),
  status: ChatAgentExecutionStatusSchema,
  summary: z.string(),
  outputs: z.record(z.string(), z.unknown()).default({}),
  state_patch: ChatStatePatchSchema.optional(),
  artifacts: z.array(ChatAgentArtifactRefSchema).default([]),
});

export const ChatAgentResultListSchema = z.array(ChatAgentResultSchema).default([]);

export type ChatAgentArtifactRef = z.infer<typeof ChatAgentArtifactRefSchema>;
export type ChatAgentExecutionStatus = z.infer<typeof ChatAgentExecutionStatusSchema>;
export type ChatAgentResult = z.infer<typeof ChatAgentResultSchema>;
