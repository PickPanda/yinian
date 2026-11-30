/**
 * chat 动作策略层：
 * 负责结合阶段与事实对推荐动作做校验、阻塞判断与信息补全。
 */
import {
  CHAT_ACTION_KINDS,
  CHAT_RECOMMENDED_ACTION_SOURCES,
} from "@workflow/protocol";
import type {
  ChatActionKind,
  ChatStageMeta,
  ChatSession,
} from "@workflow/protocol";
import {
  readRecordString,
  readStringArray,
  readTrimmedString,
} from "../../../shared/value-readers";
import {
  FEATURE_CANDIDATE_SOURCES,
  type FeatureCandidateSource,
  type FeatureCandidateRecord,
} from "../../project-runtime/feature";
import { resolveChatActionFacts } from "./action-facts";
import { rankRecommendedActions } from "./action-ranking";
import type {
  ChatReasonerOutput,
  ChatRecommendedAction,
} from "./action-types";
import { readProjectPresenceFromState } from "../session/project-presence";

export async function applyChatActionPolicy(input: {
  workflowRoot: string;
  stageMeta: ChatStageMeta;
  session: Pick<ChatSession, "related">;
  currentState: Record<string, unknown>;
  reasoner: ChatReasonerOutput;
}) {
  const facts = await resolveChatActionFacts({
    workflowRoot: input.workflowRoot,
    session: input.session,
    currentState: input.currentState,
  });

  const actions = input.reasoner.recommended_actions
    .slice(0, 3)
    .map((action, index) =>
      guardAction({
        action,
        index,
        stageMeta: input.stageMeta,
        session: input.session,
        currentState: input.currentState,
        facts,
        requestedActionSource: "reasoner",
        allowCreateFeaturePayloadOverride: false,
      })
    );

  return rankRecommendedActions({
    actions,
    stageMeta: input.stageMeta,
    interactionMode: input.reasoner.interaction_mode,
    hasBlueprint: facts.hasBlueprint,
    hasRecipe: facts.hasRecipe,
    hasProject: facts.hasProject,
  });
}

export async function guardExplicitChatAction(input: {
  workflowRoot: string;
  kind: ChatActionKind;
  payload?: Record<string, unknown>;
  source: "reasoner" | "pending_action";
  confirmed: boolean;
  stageMeta: ChatStageMeta;
  session: Pick<ChatSession, "related">;
  currentState: Record<string, unknown>;
}) {
  const facts = await resolveChatActionFacts({
    workflowRoot: input.workflowRoot,
    session: input.session,
    currentState: input.currentState,
  });

  return guardAction({
    action: {
      kind: input.kind,
      title: getDefaultActionTitle(input.kind),
      priority: "p0",
      reason: getDefaultActionReason(input.kind, input.stageMeta.label),
      payload: input.payload,
    },
    index: 0,
    stageMeta: input.stageMeta,
    session: input.session,
    currentState: input.currentState,
    facts,
    requestedActionSource: input.source,
    allowCreateFeaturePayloadOverride:
      input.source === "pending_action" && input.confirmed,
  });
}

function guardAction(input: {
  action: ChatReasonerOutput["recommended_actions"][number];
  index: number;
  stageMeta: ChatStageMeta;
  session: Pick<ChatSession, "related">;
  currentState: Record<string, unknown>;
  facts: Awaited<ReturnType<typeof resolveChatActionFacts>>;
  requestedActionSource: "reasoner" | "pending_action";
  allowCreateFeaturePayloadOverride: boolean;
}): ChatRecommendedAction {
  const blockedBy = getBlockedBy({
    kind: input.action.kind,
    readiness: input.stageMeta.readiness,
    hasBlueprint: input.facts.hasBlueprint,
    hasRecipe: input.facts.hasRecipe,
    hasProject: input.facts.hasProject,
    featureCount: input.facts.featureCount,
    hasFeatureCandidates: input.facts.featureCandidates.length > 0,
    actionPayload:
      input.action.payload && typeof input.action.payload === "object"
        ? input.action.payload
        : {},
  });

  return {
    id: `${input.action.kind}-${input.index + 1}`,
    kind: input.action.kind,
    title: input.action.title,
    description: input.action.description,
    priority: input.action.priority,
    reason: input.action.reason,
    confirmRequired: requiresConfirmation(input.action.kind),
    enabled: blockedBy.length === 0,
    blockedBy,
    payload: buildActionPayload({
      action: input.action,
      stageMeta: input.stageMeta,
      session: input.session,
      currentState: input.currentState,
      featureCandidates: input.facts.featureCandidates,
      requestedActionSource: input.requestedActionSource,
      allowCreateFeaturePayloadOverride: input.allowCreateFeaturePayloadOverride,
    }),
    source: CHAT_RECOMMENDED_ACTION_SOURCES.REASONER,
  };
}

function buildActionPayload(input: {
  action: ChatReasonerOutput["recommended_actions"][number];
  stageMeta: ChatStageMeta;
  session: Pick<ChatSession, "related">;
  currentState: Record<string, unknown>;
  featureCandidates: Awaited<ReturnType<typeof resolveChatActionFacts>>["featureCandidates"];
  requestedActionSource: "reasoner" | "pending_action";
  allowCreateFeaturePayloadOverride: boolean;
}) {
  const existingPayload =
    input.action.payload && typeof input.action.payload === "object"
      ? input.action.payload
      : {};
  const projectName = readProjectName(input.currentState);
  const pendingSignals = input.stageMeta.pending_signals.slice(0, 3);
  const stage =
    readPayloadTrimmedString(existingPayload, "stage") ?? input.stageMeta.stage;
  const stageLabel =
    readPayloadTrimmedString(existingPayload, "stage_label") ??
    input.stageMeta.label;
  const focusTopic =
    readPayloadTrimmedString(existingPayload, "focus_topic") ??
    inferFocusTopic(input.action.kind, pendingSignals, input.stageMeta.label);
  const expectedOutcome =
    readPayloadTrimmedString(existingPayload, "expected_outcome") ??
    inferExpectedOutcome(input.action.kind, input.stageMeta.label);
  const payloadPendingSignals =
    readPayloadStringArray(existingPayload, "pending_signals") ?? pendingSignals;
  const skillIds =
    readPayloadStringArray(existingPayload, "skill_ids") ??
    readStringArray(input.currentState.active_persona_skill_ids);
  const blueprintId =
    readPayloadTrimmedString(existingPayload, "blueprint_id") ??
    input.session.related?.blueprint_id;
  const recipeId =
    readPayloadTrimmedString(existingPayload, "recipe_id") ??
    input.session.related?.recipe_id;
  const projectId =
    readPayloadTrimmedString(existingPayload, "project_id") ??
    readProjectField(input.currentState, "project_id") ??
    input.session.related?.project_id;
  const projectRoot =
    readPayloadTrimmedString(existingPayload, "project_root") ??
    readProjectField(input.currentState, "project_root");
  const projectWorkflowRoot =
    readPayloadTrimmedString(existingPayload, "project_workflow_root") ??
    readProjectField(input.currentState, "project_workflow_root");
  const featureCandidateResolution = resolvePayloadFeatureCandidates({
    kind: input.action.kind,
    existingPayload,
    authoritativeCandidates: input.featureCandidates,
    allowPayloadOverride: input.allowCreateFeaturePayloadOverride,
  });

  return {
    ...existingPayload,
    stage,
    stage_label: stageLabel,
    focus_topic: focusTopic,
    expected_outcome: expectedOutcome,
    pending_signals: payloadPendingSignals,
    readiness: input.stageMeta.readiness,
    project_name:
      readPayloadTrimmedString(existingPayload, "project_name") ?? projectName,
    skill_ids: skillIds,
    blueprint_id: blueprintId,
    recipe_id: recipeId,
    project_id: projectId,
    project_root: projectRoot,
    project_workflow_root: projectWorkflowRoot,
    feature_candidates: featureCandidateResolution.candidates,
    feature_candidates_source: featureCandidateResolution.source,
    feature_candidates_requested_via: input.requestedActionSource,
  };
}

type ActionBlockedByInput = {
  kind: ChatActionKind;
  readiness: ChatStageMeta["readiness"];
  hasBlueprint: boolean;
  hasRecipe: boolean;
  hasProject: boolean;
  featureCount: number;
  hasFeatureCandidates: boolean;
  actionPayload: Record<string, unknown>;
};

type ActionBlockedByRule = (input: ActionBlockedByInput) => string[];

const ACTIONS_REQUIRING_BLUEPRINT_ARTIFACT = [
  CHAT_ACTION_KINDS.GENERATE_RECIPE,
  CHAT_ACTION_KINDS.REVISE_BLUEPRINT,
  CHAT_ACTION_KINDS.OPEN_BLUEPRINT,
] as const satisfies readonly ChatActionKind[];

const ACTIONS_REQUIRING_RECIPE_ARTIFACT = [
  CHAT_ACTION_KINDS.REVISE_RECIPE,
  CHAT_ACTION_KINDS.OPEN_RECIPE,
] as const satisfies readonly ChatActionKind[];

const ACTIONS_REQUIRING_CONFIRMATION = new Set<ChatActionKind>([
  CHAT_ACTION_KINDS.CREATE_PROJECT,
]);

const BLUEPRINT_ARTIFACT_RULES = Object.fromEntries(
  ACTIONS_REQUIRING_BLUEPRINT_ARTIFACT.map((kind) => [kind, requireBlueprintArtifact])
) as Partial<Record<ChatActionKind, ActionBlockedByRule>>;

const RECIPE_ARTIFACT_RULES = Object.fromEntries(
  ACTIONS_REQUIRING_RECIPE_ARTIFACT.map((kind) => [kind, requireRecipeArtifact])
) as Partial<Record<ChatActionKind, ActionBlockedByRule>>;

const BLOCKED_BY_RULES: Partial<Record<ChatActionKind, ActionBlockedByRule>> = {
  ...BLUEPRINT_ARTIFACT_RULES,
  ...RECIPE_ARTIFACT_RULES,
  [CHAT_ACTION_KINDS.CREATE_PROJECT]: requireCreateProjectReadiness,
  [CHAT_ACTION_KINDS.OPEN_PROJECT]: requireProject,
  [CHAT_ACTION_KINDS.CREATE_FEATURE]: requireFeatureCommitReadiness,
  [CHAT_ACTION_KINDS.READ_FEATURE_LIST]: requireFeatureProjectReadiness,
  [CHAT_ACTION_KINDS.DEDUPE_FEATURE]: requireFeatureListReadiness,
  [CHAT_ACTION_KINDS.UPDATE_FEATURE]: requireFeatureUpdateReadiness,
};

const DEFAULT_ACTION_TITLES: Partial<Record<ChatActionKind, string>> = {
  [CHAT_ACTION_KINDS.GENERATE_BLUEPRINT]: "生成 Blueprint 草案",
  [CHAT_ACTION_KINDS.GENERATE_RECIPE]: "生成 Project Recipe",
  [CHAT_ACTION_KINDS.RUN_ROUNDTABLE]: "发起圆桌讨论",
  [CHAT_ACTION_KINDS.CREATE_PROJECT]: "创建项目",
  [CHAT_ACTION_KINDS.CREATE_FEATURE]: "提交候选 Features",
  [CHAT_ACTION_KINDS.READ_FEATURE_LIST]: "读取当前 Features",
  [CHAT_ACTION_KINDS.DEDUPE_FEATURE]: "删除重复 Features",
  [CHAT_ACTION_KINDS.UPDATE_FEATURE]: "修改 Feature",
};

const DEFAULT_ACTION_REASONS: Partial<Record<ChatActionKind, string>> = {
  [CHAT_ACTION_KINDS.GENERATE_BLUEPRINT]:
    "你已经明确要求把当前讨论固化成 Blueprint。",
  [CHAT_ACTION_KINDS.GENERATE_RECIPE]:
    "你已经明确要求把当前工程决策固化成 Project Recipe。",
  [CHAT_ACTION_KINDS.RUN_ROUNDTABLE]:
    "你已经明确要求发起一轮多 persona 圆桌讨论。",
  [CHAT_ACTION_KINDS.CREATE_PROJECT]: "你已经明确要求开始创建项目。",
  [CHAT_ACTION_KINDS.CREATE_FEATURE]:
    "你已经明确要求把当前候选 Features 提交为真实 Feature 资源。",
  [CHAT_ACTION_KINDS.READ_FEATURE_LIST]:
    "你已经明确要求读取当前项目里的 Feature 列表和重点。",
  [CHAT_ACTION_KINDS.DEDUPE_FEATURE]:
    "你已经明确要求清理当前项目里的重复 Feature。",
  [CHAT_ACTION_KINDS.UPDATE_FEATURE]:
    "你已经明确要求修改当前项目里的某个 Feature。",
};

const DEFAULT_ACTION_FOCUS_TOPICS: Partial<Record<ChatActionKind, string>> = {
  [CHAT_ACTION_KINDS.GENERATE_BLUEPRINT]: "固化当前产品方向",
  [CHAT_ACTION_KINDS.GENERATE_RECIPE]: "固化技术选型与项目方案",
  [CHAT_ACTION_KINDS.CREATE_PROJECT]: "按当前 Blueprint 与 Recipe 开始落地项目",
  [CHAT_ACTION_KINDS.CREATE_FEATURE]: "把当前 Feature 候选正式落到真实项目里",
  [CHAT_ACTION_KINDS.READ_FEATURE_LIST]: "读取当前项目的 Feature 列表并列出重点",
  [CHAT_ACTION_KINDS.DEDUPE_FEATURE]: "清理当前项目里重复的 Features",
  [CHAT_ACTION_KINDS.UPDATE_FEATURE]: "修改指定 Feature 的属性或范围",
};

const DEFAULT_ACTION_EXPECTED_OUTCOMES: Partial<Record<ChatActionKind, string>> = {
  [CHAT_ACTION_KINDS.GENERATE_BLUEPRINT]: "得到可审阅的 Blueprint 草案",
  [CHAT_ACTION_KINDS.GENERATE_RECIPE]: "得到可执行的 Project Recipe 草案",
  [CHAT_ACTION_KINDS.CREATE_PROJECT]: "生成真实项目骨架并进入项目详情",
  [CHAT_ACTION_KINDS.CREATE_FEATURE]: "把候选 Features 写入真实项目资源",
  [CHAT_ACTION_KINDS.READ_FEATURE_LIST]: "得到当前项目的 Feature 列表、重点项和重复项",
  [CHAT_ACTION_KINDS.DEDUPE_FEATURE]: "删除重复 Feature 并保留主记录",
  [CHAT_ACTION_KINDS.UPDATE_FEATURE]: "把指定 Feature 修改到目标状态",
  [CHAT_ACTION_KINDS.RUN_ROUNDTABLE]:
    "得到多 persona 对当前方向的共识、分歧和建议",
};

function getBlockedBy(input: ActionBlockedByInput) {
  const rule = BLOCKED_BY_RULES[input.kind];
  return rule ? rule(input) : [];
}

function requiresConfirmation(kind: ChatActionKind) {
  return ACTIONS_REQUIRING_CONFIRMATION.has(kind);
}

function requireBlueprintArtifact(input: ActionBlockedByInput) {
  return input.hasBlueprint ? [] : ["missing_blueprint_artifact"];
}

function requireRecipeArtifact(input: ActionBlockedByInput) {
  return input.hasRecipe ? [] : ["missing_recipe_artifact"];
}

function requireProject(input: ActionBlockedByInput) {
  return input.hasProject ? [] : ["missing_project"];
}

function requireCreateProjectReadiness(input: ActionBlockedByInput) {
  const blockedBy = [];

  if (input.hasProject) {
    blockedBy.push("project_already_exists");
  }

  if (!input.readiness.project_ready) {
    blockedBy.push("project_not_ready");
  }

  blockedBy.push(...requireBlueprintArtifact(input));
  blockedBy.push(...requireRecipeArtifact(input));

  return blockedBy;
}

function requireFeatureCommitReadiness(input: ActionBlockedByInput) {
  const blockedBy = [...requireProject(input)];

  if (!input.hasFeatureCandidates) {
    blockedBy.push("missing_feature_candidates");
  }

  return blockedBy;
}

function requireFeatureProjectReadiness(input: ActionBlockedByInput) {
  return requireProject(input);
}

function requireFeatureListReadiness(input: ActionBlockedByInput) {
  const blockedBy = [...requireProject(input)];

  if (input.featureCount <= 0) {
    blockedBy.push("missing_features");
  }

  return blockedBy;
}

function requireFeatureUpdateReadiness(input: ActionBlockedByInput) {
  const blockedBy = requireFeatureListReadiness(input);
  const featureId = readPayloadTrimmedString(input.actionPayload, "feature_id");
  const featureName =
    readPayloadTrimmedString(input.actionPayload, "feature_name") ||
    readPayloadTrimmedString(input.actionPayload, "feature_title");

  if (!featureId && !featureName) {
    blockedBy.push("missing_feature_selector");
  }

  return blockedBy;
}

function getDefaultActionTitle(kind: ChatActionKind) {
  return DEFAULT_ACTION_TITLES[kind] ?? "继续推进";
}

function getDefaultActionReason(kind: ChatActionKind, stageLabel: string) {
  return DEFAULT_ACTION_REASONS[kind] ?? `继续推进${stageLabel}。`;
}

function inferFocusTopic(
  kind: ChatActionKind,
  pendingSignals: string[],
  stageLabel: string
) {
  if (kind === CHAT_ACTION_KINDS.RUN_ROUNDTABLE) {
    return pendingSignals[0] ?? `围绕${stageLabel}做一轮讨论`;
  }

  return DEFAULT_ACTION_FOCUS_TOPICS[kind] ?? pendingSignals[0] ?? stageLabel;
}

function inferExpectedOutcome(kind: ChatActionKind, stageLabel: string) {
  return DEFAULT_ACTION_EXPECTED_OUTCOMES[kind] ?? `推进${stageLabel}`;
}

function readProjectName(state: Record<string, unknown>) {
  const projectName = readTrimmedString(state.project_name);
  if (projectName) return projectName;

  if (
    state.smart_defaults &&
    typeof state.smart_defaults === "object" &&
    !Array.isArray(state.smart_defaults)
  ) {
    return readRecordString(
      state.smart_defaults as Record<string, unknown>,
      "project_name"
    );
  }

  return "";
}

function readProjectField(
  state: Record<string, unknown>,
  key: "project_id" | "project_root" | "project_workflow_root"
) {
  const projectPresence = readProjectPresenceFromState(state);
  return readTrimmedString(projectPresence[key]);
}

function readPayloadTrimmedString(
  payload: Record<string, unknown>,
  key: string
) {
  return readTrimmedString(payload[key]);
}

function readPayloadStringArray(
  payload: Record<string, unknown>,
  key: string
) {
  const value = readStringArray(payload[key]);
  return value.length > 0 ? value : undefined;
}

function resolvePayloadFeatureCandidates(input: {
  kind: ChatActionKind;
  existingPayload: Record<string, unknown>;
  authoritativeCandidates: FeatureCandidateRecord[];
  allowPayloadOverride: boolean;
}) {
  if (input.kind !== CHAT_ACTION_KINDS.CREATE_FEATURE) {
    return {
      candidates: input.existingPayload.feature_candidates,
      source: undefined,
    } as const;
  }

  const payloadCandidates = Array.isArray(input.existingPayload.feature_candidates)
    ? input.existingPayload.feature_candidates
    : [];

  if (input.allowPayloadOverride && payloadCandidates.length > 0) {
    return {
      candidates: payloadCandidates,
      source: FEATURE_CANDIDATE_SOURCES.EXPLICIT_CONFIRMATION satisfies FeatureCandidateSource,
    } as const;
  }

  return {
    candidates: input.authoritativeCandidates,
    source: FEATURE_CANDIDATE_SOURCES.FEATURE_AGENT satisfies FeatureCandidateSource,
  } as const;
}
