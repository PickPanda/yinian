/**
 * 待确认动作编排层：
 * 负责确认态继续、取消、修订，以及自动请求动作的统一处理。
 */
import { appendChatMessage, loadChatSession, saveChatSession } from "@workflow/workspace";
import { runChatTurn } from "@workflow/engine";
import {
  CHAT_ACTION_KINDS,
  CHAT_FEATURE_INTENT_TYPES,
  CHAT_INTERACTION_MODES,
  CHAT_PENDING_ACTION_DECISION_TYPES,
  CHAT_REQUESTED_ACTION_PLAN_STATUSES,
  CHAT_REQUESTED_ACTION_SOURCES,
  type ChatRequestedActionSource,
} from "@workflow/protocol";
import {
  readStringArray,
  readTrimmedString,
} from "../../../shared/value-readers";
import { applyChatActionPolicy, guardExplicitChatAction } from "./action-policy";
import type { ChatReasonerOutput, ChatRecommendedAction } from "./action-types";
import {
  buildPendingAction,
  clearPendingAction,
  patchPendingAction,
  readPendingAction,
  setPendingAction,
} from "./confirmation";
import { executeChatAction, isExecutorAction } from "./action-executor";
import { resolveFeatureIntentTypeFromActionKind } from "../feature-intent";
import { buildAssistantMessageMeta } from "../response/chat-response-builder";
import { resolveStageMeta } from "../stage";
import { syncPendingActionState } from "../session/chat-state-facts";

export async function planRequestedAction(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
  source: ChatRequestedActionSource;
  requestedAction?: {
    kind: string;
    payload?: Record<string, unknown>;
  };
  action?: ChatRecommendedAction;
  confirmed: boolean;
}) {
  const actionKind = input.action?.kind ?? input.requestedAction?.kind;

  if (!actionKind) {
    throw new Error("planRequestedAction requires action or requestedAction");
  }

  const stageMeta = resolveStageMeta({
    meta: {
      next_action:
        actionKind === CHAT_ACTION_KINDS.CREATE_PROJECT
          ? CHAT_ACTION_KINDS.CREATE_PROJECT
          : CHAT_ACTION_KINDS.CONTINUE_CHAT,
    },
    state: input.state,
    fallbackStage: input.session.stage,
    fallbackNextAction:
      actionKind === CHAT_ACTION_KINDS.CREATE_PROJECT
        ? CHAT_ACTION_KINDS.CREATE_PROJECT
        : CHAT_ACTION_KINDS.CONTINUE_CHAT,
  });
  const action =
    input.action ??
    (await guardExplicitChatAction({
      workflowRoot: input.workflowRoot,
      kind: input.requestedAction?.kind as Parameters<
        typeof guardExplicitChatAction
      >[0]["kind"],
      payload: input.requestedAction?.payload,
      source:
        input.source === CHAT_REQUESTED_ACTION_SOURCES.PENDING_ACTION
          ? "pending_action"
          : "reasoner",
      confirmed: input.confirmed,
      stageMeta,
      session: input.session,
      currentState: input.state,
    }));

  if (!action.enabled) {
    return {
      status: CHAT_REQUESTED_ACTION_PLAN_STATUSES.BLOCKED,
      action,
    };
  }

  if (action.confirmRequired && !input.confirmed) {
    return {
      status: CHAT_REQUESTED_ACTION_PLAN_STATUSES.PENDING,
      action,
      nextState: syncPendingActionState(
        setPendingAction(input.state, buildPendingAction(action))
      ),
    };
  }

  return {
    status: CHAT_REQUESTED_ACTION_PLAN_STATUSES.EXECUTE,
    action,
    nextState: clearPendingAction(input.state),
  };
}

type PlannedRequestedAction = Awaited<ReturnType<typeof planRequestedAction>>;

export function selectAutoRequestedAction(input: {
  pendingAction: unknown;
  interactionMode: ChatReasonerOutput["interaction_mode"];
  featureIntentType: ChatReasonerOutput["feature_intent_type"];
  recommendedActions: ChatRecommendedAction[];
}) {
  if (input.pendingAction) {
    return undefined;
  }

  if (input.featureIntentType === CHAT_FEATURE_INTENT_TYPES.READ) {
    return input.recommendedActions.find(
      (action) =>
        action.enabled && action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST
    );
  }

  if (input.interactionMode !== CHAT_INTERACTION_MODES.ACTION_REQUESTED) {
    return undefined;
  }

  return input.recommendedActions.find(
    (action) => action.enabled && isExecutorAction(action.kind)
  );
}

export async function handlePendingActionDecision(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  nextState: Record<string, unknown>;
  pendingAction: NonNullable<ReturnType<typeof readPendingAction>>;
  result: Awaited<ReturnType<typeof runChatTurn>>["result"];
  stageMeta: ReturnType<typeof resolveStageMeta>;
  recommendedActions: Awaited<ReturnType<typeof applyChatActionPolicy>>;
  llmSource: string;
  persistProgress: (input: {
    nextState: Record<string, unknown>;
    stage: ReturnType<typeof resolveStageMeta>["stage"];
  }) => Promise<Awaited<ReturnType<typeof loadChatSession>>>;
  buildDetailResponse: (messages: Awaited<ReturnType<typeof executePlannedAction>>["messages"]) => Promise<unknown>;
}) {
  const decision = input.result.pending_action_decision.decision;

  if (decision === CHAT_PENDING_ACTION_DECISION_TYPES.CANCEL) {
    return {
      nextState: clearPendingAction(input.nextState),
    };
  }

  if (decision === CHAT_PENDING_ACTION_DECISION_TYPES.REVISE) {
    return {
      nextState: patchPendingActionState({
        state: input.nextState,
        pendingAction: input.pendingAction,
        payloadPatch: input.result.pending_action_decision.payload_patch,
      }),
    };
  }

  if (decision !== CHAT_PENDING_ACTION_DECISION_TYPES.CONFIRM) {
    return {
      nextState: input.nextState,
    };
  }

  const mergedPayload = {
    ...input.pendingAction.payload,
    ...input.result.pending_action_decision.payload_patch,
  };
  const planned = await planRequestedAction({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    state: input.nextState,
    source: CHAT_REQUESTED_ACTION_SOURCES.PENDING_ACTION,
    requestedAction: {
      kind: input.pendingAction.kind,
      payload: mergedPayload,
    },
    confirmed: true,
  });
  const nextState = resolvePlannedNextState({
    planned,
    fallbackState: input.nextState,
    blockedState: patchPendingActionState({
      state: input.nextState,
      pendingAction: input.pendingAction,
      payloadPatch: input.result.pending_action_decision.payload_patch,
    }),
  });

  return await persistAndBuildPlannedActionResponse({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    planned,
    nextState,
    source: CHAT_REQUESTED_ACTION_SOURCES.PENDING_ACTION,
    stageMeta: input.stageMeta,
    recommendedActions: input.recommendedActions,
    llmSource: input.llmSource,
    persistProgress: input.persistProgress,
    buildDetailResponse: input.buildDetailResponse,
  });
}

export async function handleAutoRequestedAction(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  nextState: Record<string, unknown>;
  autoRequestedAction: ChatRecommendedAction;
  result: Awaited<ReturnType<typeof runChatTurn>>["result"];
  stageMeta: ReturnType<typeof resolveStageMeta>;
  recommendedActions: Awaited<ReturnType<typeof applyChatActionPolicy>>;
  llmSource: string;
  persistProgress: (input: {
    nextState: Record<string, unknown>;
    stage: ReturnType<typeof resolveStageMeta>["stage"];
  }) => Promise<Awaited<ReturnType<typeof loadChatSession>>>;
  buildDetailResponse: (messages: Awaited<ReturnType<typeof executePlannedAction>>["messages"]) => Promise<unknown>;
}) {
  const planned = await planRequestedAction({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    state: input.nextState,
    source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
    action: input.autoRequestedAction,
    confirmed: true,
  });
  const nextState = resolvePlannedNextState({
    planned,
    fallbackState: input.nextState,
  });

  const response = await persistAndBuildPlannedActionResponse({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    planned,
    nextState,
    source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
    stageMeta: input.stageMeta,
    recommendedActions: input.recommendedActions,
    llmSource: input.llmSource,
    persistProgress: input.persistProgress,
    buildDetailResponse: input.buildDetailResponse,
  });
  return response;
}

export async function handleRequestedActionFromDialogue(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  nextState: Record<string, unknown>;
  requestedAction: {
    kind: string;
    payload?: Record<string, unknown>;
  };
  stageMeta: ReturnType<typeof resolveStageMeta>;
  llmSource: string;
  persistProgress: (input: {
    nextState: Record<string, unknown>;
    stage: ReturnType<typeof resolveStageMeta>["stage"];
  }) => Promise<Awaited<ReturnType<typeof loadChatSession>>>;
  buildDetailResponse: (messages: Awaited<ReturnType<typeof executePlannedAction>>["messages"]) => Promise<unknown>;
}) {
  const planned = await planRequestedAction({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    state: input.nextState,
    source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
    requestedAction: input.requestedAction,
    confirmed: false,
  });
  const nextState = resolvePlannedNextState({
    planned,
    fallbackState: input.nextState,
  });

  const response = await persistAndBuildPlannedActionResponse({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    planned,
    nextState,
    source: CHAT_REQUESTED_ACTION_SOURCES.REASONER,
    stageMeta: input.stageMeta,
    recommendedActions: [],
    llmSource: input.llmSource,
    persistProgress: input.persistProgress,
    buildDetailResponse: input.buildDetailResponse,
  });
  return response.response;
}

export async function executePlannedAction(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
  source: ChatRequestedActionSource;
  action: PlannedRequestedAction["action"];
}) {
  let execution;
  try {
    execution = await executeChatAction({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      session: input.session,
      state: input.state,
      action: input.action,
    });
  } catch (error) {
    console.error("[chat-action] execution failed", {
      chatId: input.chatId,
      kind: input.action.kind,
      source: input.source,
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }

  if (!execution) {
    throw new Error(`Unsupported requested action: ${input.action.kind}`);
  }

  return execution;
}

export async function appendPlannedActionMessage(input: {
  workflowRoot: string;
  chatId: string;
  planned: PlannedRequestedAction;
  stageMeta: ReturnType<typeof resolveStageMeta>;
  recommendedActions: Awaited<ReturnType<typeof applyChatActionPolicy>>;
  llmSource: string;
}) {
  return await appendChatMessage(input.workflowRoot, input.chatId, {
    role: "assistant",
    content: buildPlannedActionReply(input.planned, input.stageMeta),
    meta: buildAssistantMessageMeta({
      stageMeta: input.stageMeta,
      clarity: 0,
      maturity: 0,
      nextAction:
        input.planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.PENDING
          ? input.planned.action.kind
          : CHAT_ACTION_KINDS.CONTINUE_CHAT,
      questions: {
        critical: [],
        optional: [],
      },
      interactionMode: CHAT_INTERACTION_MODES.ACTION_REQUESTED,
      featureIntentType: resolveFeatureIntentTypeFromActionKind(
        input.planned.action.kind
      ),
      reasoningSummary: input.planned.action.reason,
      recommendedActions: input.recommendedActions,
      actionButtons: [],
      llmSource: `chat-action/${input.llmSource}`,
      extra: {
        action_status: input.planned.status,
        blocked_by: input.planned.action.blockedBy,
      },
    }),
  });
}

function patchPendingActionState(input: {
  state: Record<string, unknown>;
  pendingAction: NonNullable<ReturnType<typeof readPendingAction>>;
  payloadPatch?: Record<string, unknown>;
}) {
  return syncPendingActionState(
    setPendingAction(
      input.state,
      patchPendingAction({
        pending: input.pendingAction,
        payloadPatch: input.payloadPatch,
      })
    )
  );
}

function resolvePlannedNextState(input: {
  planned: PlannedRequestedAction;
  fallbackState: Record<string, unknown>;
  blockedState?: Record<string, unknown>;
}) {
  if (
    input.planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.PENDING ||
    input.planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.EXECUTE
  ) {
    return input.planned.nextState;
  }

  if (input.planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.BLOCKED) {
    return input.blockedState ?? input.fallbackState;
  }

  return input.fallbackState;
}

async function persistAndBuildPlannedActionResponse(input: {
  workflowRoot: string;
  chatId: string;
  planned: PlannedRequestedAction;
  nextState: Record<string, unknown>;
  source: ChatRequestedActionSource;
  stageMeta: ReturnType<typeof resolveStageMeta>;
  recommendedActions: Awaited<ReturnType<typeof applyChatActionPolicy>>;
  llmSource: string;
  persistProgress: (input: {
    nextState: Record<string, unknown>;
    stage: ReturnType<typeof resolveStageMeta>["stage"];
  }) => Promise<Awaited<ReturnType<typeof loadChatSession>>>;
  buildDetailResponse: (
    messages: Awaited<ReturnType<typeof executePlannedAction>>["messages"]
  ) => Promise<unknown>;
}) {
  const session = await input.persistProgress({
    nextState: input.nextState,
    stage: input.stageMeta.stage,
  });

  if (input.planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.EXECUTE) {
    const execution = await executePlannedAction({
      workflowRoot: input.workflowRoot,
      chatId: input.chatId,
      session,
      state: input.planned.nextState,
      source: input.source,
      action: input.planned.action,
    });
    await syncSessionRelatedFromExecution({
      workflowRoot: input.workflowRoot,
      session,
      execution,
    });
    return {
      nextState: input.nextState,
      execution,
      response: await input.buildDetailResponse(execution.messages),
    };
  }

  const plannedMessage = await appendPlannedActionMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    planned: input.planned,
    stageMeta: input.stageMeta,
    recommendedActions: input.recommendedActions,
    llmSource: input.llmSource,
  });
  return {
    nextState: input.nextState,
    response: await input.buildDetailResponse([plannedMessage]),
  };
}

async function syncSessionRelatedFromExecution(input: {
  workflowRoot: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  execution: Awaited<ReturnType<typeof executePlannedAction>>;
}) {
  const nextRelated = {
    ...(input.session.related ?? {}),
  };

  const blueprintId =
    "blueprint" in input.execution ? input.execution.blueprint?.id : undefined;
  const recipeId =
    "recipe" in input.execution ? input.execution.recipe?.id : undefined;
  const projectId =
    ("project" in input.execution &&
    input.execution.project &&
    typeof input.execution.project === "object" &&
    "id" in input.execution.project &&
    typeof input.execution.project.id === "string"
      ? input.execution.project.id
      : undefined) ??
    ("feature_snapshot" in input.execution
      ? input.execution.feature_snapshot?.project_id
      : undefined);

  if (blueprintId) {
    nextRelated.blueprint_id = blueprintId;
  }
  if (recipeId) {
    nextRelated.recipe_id = recipeId;
  }
  if (projectId) {
    nextRelated.project_id = projectId;
  }

  const relatedChanged =
    nextRelated.blueprint_id !== input.session.related?.blueprint_id ||
    nextRelated.recipe_id !== input.session.related?.recipe_id ||
    nextRelated.project_id !== input.session.related?.project_id;

  if (!relatedChanged) {
    return input.session;
  }

  return await saveChatSession(input.workflowRoot, {
    ...input.session,
    related: nextRelated,
  });
}

export function buildPlannedActionReply(
  planned: PlannedRequestedAction,
  stageMeta: ReturnType<typeof resolveStageMeta>
) {
  if (planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.BLOCKED) {
    return buildBlockedActionReply(planned.action, stageMeta);
  }

  if (planned.status === CHAT_REQUESTED_ACTION_PLAN_STATUSES.PENDING) {
    return buildPendingActionReply(planned.action);
  }

  return "";
}

function buildBlockedActionReply(
  action: PlannedRequestedAction["action"],
  stageMeta: ReturnType<typeof resolveStageMeta>
) {
  const missing = new Set<string>();

  for (const requirement of readStringArray(
    stageMeta.readiness.missing_requirements
  )) {
    missing.add(requirement);
  }

  for (const blocked of action.blockedBy) {
    if (blocked === "missing_blueprint_artifact") missing.add("Blueprint");
    if (blocked === "missing_recipe_artifact") missing.add("Project Recipe");
    if (blocked === "missing_project") missing.add("项目");
    if (blocked === "missing_features") missing.add("已有 Features");
    if (blocked === "missing_feature_selector") missing.add("要修改的 Feature 标识");
  }

  if (action.kind === CHAT_ACTION_KINDS.CREATE_PROJECT) {
    if (action.blockedBy.includes("project_already_exists")) {
      const projectRoot = readTrimmedString(action.payload?.project_root);
      return projectRoot
        ? `这个项目已经真实存在于 \`${projectRoot}\`，不会重复创建或覆盖现有文件。\n\n更合适的下一步是打开现有项目，或继续推进首个 Feature。`
        : "这个项目已经真实存在，不会重复创建或覆盖现有文件。\n\n更合适的下一步是打开现有项目，或继续推进首个 Feature。";
    }

    if (missing.size > 0) {
      return `现在还不能创建项目。\n\n还缺少这些关键信息或产物：${Array.from(
        missing
      ).join("、")}。\n\n我会先帮你补齐这些缺口，确认后再继续创建。`;
    }

    return "现在还不能创建项目，我会先把缺失项补齐后再继续。";
  }

  if (missing.size > 0) {
    return `这个动作暂时还不能执行。\n\n还缺少：${Array.from(missing).join(
      "、"
    )}。`;
  }

  return "这个动作暂时还不能执行，我会先补齐必要条件。";
}

function buildPendingActionReply(
  action: PlannedRequestedAction["action"]
) {
  if (action.kind !== CHAT_ACTION_KINDS.CREATE_PROJECT) {
    return `我已经准备好执行“${action.title}”，确认后我就继续。`;
  }

  const projectName = readTrimmedString(action.payload?.project_name) || "待补充";
  const projectRoot = readTrimmedString(action.payload?.project_root);
  const lines = ["创建前我再和你确认一次：", `- 项目名：${projectName}`];

  if (projectRoot) {
    lines.push(`- 项目目录：${projectRoot}`);
  }

  lines.push("", "如果这些信息没有问题，直接回复“确认创建”即可。");

  return lines.join("\n");
}
