import {
  CHAT_ACTION_KINDS,
  CHAT_ACTION_KIND_VALUES,
  CHAT_DELEGATION_INPUT_SCOPE_VALUES,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_FEATURE_INTENT_TYPE_VALUES,
  CHAT_INTERACTION_MODES,
  CHAT_INTERACTION_MODE_VALUES,
  CHAT_NEXT_ACTION_VALUES,
  CHAT_PENDING_ACTION_DECISION_TYPES,
  CHAT_PENDING_ACTION_DECISION_TYPE_VALUES,
  CHAT_SUB_AGENT_KIND_VALUES,
  type ChatActionKind,
  type ChatDelegationIntent,
  type ChatFeatureIntentType,
  type ChatInteractionMode,
  type ChatNextAction,
  type ChatPendingActionDecisionType,
} from "@workflow/protocol";

const CHAT_ACTION_KIND_SET = new Set<string>(CHAT_ACTION_KIND_VALUES);
const CHAT_SUB_AGENT_KIND_SET = new Set<string>(CHAT_SUB_AGENT_KIND_VALUES);
const CHAT_DELEGATION_INPUT_SCOPE_SET = new Set<string>(
  CHAT_DELEGATION_INPUT_SCOPE_VALUES,
);
const CHAT_INTERACTION_MODE_SET = new Set<string>(CHAT_INTERACTION_MODE_VALUES);
const CHAT_FEATURE_INTENT_TYPE_SET = new Set<string>(
  CHAT_FEATURE_INTENT_TYPE_VALUES
);
const CHAT_NEXT_ACTION_SET = new Set<string>(CHAT_NEXT_ACTION_VALUES);
const CHAT_PENDING_ACTION_DECISION_TYPE_SET = new Set<string>(
  CHAT_PENDING_ACTION_DECISION_TYPE_VALUES,
);

export function normalizeFeatureCandidate(item: unknown) {
  if (typeof item === "string" && item.trim()) {
    return {
      title: item.trim(),
      description: "",
      flow_id: "development" as const,
    };
  }

  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return null;
  }

  const record = item as Record<string, unknown>;
  const title =
    typeof record.title === "string" && record.title.trim()
      ? record.title.trim()
      : null;

  if (!title) {
    return null;
  }

  const description = typeof record.description === "string" ? record.description : "";
  const flowId =
    record.flow_id === "development" ||
    record.flow_id === "design" ||
    record.flow_id === "research" ||
    record.flow_id === "content"
      ? record.flow_id
      : "development";

  return {
    title,
    description,
    flow_id: flowId,
  };
}

export function normalizeRecommendedActions(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .slice(0, 3)
    .map((item) => {
      const record = item as Record<string, unknown>;
      const kind = normalizeChatActionKind(record.kind);
      const title =
        typeof record.title === "string" && record.title.trim()
          ? record.title.trim()
          : "继续对话";
      const priority =
        record.priority === "p0" || record.priority === "p1" || record.priority === "p2"
          ? record.priority
          : "p1";
      const reason =
        typeof record.reason === "string" && record.reason.trim()
          ? record.reason.trim()
          : "基于当前上下文的建议";

      return {
        kind,
        title,
        description:
          typeof record.description === "string" && record.description.trim()
            ? record.description.trim()
            : undefined,
        priority,
        reason,
        payload:
          record.payload &&
          typeof record.payload === "object" &&
          !Array.isArray(record.payload)
            ? (record.payload as Record<string, unknown>)
            : undefined,
      };
    });
}

export function normalizeDelegationIntents(value: unknown): ChatDelegationIntent[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .slice(0, 3)
    .map((item) => {
      const record = item as Record<string, unknown>;
      const agent =
        typeof record.agent === "string" && CHAT_SUB_AGENT_KIND_SET.has(record.agent)
          ? record.agent
          : null;
      const goal =
        typeof record.goal === "string" && record.goal.trim()
          ? record.goal.trim()
          : "";
      const reason =
        typeof record.reason === "string" && record.reason.trim()
          ? record.reason.trim()
          : "";

      if (!agent || !goal || !reason) {
        return null;
      }

      return {
        agent,
        goal,
        reason,
        input_scope:
          typeof record.input_scope === "string" &&
          CHAT_DELEGATION_INPUT_SCOPE_SET.has(record.input_scope)
            ? record.input_scope
            : "session_state",
        expected_outputs: Array.isArray(record.expected_outputs)
          ? record.expected_outputs.filter(
              (entry): entry is string =>
                typeof entry === "string" && entry.trim().length > 0,
            )
          : [],
        confirm_required: record.confirm_required === true,
        payload:
          record.payload && typeof record.payload === "object" && !Array.isArray(record.payload)
            ? (record.payload as Record<string, unknown>)
            : {},
      };
    })
    .filter(
      (
        item,
      ): item is ChatDelegationIntent => Boolean(item)
    );
}

export function normalizePendingActionDecision(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      decision: CHAT_PENDING_ACTION_DECISION_TYPES.NONE,
      reason: undefined,
      payload_patch: {},
    };
  }

  const record = value as Record<string, unknown>;
  return {
    decision: normalizePendingActionDecisionType(record.decision),
    reason:
      typeof record.reason === "string" && record.reason.trim()
        ? record.reason.trim()
        : undefined,
    payload_patch:
      record.payload_patch &&
      typeof record.payload_patch === "object" &&
      !Array.isArray(record.payload_patch)
        ? (record.payload_patch as Record<string, unknown>)
        : {},
  };
}

export function normalizeChatActionKind(value: unknown): ChatActionKind {
  return typeof value === "string" && CHAT_ACTION_KIND_SET.has(value)
    ? (value as ChatActionKind)
    : CHAT_ACTION_KINDS.CONTINUE_CHAT;
}

export function normalizeChatInteractionMode(value: unknown): ChatInteractionMode {
  return typeof value === "string" && CHAT_INTERACTION_MODE_SET.has(value)
    ? (value as ChatInteractionMode)
    : CHAT_INTERACTION_MODES.DISCUSSION;
}

export function normalizeChatFeatureIntentType(value: unknown): ChatFeatureIntentType {
  return typeof value === "string" && CHAT_FEATURE_INTENT_TYPE_SET.has(value)
    ? (value as ChatFeatureIntentType)
    : CHAT_FEATURE_INTENT_TYPES.NONE;
}

export function normalizeChatNextAction(value: unknown): ChatNextAction | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  if (value === "continue_exploration" || value === "continue_discussion") {
    return CHAT_ACTION_KINDS.CONTINUE_CHAT;
  }

  return CHAT_NEXT_ACTION_SET.has(value) ? (value as ChatNextAction) : undefined;
}

export function normalizePendingActionDecisionType(
  value: unknown,
): ChatPendingActionDecisionType {
  return typeof value === "string" && CHAT_PENDING_ACTION_DECISION_TYPE_SET.has(value)
    ? (value as ChatPendingActionDecisionType)
    : CHAT_PENDING_ACTION_DECISION_TYPES.NONE;
}
