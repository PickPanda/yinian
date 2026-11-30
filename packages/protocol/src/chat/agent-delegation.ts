import { z } from "zod";

export const CHAT_SUB_AGENT_KIND_VALUES = [
  "product",
  "roundtable",
  "architecture",
  "engineering",
  "feature",
  "project",
] as const;

export const ChatSubAgentKindSchema = z.enum(CHAT_SUB_AGENT_KIND_VALUES);

export const CHAT_DELEGATION_INPUT_SCOPE_VALUES = [
  "current_turn",
  "session_state",
  "artifacts",
  "project_runtime",
] as const;

export const ChatDelegationInputScopeSchema = z.enum(
  CHAT_DELEGATION_INPUT_SCOPE_VALUES
);

export const ChatDelegationIntentSchema = z.object({
  agent: ChatSubAgentKindSchema,
  goal: z.string(),
  reason: z.string(),
  input_scope: ChatDelegationInputScopeSchema,
  expected_outputs: z.array(z.string()).default([]),
  confirm_required: z.boolean().default(false),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const ChatDelegationIntentListSchema = z.array(
  ChatDelegationIntentSchema
).default([]);

export type ChatSubAgentKind = z.infer<typeof ChatSubAgentKindSchema>;
export type ChatDelegationInputScope = z.infer<
  typeof ChatDelegationInputScopeSchema
>;
export type ChatDelegationIntent = z.infer<typeof ChatDelegationIntentSchema>;
