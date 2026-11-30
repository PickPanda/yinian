import { z } from "zod";

const TURN_STARTED_EVENT = "turn_started";
const CONTEXT_PREPARED_EVENT = "context_prepared";
const MAIN_AGENT_ANALYZING_EVENT = "main_agent_analyzing";
const DELEGATION_PLANNED_EVENT = "delegation_planned";
const AGENT_STARTED_EVENT = "agent_started";
const AGENT_COMPLETED_EVENT = "agent_completed";
const RESPONSE_COMPOSING_EVENT = "response_composing";
const COMPLETED_EVENT = "completed";
const FAILED_EVENT = "failed";

export const CHAT_THINKING_EVENT_TYPES = {
  TURN_STARTED: TURN_STARTED_EVENT,
  CONTEXT_PREPARED: CONTEXT_PREPARED_EVENT,
  MAIN_AGENT_ANALYZING: MAIN_AGENT_ANALYZING_EVENT,
  DELEGATION_PLANNED: DELEGATION_PLANNED_EVENT,
  AGENT_STARTED: AGENT_STARTED_EVENT,
  AGENT_COMPLETED: AGENT_COMPLETED_EVENT,
  RESPONSE_COMPOSING: RESPONSE_COMPOSING_EVENT,
  COMPLETED: COMPLETED_EVENT,
  FAILED: FAILED_EVENT,
} as const;

export const CHAT_THINKING_EVENT_TYPE_VALUES = [
  TURN_STARTED_EVENT,
  CONTEXT_PREPARED_EVENT,
  MAIN_AGENT_ANALYZING_EVENT,
  DELEGATION_PLANNED_EVENT,
  AGENT_STARTED_EVENT,
  AGENT_COMPLETED_EVENT,
  RESPONSE_COMPOSING_EVENT,
  COMPLETED_EVENT,
  FAILED_EVENT,
] as const;

export const ChatThinkingEventTypeSchema = z.enum(
  CHAT_THINKING_EVENT_TYPE_VALUES
);

const ACTIVE_STATUS = "active";
const COMPLETED_STATUS = "completed";
const ERROR_STATUS = "error";

export const CHAT_THINKING_EVENT_STATUSES = {
  ACTIVE: ACTIVE_STATUS,
  COMPLETED: COMPLETED_STATUS,
  ERROR: ERROR_STATUS,
} as const;

export const CHAT_THINKING_EVENT_STATUS_VALUES = [
  ACTIVE_STATUS,
  COMPLETED_STATUS,
  ERROR_STATUS,
] as const;

export const ChatThinkingEventStatusSchema = z.enum(
  CHAT_THINKING_EVENT_STATUS_VALUES
);

const SUMMARY_DISPLAY_KIND = "summary";
const STEP_DISPLAY_KIND = "step";
const ACTION_DISPLAY_KIND = "action";
const ARTIFACT_DISPLAY_KIND = "artifact";
const RESULT_DISPLAY_KIND = "result";

export const CHAT_THINKING_DISPLAY_KINDS = {
  SUMMARY: SUMMARY_DISPLAY_KIND,
  STEP: STEP_DISPLAY_KIND,
  ACTION: ACTION_DISPLAY_KIND,
  ARTIFACT: ARTIFACT_DISPLAY_KIND,
  RESULT: RESULT_DISPLAY_KIND,
} as const;

export const CHAT_THINKING_DISPLAY_KIND_VALUES = [
  SUMMARY_DISPLAY_KIND,
  STEP_DISPLAY_KIND,
  ACTION_DISPLAY_KIND,
  ARTIFACT_DISPLAY_KIND,
  RESULT_DISPLAY_KIND,
] as const;

export const ChatThinkingDisplayKindSchema = z.enum(
  CHAT_THINKING_DISPLAY_KIND_VALUES
);

const FILE_ARTIFACT_KIND = "file";
const COMMAND_ARTIFACT_KIND = "command";
const NOTE_ARTIFACT_KIND = "note";

export const CHAT_THINKING_ARTIFACT_KINDS = {
  FILE: FILE_ARTIFACT_KIND,
  COMMAND: COMMAND_ARTIFACT_KIND,
  NOTE: NOTE_ARTIFACT_KIND,
} as const;

export const CHAT_THINKING_ARTIFACT_KIND_VALUES = [
  FILE_ARTIFACT_KIND,
  COMMAND_ARTIFACT_KIND,
  NOTE_ARTIFACT_KIND,
] as const;

export const ChatThinkingArtifactKindSchema = z.enum(
  CHAT_THINKING_ARTIFACT_KIND_VALUES
);

const READ_ARTIFACT_ACTION = "read";
const CREATE_ARTIFACT_ACTION = "create";
const UPDATE_ARTIFACT_ACTION = "update";
const DELETE_ARTIFACT_ACTION = "delete";
const RUN_ARTIFACT_ACTION = "run";
const VALIDATE_ARTIFACT_ACTION = "validate";
const NOTE_ARTIFACT_ACTION = "note";

export const CHAT_THINKING_ARTIFACT_ACTIONS = {
  READ: READ_ARTIFACT_ACTION,
  CREATE: CREATE_ARTIFACT_ACTION,
  UPDATE: UPDATE_ARTIFACT_ACTION,
  DELETE: DELETE_ARTIFACT_ACTION,
  RUN: RUN_ARTIFACT_ACTION,
  VALIDATE: VALIDATE_ARTIFACT_ACTION,
  NOTE: NOTE_ARTIFACT_ACTION,
} as const;

export const CHAT_THINKING_ARTIFACT_ACTION_VALUES = [
  READ_ARTIFACT_ACTION,
  CREATE_ARTIFACT_ACTION,
  UPDATE_ARTIFACT_ACTION,
  DELETE_ARTIFACT_ACTION,
  RUN_ARTIFACT_ACTION,
  VALIDATE_ARTIFACT_ACTION,
  NOTE_ARTIFACT_ACTION,
] as const;

export const ChatThinkingArtifactActionSchema = z.enum(
  CHAT_THINKING_ARTIFACT_ACTION_VALUES
);

export const ChatThinkingArtifactSchema = z.object({
  kind: ChatThinkingArtifactKindSchema,
  action: ChatThinkingArtifactActionSchema,
  label: z.string(),
  value: z.string().optional(),
  path: z.string().optional(),
  additions: z.number().int().optional(),
  deletions: z.number().int().optional(),
});

export const ChatThinkingEventSchema = z.object({
  id: z.string(),
  request_id: z.string(),
  sequence: z.number().int().min(1),
  type: ChatThinkingEventTypeSchema,
  status: ChatThinkingEventStatusSchema,
  display_kind: ChatThinkingDisplayKindSchema,
  title: z.string(),
  summary: z.string().optional(),
  agent: z.string().optional(),
  agent_label: z.string().optional(),
  chat_id: z.string().optional(),
  group_key: z.string().optional(),
  artifacts: z.array(ChatThinkingArtifactSchema).default([]),
  started_at: z.string().optional(),
  created_at: z.string(),
  completed_at: z.string().optional(),
  duration_ms: z.number().int().min(0).optional(),
});

export const ChatThinkingEventListSchema = z.array(ChatThinkingEventSchema);

export type ChatThinkingEventType = z.infer<typeof ChatThinkingEventTypeSchema>;
export type ChatThinkingEventStatus = z.infer<
  typeof ChatThinkingEventStatusSchema
>;
export type ChatThinkingDisplayKind = z.infer<
  typeof ChatThinkingDisplayKindSchema
>;
export type ChatThinkingArtifact = z.infer<typeof ChatThinkingArtifactSchema>;
export type ChatThinkingEvent = z.infer<typeof ChatThinkingEventSchema>;
