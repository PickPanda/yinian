import {
  buildFeatureCommitReply,
  buildFeatureListReply,
  buildFeatureDedupeReply,
  buildFeatureUpdateReply,
} from "./feature-action-reply";
import { saveChatState } from "@workflow/workspace";
import {
  CHAT_LLM_SOURCE_PREFIXES,
  CHAT_MESSAGE_EVENT_TYPES,
  type ChatSession,
} from "@workflow/protocol";
import {
  FEATURE_CANDIDATE_SOURCES,
  commitFeatureCandidates,
  dedupeProjectFeatures,
  readFeatureCandidates,
  readProjectFeatureList,
  updateProjectFeature,
} from "@/modules/project-runtime/feature";
import { readTrimmedString } from "@/shared/value-readers";
import type { ChatRecommendedAction } from "./action-types";
import { appendExecutorAssistantMessage } from "./executor-message";

export type ExecuteFeatureActionInput = {
  workflowRoot: string;
  chatId: string;
  session: ChatSession;
  state: Record<string, unknown>;
  action: ChatRecommendedAction;
};

export async function executeCreateFeatureAction(input: ExecuteFeatureActionInput) {
  const payload =
    input.action.payload && typeof input.action.payload === "object"
      ? input.action.payload
      : {};
  const featureCandidates = readFeatureCandidates(payload.feature_candidates);
  const candidateSource = readTrimmedString(payload.feature_candidates_source);

  if (featureCandidates.length === 0) {
    throw new Error("CREATE_FEATURE requires authoritative feature_candidates");
  }

  if (
    candidateSource !== FEATURE_CANDIDATE_SOURCES.FEATURE_AGENT &&
    candidateSource !== FEATURE_CANDIDATE_SOURCES.EXPLICIT_CONFIRMATION
  ) {
    throw new Error("CREATE_FEATURE requires a trusted feature_candidates source");
  }

  const snapshot = await commitFeatureCandidates({
    currentState: input.state,
    payload: {
      ...payload,
      feature_candidates: featureCandidates,
    },
  });
  const nextState = {
    ...input.state,
    feature_snapshot: snapshot,
  };

  await saveChatState(input.workflowRoot, input.chatId, nextState);

  const message = await appendExecutorAssistantMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    action: input.action,
    content: buildFeatureCommitReply(snapshot),
    executionResult: snapshot,
    state: nextState,
    llmSource: `${CHAT_LLM_SOURCE_PREFIXES.CHAT_EXECUTOR}/create_feature`,
    extra: {
      event_type: CHAT_MESSAGE_EVENT_TYPES.FEATURES_COMMITTED,
      feature_snapshot: snapshot,
      project_id: snapshot.project_id,
      project_workflow_root: snapshot.project_workflow_root,
    },
  });

  return {
    kind: input.action.kind,
    messages: [message],
    blueprint: null,
    recipe: null,
    feature_snapshot: snapshot,
    created_count: snapshot.created_count,
    existing_count: snapshot.existing_count,
  };
}

export async function executeReadFeatureListAction(input: ExecuteFeatureActionInput) {
  const result = await readProjectFeatureList({
    currentState: input.state,
    payload: input.action.payload,
  });
  const nextState = {
    ...input.state,
    feature_snapshot: result.feature_snapshot,
  };

  await saveChatState(input.workflowRoot, input.chatId, nextState);

  const message = await appendExecutorAssistantMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    action: input.action,
    content: buildFeatureListReply(result, input.action.payload),
    executionResult: result,
    state: nextState,
    llmSource: `${CHAT_LLM_SOURCE_PREFIXES.CHAT_EXECUTOR}/read_feature_list`,
    extra: {
      event_type: CHAT_MESSAGE_EVENT_TYPES.FEATURES_READ,
      feature_snapshot: result.feature_snapshot,
      project_id: result.project_id,
      project_workflow_root: result.project_workflow_root,
    },
  });

  return {
    kind: input.action.kind,
    messages: [message],
    blueprint: null,
    recipe: null,
    feature_snapshot: result.feature_snapshot,
    total: result.total,
  };
}

export async function executeDedupeFeatureAction(input: ExecuteFeatureActionInput) {
  const result = await dedupeProjectFeatures({
    currentState: input.state,
    payload: input.action.payload,
  });
  const nextState = {
    ...input.state,
    feature_snapshot: result.feature_snapshot,
  };
  const postDedupeList = await readProjectFeatureList({
    currentState: nextState,
    payload: {
      ...(input.action.payload ?? {}),
      limit: 8,
    },
  });

  await saveChatState(input.workflowRoot, input.chatId, nextState);

  const message = await appendExecutorAssistantMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    action: input.action,
    content: buildFeatureDedupeReply(result, postDedupeList),
    executionResult: { ...result, current_list: postDedupeList },
    state: nextState,
    llmSource: `${CHAT_LLM_SOURCE_PREFIXES.CHAT_EXECUTOR}/dedupe_feature`,
    extra: {
      event_type: CHAT_MESSAGE_EVENT_TYPES.FEATURES_DEDUPED,
      feature_snapshot: result.feature_snapshot,
      project_id: result.project_id,
      project_workflow_root: result.project_workflow_root,
    },
  });

  return {
    kind: input.action.kind,
    messages: [message],
    blueprint: null,
    recipe: null,
    feature_snapshot: result.feature_snapshot,
    duplicate_group_count: result.duplicate_group_count,
    removed_feature_ids: result.removed_feature_ids,
    kept_feature_ids: result.kept_feature_ids,
  };
}

export async function executeUpdateFeatureAction(input: ExecuteFeatureActionInput) {
  const result = await updateProjectFeature({
    currentState: input.state,
    payload: input.action.payload,
  });
  const nextState = {
    ...input.state,
    feature_snapshot: result.feature_snapshot,
  };

  await saveChatState(input.workflowRoot, input.chatId, nextState);

  const message = await appendExecutorAssistantMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    action: input.action,
    content: buildFeatureUpdateReply(result),
    executionResult: result,
    state: nextState,
    llmSource: `${CHAT_LLM_SOURCE_PREFIXES.CHAT_EXECUTOR}/update_feature`,
    extra: {
      event_type: CHAT_MESSAGE_EVENT_TYPES.FEATURE_UPDATED,
      feature_snapshot: result.feature_snapshot,
      project_id: result.project_id,
      project_workflow_root: result.project_workflow_root,
      feature_id: result.feature_id,
    },
  });

  return {
    kind: input.action.kind,
    messages: [message],
    blueprint: null,
    recipe: null,
    feature_snapshot: result.feature_snapshot,
    feature_id: result.feature_id,
    feature_name: result.feature_name,
    changed_fields: result.changed_fields,
  };
}
