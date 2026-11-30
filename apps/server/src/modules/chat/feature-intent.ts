import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  type ChatActionKind,
  type ChatDelegationIntent,
  type ChatFeatureIntentType,
} from "@workflow/protocol";

export function filterDelegationIntentsByFeatureIntentType(input: {
  featureIntentType: ChatFeatureIntentType;
  intents: ChatDelegationIntent[];
}) {
  if (
    input.featureIntentType !== CHAT_FEATURE_INTENT_TYPES.READ &&
    input.featureIntentType !== CHAT_FEATURE_INTENT_TYPES.EXECUTE
  ) {
    return input.intents;
  }

  return input.intents.filter((intent) => intent.agent !== "feature");
}

export function resolveFeatureIntentTypeFromActionKind(
  kind: ChatActionKind
): ChatFeatureIntentType {
  if (kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST) {
    return CHAT_FEATURE_INTENT_TYPES.READ;
  }

  if (
    kind === CHAT_ACTION_KINDS.CREATE_FEATURE ||
    kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE ||
    kind === CHAT_ACTION_KINDS.UPDATE_FEATURE
  ) {
    return CHAT_FEATURE_INTENT_TYPES.EXECUTE;
  }

  return CHAT_FEATURE_INTENT_TYPES.NONE;
}
