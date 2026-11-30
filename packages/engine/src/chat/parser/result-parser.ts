import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  ChatTurnResultSchema,
  type ChatNextAction,
  type ChatFeatureIntentType,
  type ChatSession,
  type ChatStage,
} from "@workflow/protocol";
import { safeParseJson } from "@workflow/llm";
import { enrichStatePatchFromInput } from "./state-enrichment";
import {
  normalizeChatStage,
  resolveConversationStage,
} from "../stage/rules";
import { buildChatStageMeta } from "../stage/meta";
import {
  extractJsonObject,
  normalizeChatClarity,
  normalizeChatMaturity,
  normalizeChatQuestions,
  normalizeUiHint,
  readRawLlmStage,
} from "./result-parser-normalizers";
import {
  normalizeDelegationIntents,
  normalizeChatFeatureIntentType,
  normalizeChatInteractionMode,
  normalizeChatNextAction,
  normalizeFeatureCandidate,
  normalizePendingActionDecision,
  normalizeRecommendedActions,
} from "./result-parser-action-normalizers";

export function parseChatTurnResult(
  content: string,
  context: {
    input?: string;
    session?: ChatSession;
    current_state?: Record<string, unknown>;
  },
) {
  const directNormalized = normalizeChatTurnResultPayload(
    safeParseJson(content),
    context,
  );
  const direct = ChatTurnResultSchema.safeParse(directNormalized.payload);
  if (direct.success) {
    return {
      success: true as const,
      data: direct.data,
      stage_debug: directNormalized.stageDebug,
    };
  }

  const extracted = extractJsonObject(content);
  if (extracted) {
    const extractedNormalized = normalizeChatTurnResultPayload(
      safeParseJson(extracted),
      context,
    );
    const extractedParsed = ChatTurnResultSchema.safeParse(
      extractedNormalized.payload,
    );
    if (extractedParsed.success) {
      return {
        success: true as const,
        data: extractedParsed.data,
        stage_debug: extractedNormalized.stageDebug,
      };
    }

    return extractedParsed;
  }

  return direct;
}

function normalizeChatTurnResultPayload(
  value: unknown,
  context: {
    input?: string;
    session?: ChatSession;
    current_state?: Record<string, unknown>;
  },
) {
  const stageDebug = {
    raw_llm_stage: readRawLlmStage(value),
  };

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      payload: value,
      stageDebug,
    };
  }

  const payload = value as Record<string, unknown>;
  const nextAction = normalizeChatNextAction(payload.next_action);
  const requestedStage = normalizeChatStage(payload.stage, "explore");
  const normalizedQuestions = normalizeChatQuestions(payload.questions);
  const interactionMode = normalizeChatInteractionMode(payload.interaction_mode);
  const statePatch = payload.state_patch;

  if (!hasPatchRecord(statePatch)) {
    const currentState = context.current_state;
    const stage = resolveConversationStage({
      requestedStage,
      session: context.session,
      currentState,
      nextAction,
    });

    return {
      payload: buildNormalizedPayload({
        payload,
        inputText: context.input,
        stage,
        currentState,
        nextAction,
        interactionMode,
        normalizedQuestions,
      }),
      stageDebug,
    };
  }

  const statePatchRecord = statePatch as Record<string, unknown>;
  const patchRecord = statePatch.patch;
  const enrichedPatchRecord = enrichStatePatchFromInput({
    input: context.input ?? "",
    currentState: context.current_state ?? {},
    patchRecord,
  });
  const featureCandidates = enrichedPatchRecord.feature_candidates;
  const nextState = {
    ...(context.current_state ?? {}),
    ...enrichedPatchRecord,
  };
  const stage = resolveConversationStage({
    requestedStage,
    session: context.session,
    currentState: nextState,
    nextAction,
  });

  return {
    payload: {
      ...buildNormalizedPayload({
        payload,
          inputText: context.input,
        stage,
        currentState: nextState,
        nextAction,
        interactionMode,
        normalizedQuestions,
      }),
      stage,
      state_patch: {
        ...statePatchRecord,
        patch: {
          ...enrichedPatchRecord,
          feature_candidates: Array.isArray(featureCandidates)
            ? featureCandidates.map(normalizeFeatureCandidate).filter(Boolean)
            : featureCandidates,
        },
      },
    },
    stageDebug,
  };
}

function hasPatchRecord(value: unknown): value is { patch: Record<string, unknown> } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const patch = (value as Record<string, unknown>).patch;
  return Boolean(patch && typeof patch === "object" && !Array.isArray(patch));
}

function buildNormalizedPayload(input: {
  payload: Record<string, unknown>;
  stage: ChatStage;
  inputText?: string;
  currentState?: Record<string, unknown>;
  nextAction?: ChatNextAction;
  interactionMode: ReturnType<typeof normalizeChatInteractionMode>;
  normalizedQuestions: ReturnType<typeof normalizeChatQuestions>;
}) {
  const delegationIntents = normalizeDelegationIntents(
    input.payload.delegation_intents
  );
  const parsedRecommendedActions = normalizeRecommendedActions(
    input.payload.recommended_actions
  );
  const recommendedActions = ensureFeatureIntentRecommendedActionsFromInput({
    featureIntentType: resolveChatFeatureIntentType({
      value: input.payload.feature_intent_type,
      nextAction: input.nextAction,
      delegationIntents,
      recommendedActions: parsedRecommendedActions,
    }),
    actions: parsedRecommendedActions,
    inputText: input.inputText,
  });
  const featureIntentType = resolveChatFeatureIntentType({
    value: input.payload.feature_intent_type,
    nextAction: input.nextAction,
    delegationIntents,
    recommendedActions,
  });

  return {
    ...input.payload,
    questions: input.normalizedQuestions,
    ui_hint: normalizeUiHint(input.payload.ui_hint),
    stage: input.stage,
    clarity: normalizeChatClarity(input.payload.clarity, input.currentState),
    maturity: normalizeChatMaturity(
      input.payload.maturity,
      input.stage,
      input.currentState,
    ),
    next_action: input.nextAction ?? CHAT_ACTION_KINDS.CONTINUE_CHAT,
    stage_meta: buildChatStageMeta({
      stage: input.stage,
      currentState: input.currentState,
      nextAction: input.nextAction,
    }),
    interaction_mode: input.interactionMode,
    feature_intent_type: featureIntentType,
    reasoning_summary:
      typeof input.payload.reasoning_summary === "string"
        ? input.payload.reasoning_summary
        : undefined,
    delegation_intents: delegationIntents,
    recommended_actions: recommendedActions,
    pending_action_decision: normalizePendingActionDecision(
      input.payload.pending_action_decision,
    ),
  };
}

function ensureFeatureIntentRecommendedActionsFromInput(input: {
  featureIntentType: ChatFeatureIntentType;
  actions: ReturnType<typeof normalizeRecommendedActions>;
  inputText?: string;
}) {
  const text = (input.inputText ?? "").trim();

  if (input.featureIntentType === CHAT_FEATURE_INTENT_TYPES.READ) {
    const readPayload = buildFeatureReadPayloadFromInput(text);
    const nextActions = input.actions.map((action) =>
      action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
        ? {
            ...action,
            payload: {
              ...(action.payload ?? {}),
              ...readPayload,
            },
          }
        : action
    );

    if (nextActions.some((action) => action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST)) {
      return nextActions;
    }

    return [
      {
        kind: CHAT_ACTION_KINDS.READ_FEATURE_LIST,
        title: "读取当前 Features",
        description: undefined,
        priority: "p0" as const,
        reason: "当前已经明确要求读取真实 Feature 列表。",
        payload: readPayload,
      },
      ...nextActions,
    ].slice(0, 3);
  }

  if (input.featureIntentType !== CHAT_FEATURE_INTENT_TYPES.EXECUTE) {
    return input.actions;
  }

  if (input.actions.some((action) => isFeatureExecuteAction(action.kind))) {
    return input.actions;
  }

  if (!text) {
    return input.actions;
  }

  if (looksLikeFeatureDedupeRequest(text)) {
    return [
      {
        kind: CHAT_ACTION_KINDS.DEDUPE_FEATURE,
        title: "删除重复 Features",
        description: undefined,
        priority: "p0" as const,
        reason: "当前已经明确要求删除重复 Feature 并保留主记录。",
        payload: undefined,
      },
      ...input.actions,
    ].slice(0, 3);
  }

  return input.actions;
}

function looksLikeFeatureDedupeRequest(input: string) {
  return /去重|删除重复|删掉重复|清理重复|重复项/.test(input);
}

function buildFeatureReadPayloadFromInput(input: string) {
  if (!input) {
    return {};
  }

  if (looksLikeFeatureDuplicateCheckRequest(input)) {
    return {
      read_mode: "duplicates_only",
      focus_topic: "检查当前还剩哪些重复 Feature",
      expected_outcome: "得到当前剩余重复 Feature 分组列表",
    };
  }

  return {};
}

function looksLikeFeatureDuplicateCheckRequest(input: string) {
  return /还有没有重复|还有重复|是否有重复|看下.*重复|检查.*重复|核对.*重复/.test(
    input
  );
}

function isFeatureExecuteAction(kind: ReturnType<typeof normalizeRecommendedActions>[number]["kind"]) {
  return (
    kind === CHAT_ACTION_KINDS.CREATE_FEATURE ||
    kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE ||
    kind === CHAT_ACTION_KINDS.UPDATE_FEATURE
  );
}

function resolveChatFeatureIntentType(input: {
  value: unknown;
  nextAction?: ChatNextAction;
  delegationIntents: ReturnType<typeof normalizeDelegationIntents>;
  recommendedActions: ReturnType<typeof normalizeRecommendedActions>;
}): ChatFeatureIntentType {
  const normalized = normalizeChatFeatureIntentType(input.value);
  if (normalized !== CHAT_FEATURE_INTENT_TYPES.NONE) {
    return normalized;
  }

  if (input.delegationIntents.some((intent) => intent.agent === "feature")) {
    return CHAT_FEATURE_INTENT_TYPES.GOVERN;
  }

  if (
    input.nextAction === CHAT_ACTION_KINDS.CREATE_FEATURE ||
    input.recommendedActions.some((action) =>
      action.kind === CHAT_ACTION_KINDS.CREATE_FEATURE ||
      action.kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE ||
      action.kind === CHAT_ACTION_KINDS.UPDATE_FEATURE
    )
  ) {
    return CHAT_FEATURE_INTENT_TYPES.EXECUTE;
  }

  if (
    input.recommendedActions.some(
      (action) => action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
    )
  ) {
    return CHAT_FEATURE_INTENT_TYPES.READ;
  }

  return CHAT_FEATURE_INTENT_TYPES.NONE;
}
