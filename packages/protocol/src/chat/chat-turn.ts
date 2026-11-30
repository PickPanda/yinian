import { z } from "zod";
import { ChatDelegationIntentListSchema } from "./agent-delegation";
import { ChatAgentResultListSchema } from "./agent-result";
import { ChatConversationStageSchema } from "./conversation-stage";
import { ChatIterationFactsSchema } from "./iteration-facts";
import { ChatProjectFactsSchema } from "./project-facts";
import { ChatProjectModeSchema } from "./project-mode";
import { ChatStageMetaSchema, ChatStageSchema } from "./stage";
import { ChatStatePatchSchema } from "./state-patch";

export const ChatFeatureSnapshotItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string(),
  flow_id: z.string().optional(),
});

export const ChatFeatureSnapshotSchema = z.object({
  project_id: z.string().optional(),
  project_workflow_root: z.string(),
  created_count: z.number().int().min(0),
  existing_count: z.number().int().min(0),
  total: z.number().int().min(0),
  items: z.array(ChatFeatureSnapshotItemSchema).default([]),
});

const DISCUSSION_INTERACTION_MODE = "discussion";
const ADVICE_REQUESTED_INTERACTION_MODE = "advice_requested";
const ACTION_REQUESTED_INTERACTION_MODE = "action_requested";

export const CHAT_INTERACTION_MODES = {
  DISCUSSION: DISCUSSION_INTERACTION_MODE,
  ADVICE_REQUESTED: ADVICE_REQUESTED_INTERACTION_MODE,
  ACTION_REQUESTED: ACTION_REQUESTED_INTERACTION_MODE,
} as const;

export const CHAT_INTERACTION_MODE_VALUES = [
  DISCUSSION_INTERACTION_MODE,
  ADVICE_REQUESTED_INTERACTION_MODE,
  ACTION_REQUESTED_INTERACTION_MODE,
] as const;

export const ChatInteractionModeSchema = z.enum(CHAT_INTERACTION_MODE_VALUES);

export const ChatActionPrioritySchema = z.enum(["p0", "p1", "p2"]);

const NONE_FEATURE_INTENT_TYPE = "none";
const READ_FEATURE_INTENT_TYPE = "read";
const GOVERN_FEATURE_INTENT_TYPE = "govern";
const EXECUTE_FEATURE_INTENT_TYPE = "execute";

export const CHAT_FEATURE_INTENT_TYPES = {
  NONE: NONE_FEATURE_INTENT_TYPE,
  READ: READ_FEATURE_INTENT_TYPE,
  GOVERN: GOVERN_FEATURE_INTENT_TYPE,
  EXECUTE: EXECUTE_FEATURE_INTENT_TYPE,
} as const;

export const CHAT_FEATURE_INTENT_TYPE_VALUES = [
  NONE_FEATURE_INTENT_TYPE,
  READ_FEATURE_INTENT_TYPE,
  GOVERN_FEATURE_INTENT_TYPE,
  EXECUTE_FEATURE_INTENT_TYPE,
] as const;

export const ChatFeatureIntentTypeSchema = z.enum(
  CHAT_FEATURE_INTENT_TYPE_VALUES
);

const CONTINUE_CHAT_ACTION_KIND = "continue_chat";
const SUGGEST_SKILL_REVIEW_ACTION_KIND = "suggest_skill_review";
const GENERATE_BLUEPRINT_ACTION_KIND = "generate_blueprint";
const REVISE_BLUEPRINT_ACTION_KIND = "revise_blueprint";
const GENERATE_RECIPE_ACTION_KIND = "generate_recipe";
const REVISE_RECIPE_ACTION_KIND = "revise_recipe";
const RUN_ROUNDTABLE_ACTION_KIND = "run_roundtable";
const CREATE_PROJECT_ACTION_KIND = "create_project";
const CREATE_FEATURE_ACTION_KIND = "create_feature";
const READ_FEATURE_LIST_ACTION_KIND = "read_feature_list";
const DEDUPE_FEATURE_ACTION_KIND = "dedupe_feature";
const UPDATE_FEATURE_ACTION_KIND = "update_feature";
const OPEN_PROJECT_ACTION_KIND = "open_project";
const OPEN_BLUEPRINT_ACTION_KIND = "open_blueprint";
const OPEN_RECIPE_ACTION_KIND = "open_recipe";

export const CHAT_ACTION_KINDS = {
  CONTINUE_CHAT: CONTINUE_CHAT_ACTION_KIND,
  SUGGEST_SKILL_REVIEW: SUGGEST_SKILL_REVIEW_ACTION_KIND,
  GENERATE_BLUEPRINT: GENERATE_BLUEPRINT_ACTION_KIND,
  REVISE_BLUEPRINT: REVISE_BLUEPRINT_ACTION_KIND,
  GENERATE_RECIPE: GENERATE_RECIPE_ACTION_KIND,
  REVISE_RECIPE: REVISE_RECIPE_ACTION_KIND,
  RUN_ROUNDTABLE: RUN_ROUNDTABLE_ACTION_KIND,
  CREATE_PROJECT: CREATE_PROJECT_ACTION_KIND,
  CREATE_FEATURE: CREATE_FEATURE_ACTION_KIND,
  READ_FEATURE_LIST: READ_FEATURE_LIST_ACTION_KIND,
  DEDUPE_FEATURE: DEDUPE_FEATURE_ACTION_KIND,
  UPDATE_FEATURE: UPDATE_FEATURE_ACTION_KIND,
  OPEN_PROJECT: OPEN_PROJECT_ACTION_KIND,
  OPEN_BLUEPRINT: OPEN_BLUEPRINT_ACTION_KIND,
  OPEN_RECIPE: OPEN_RECIPE_ACTION_KIND,
} as const;

export const CHAT_ACTION_KIND_VALUES = [
  CONTINUE_CHAT_ACTION_KIND,
  SUGGEST_SKILL_REVIEW_ACTION_KIND,
  GENERATE_BLUEPRINT_ACTION_KIND,
  REVISE_BLUEPRINT_ACTION_KIND,
  GENERATE_RECIPE_ACTION_KIND,
  REVISE_RECIPE_ACTION_KIND,
  RUN_ROUNDTABLE_ACTION_KIND,
  CREATE_PROJECT_ACTION_KIND,
  CREATE_FEATURE_ACTION_KIND,
  READ_FEATURE_LIST_ACTION_KIND,
  DEDUPE_FEATURE_ACTION_KIND,
  UPDATE_FEATURE_ACTION_KIND,
  OPEN_PROJECT_ACTION_KIND,
  OPEN_BLUEPRINT_ACTION_KIND,
  OPEN_RECIPE_ACTION_KIND,
] as const;

export const CHAT_NEXT_ACTION_VALUES = [
  CHAT_ACTION_KINDS.CONTINUE_CHAT,
  CHAT_ACTION_KINDS.SUGGEST_SKILL_REVIEW,
  CHAT_ACTION_KINDS.GENERATE_BLUEPRINT,
  CHAT_ACTION_KINDS.CREATE_PROJECT,
  CHAT_ACTION_KINDS.CREATE_FEATURE,
] as const;

export const ChatNextActionSchema = z.enum(CHAT_NEXT_ACTION_VALUES);
export const ChatActionKindSchema = z.enum(CHAT_ACTION_KIND_VALUES);

export const CHAT_RECOMMENDED_ACTION_SOURCES = {
  REASONER: "reasoner",
} as const;

export const CHAT_RECOMMENDED_ACTION_SOURCE_VALUES = [
  CHAT_RECOMMENDED_ACTION_SOURCES.REASONER,
] as const;

export const ChatRecommendedActionSourceSchema = z.enum(
  CHAT_RECOMMENDED_ACTION_SOURCE_VALUES
);
export type ChatRecommendedActionSource = z.infer<
  typeof ChatRecommendedActionSourceSchema
>;

export const CHAT_REQUESTED_ACTION_SOURCES = {
  REASONER: "reasoner",
  PENDING_ACTION: "pending_action",
} as const;

export const CHAT_REQUESTED_ACTION_SOURCE_VALUES = [
  CHAT_REQUESTED_ACTION_SOURCES.REASONER,
  CHAT_REQUESTED_ACTION_SOURCES.PENDING_ACTION,
] as const;

export const ChatRequestedActionSourceSchema = z.enum(
  CHAT_REQUESTED_ACTION_SOURCE_VALUES
);
export type ChatRequestedActionSource = z.infer<
  typeof ChatRequestedActionSourceSchema
>;

export const CHAT_REQUESTED_ACTION_PLAN_STATUSES = {
  BLOCKED: "blocked",
  PENDING: "pending",
  EXECUTE: "execute",
} as const;

export const CHAT_REQUESTED_ACTION_PLAN_STATUS_VALUES = [
  CHAT_REQUESTED_ACTION_PLAN_STATUSES.BLOCKED,
  CHAT_REQUESTED_ACTION_PLAN_STATUSES.PENDING,
  CHAT_REQUESTED_ACTION_PLAN_STATUSES.EXECUTE,
] as const;

export const ChatRequestedActionPlanStatusSchema = z.enum(
  CHAT_REQUESTED_ACTION_PLAN_STATUS_VALUES
);
export type ChatRequestedActionPlanStatus = z.infer<
  typeof ChatRequestedActionPlanStatusSchema
>;

export const CHAT_LLM_SOURCES = {
  UNKNOWN: "unknown",
  LOCAL_FALLBACK: "local_fallback",
} as const;

export const CHAT_LLM_SOURCE_PREFIXES = {
  PERSONA: "persona",
  CHAT_EXECUTOR: "chat-executor",
  PROJECT_MATERIALIZER: "project_materializer",
} as const;

export const ChatRecommendedActionCandidateSchema = z.object({
  kind: ChatActionKindSchema,
  title: z.string(),
  description: z.string().optional(),
  priority: ChatActionPrioritySchema,
  reason: z.string(),
  payload: z.record(z.string(), z.any()).optional(),
});

const NONE_PENDING_ACTION_DECISION_TYPE = "none";
const CONFIRM_PENDING_ACTION_DECISION_TYPE = "confirm";
const CANCEL_PENDING_ACTION_DECISION_TYPE = "cancel";
const REVISE_PENDING_ACTION_DECISION_TYPE = "revise";
const UNCLEAR_PENDING_ACTION_DECISION_TYPE = "unclear";

export const CHAT_PENDING_ACTION_DECISION_TYPES = {
  NONE: NONE_PENDING_ACTION_DECISION_TYPE,
  CONFIRM: CONFIRM_PENDING_ACTION_DECISION_TYPE,
  CANCEL: CANCEL_PENDING_ACTION_DECISION_TYPE,
  REVISE: REVISE_PENDING_ACTION_DECISION_TYPE,
  UNCLEAR: UNCLEAR_PENDING_ACTION_DECISION_TYPE,
} as const;

export const CHAT_PENDING_ACTION_DECISION_TYPE_VALUES = [
  NONE_PENDING_ACTION_DECISION_TYPE,
  CONFIRM_PENDING_ACTION_DECISION_TYPE,
  CANCEL_PENDING_ACTION_DECISION_TYPE,
  REVISE_PENDING_ACTION_DECISION_TYPE,
  UNCLEAR_PENDING_ACTION_DECISION_TYPE,
] as const;

export const ChatPendingActionDecisionTypeSchema = z.enum(
  CHAT_PENDING_ACTION_DECISION_TYPE_VALUES
);

export const CHAT_MESSAGE_EVENT_TYPES = {
  BLUEPRINT_GENERATED: "blueprint_generated",
  RECIPE_GENERATED: "recipe_generated",
  PROJECT_CREATED: "project_created",
  FEATURES_COMMITTED: "features_committed",
  FEATURES_READ: "features_read",
  FEATURES_DEDUPED: "features_deduped",
  FEATURE_UPDATED: "feature_updated",
} as const;

export const CHAT_MESSAGE_EVENT_TYPE_VALUES = [
  CHAT_MESSAGE_EVENT_TYPES.BLUEPRINT_GENERATED,
  CHAT_MESSAGE_EVENT_TYPES.RECIPE_GENERATED,
  CHAT_MESSAGE_EVENT_TYPES.PROJECT_CREATED,
  CHAT_MESSAGE_EVENT_TYPES.FEATURES_COMMITTED,
  CHAT_MESSAGE_EVENT_TYPES.FEATURES_READ,
  CHAT_MESSAGE_EVENT_TYPES.FEATURES_DEDUPED,
  CHAT_MESSAGE_EVENT_TYPES.FEATURE_UPDATED,
] as const;

export const ChatMessageEventTypeSchema = z.enum(CHAT_MESSAGE_EVENT_TYPE_VALUES);

export const ChatPendingActionDecisionSchema = z.object({
  decision: ChatPendingActionDecisionTypeSchema.default(
    CHAT_PENDING_ACTION_DECISION_TYPES.NONE
  ),
  reason: z.string().optional(),
  payload_patch: z.record(z.string(), z.any()).default({}),
});

export const ChatProjectAssessmentSchema = z.object({
  title: z.string(),
  summary: z.string(),
  current_focus: z.string(),
  why_now: z.string(),
  next_step: z.string(),
  risks: z.array(z.string()).default([]),
});

export const ChatProjectExecutionStatusSchema = z.enum([
  "early",
  "forming",
  "ready",
  "executing",
  "blocked",
]);

export const ChatProjectExecutionAssessmentSchema = z.object({
  status: ChatProjectExecutionStatusSchema,
  progress_summary: z.string(),
  current_bottleneck: z.string(),
  most_important_gap: z.string(),
  recommended_focus: z.string(),
  why_now: z.string(),
});

export const ChatFeaturePriorityReadinessSchema = z.enum([
  "idea",
  "forming",
  "ready",
  "active",
  "blocked",
]);

export const ChatPrioritizedFeatureSchema = z.object({
  feature_id: z.string().optional(),
  title: z.string(),
  priority: ChatActionPrioritySchema,
  readiness: ChatFeaturePriorityReadinessSchema,
  why_now: z.string(),
  missing_for_start: z.array(z.string()).default([]),
});

export const ChatFeaturePrioritizationSchema = z.object({
  top_feature_id: z.string().optional(),
  top_feature_title: z.string(),
  top_feature_reason: z.string(),
  ranked_features: z.array(ChatPrioritizedFeatureSchema).max(5).default([]),
});

export const CHAT_UI_HINT_MODES = {
  EMPTY: "empty",
  COLLECTING: "collecting",
  SUMMARIZING: "summarizing",
  READY_TO_PLAN: "ready_to_plan",
  READY_TO_BUILD: "ready_to_build",
  EXECUTING: "executing",
} as const;

export const ChatUiHintModeSchema = z.enum([
  CHAT_UI_HINT_MODES.EMPTY,
  CHAT_UI_HINT_MODES.COLLECTING,
  CHAT_UI_HINT_MODES.SUMMARIZING,
  CHAT_UI_HINT_MODES.READY_TO_PLAN,
  CHAT_UI_HINT_MODES.READY_TO_BUILD,
  CHAT_UI_HINT_MODES.EXECUTING,
]);

export const CHAT_UI_HINT_PRIMARY_FOCUSES = {
  THOUGHTS: "thoughts",
  GOAL_ANALYSIS: "goal_analysis",
  BLUEPRINT: "blueprint",
  TECH_DECISION: "tech_decision",
  PROJECT_CREATION: "project_creation",
  FEATURE_EXECUTION: "feature_execution",
} as const;

export const ChatUiHintPrimaryFocusSchema = z.enum([
  CHAT_UI_HINT_PRIMARY_FOCUSES.THOUGHTS,
  CHAT_UI_HINT_PRIMARY_FOCUSES.GOAL_ANALYSIS,
  CHAT_UI_HINT_PRIMARY_FOCUSES.BLUEPRINT,
  CHAT_UI_HINT_PRIMARY_FOCUSES.TECH_DECISION,
  CHAT_UI_HINT_PRIMARY_FOCUSES.PROJECT_CREATION,
  CHAT_UI_HINT_PRIMARY_FOCUSES.FEATURE_EXECUTION,
]);

export const CHAT_UI_SECTION_IDS = {
  CURRENT_SITUATION: "current_situation",
  NEXT_STEP_ADVICE: "next_step_advice",
  PENDING_DECISIONS: "pending_decisions",
  CONFIRMED_FACTS: "confirmed_facts",
  IDEA_DIGEST: "idea_digest",
  PRODUCT_DIRECTION: "product_direction",
  ITERATION_PRIORITIES: "iteration_priorities",
  RISK_SIGNALS: "risk_signals",
  DISCUSSION_PARTICIPANTS: "discussion_participants",
  ADVANCED_CONTEXT: "advanced_context",
} as const;

export const ChatUiSectionIdSchema = z.enum([
  CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
  CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
  CHAT_UI_SECTION_IDS.PENDING_DECISIONS,
  CHAT_UI_SECTION_IDS.CONFIRMED_FACTS,
  CHAT_UI_SECTION_IDS.IDEA_DIGEST,
  CHAT_UI_SECTION_IDS.PRODUCT_DIRECTION,
  CHAT_UI_SECTION_IDS.ITERATION_PRIORITIES,
  CHAT_UI_SECTION_IDS.RISK_SIGNALS,
  CHAT_UI_SECTION_IDS.DISCUSSION_PARTICIPANTS,
  CHAT_UI_SECTION_IDS.ADVANCED_CONTEXT,
]);

export const CHAT_UI_SECTION_EMPHASIS = {
  PRIMARY: "primary",
  SECONDARY: "secondary",
  MUTED: "muted",
} as const;

export const ChatUiSectionEmphasisSchema = z.enum([
  CHAT_UI_SECTION_EMPHASIS.PRIMARY,
  CHAT_UI_SECTION_EMPHASIS.SECONDARY,
  CHAT_UI_SECTION_EMPHASIS.MUTED,
]);

export const CHAT_UI_SUMMARY_VARIANTS = {
  WARMUP: "warmup",
  THOUGHT_DIGEST: "thought_digest",
  STAGE_SUMMARY: "stage_summary",
} as const;

export const ChatUiSummaryVariantSchema = z.enum([
  CHAT_UI_SUMMARY_VARIANTS.WARMUP,
  CHAT_UI_SUMMARY_VARIANTS.THOUGHT_DIGEST,
  CHAT_UI_SUMMARY_VARIANTS.STAGE_SUMMARY,
]);

export const ChatUiHintSchema = z.object({
  mode: ChatUiHintModeSchema,
  primary_focus: ChatUiHintPrimaryFocusSchema,
  visible_sections: z.array(ChatUiSectionIdSchema).max(6).default([]),
  section_emphasis: z.record(z.string(), ChatUiSectionEmphasisSchema).default({}),
  summary_variant: ChatUiSummaryVariantSchema.optional(),
});

export const ChatTurnResultSchema = z.object({
  reply_md: z.string(),

  stage: ChatStageSchema,
  stage_meta: ChatStageMetaSchema,
  project_mode: ChatProjectModeSchema.optional(),
  conversation_stage: ChatConversationStageSchema.optional(),

  clarity: z.number().min(0).max(100),
  maturity: z.number().min(0).max(100),

  state_patch: ChatStatePatchSchema,
  project_facts: ChatProjectFactsSchema.optional(),
  iteration_facts: ChatIterationFactsSchema.optional(),
  agent_results: ChatAgentResultListSchema,

  questions: z.object({
    critical: z.array(z.string()).max(2).default([]),
    optional: z.array(z.string()).default([]),
    suggested_focus: z.string().optional(),
  }).default({
    critical: [],
    optional: [],
  }),

  next_action: ChatNextActionSchema,

  interaction_mode: ChatInteractionModeSchema.default(CHAT_INTERACTION_MODES.DISCUSSION),
  feature_intent_type: ChatFeatureIntentTypeSchema.default(
    CHAT_FEATURE_INTENT_TYPES.NONE
  ),

  reasoning_summary: z.string().optional(),

  ui_hint: ChatUiHintSchema.optional(),

  recommended_actions: z
    .array(ChatRecommendedActionCandidateSchema)
    .max(3)
    .default([]),

  pending_action_decision: ChatPendingActionDecisionSchema.default({
    decision: CHAT_PENDING_ACTION_DECISION_TYPES.NONE,
    payload_patch: {},
  }),

  delegation_intents: ChatDelegationIntentListSchema,

  action_buttons: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      action: z.string(),
      primary: z.boolean().default(false),
    })
  ).default([]),
});

export type ChatTurnResult = z.infer<typeof ChatTurnResultSchema>;
export type ChatNextAction = z.infer<typeof ChatNextActionSchema>;
export type ChatInteractionMode = z.infer<typeof ChatInteractionModeSchema>;
export type ChatFeatureIntentType = z.infer<typeof ChatFeatureIntentTypeSchema>;
export type ChatActionPriority = z.infer<typeof ChatActionPrioritySchema>;
export type ChatActionKind = z.infer<typeof ChatActionKindSchema>;
export type ChatProjectAssessment = z.infer<
  typeof ChatProjectAssessmentSchema
>;
export type ChatProjectExecutionStatus = z.infer<
  typeof ChatProjectExecutionStatusSchema
>;
export type ChatProjectExecutionAssessment = z.infer<
  typeof ChatProjectExecutionAssessmentSchema
>;
export type ChatFeatureSnapshot = z.infer<typeof ChatFeatureSnapshotSchema>;
export type ChatFeaturePriorityReadiness = z.infer<
  typeof ChatFeaturePriorityReadinessSchema
>;
export type ChatPrioritizedFeature = z.infer<
  typeof ChatPrioritizedFeatureSchema
>;
export type ChatFeaturePrioritization = z.infer<
  typeof ChatFeaturePrioritizationSchema
>;
export type ChatUiHintMode = z.infer<typeof ChatUiHintModeSchema>;
export type ChatUiHintPrimaryFocus = z.infer<typeof ChatUiHintPrimaryFocusSchema>;
export type ChatUiSectionId = z.infer<typeof ChatUiSectionIdSchema>;
export type ChatUiSectionEmphasis = z.infer<typeof ChatUiSectionEmphasisSchema>;
export type ChatUiSummaryVariant = z.infer<typeof ChatUiSummaryVariantSchema>;
export type ChatUiHint = z.infer<typeof ChatUiHintSchema>;
export type ChatRecommendedActionCandidate = z.infer<
  typeof ChatRecommendedActionCandidateSchema
>;
export type ChatPendingActionDecisionType = z.infer<
  typeof ChatPendingActionDecisionTypeSchema
>;
export type ChatPendingActionDecision = z.infer<
  typeof ChatPendingActionDecisionSchema
>;
