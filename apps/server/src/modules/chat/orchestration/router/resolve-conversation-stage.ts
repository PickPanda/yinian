/**
 * conversation stage 路由解析：
 * 负责把旧 stage、项目事实和迭代信号映射为新的细分对话阶段。
 */
import {
  CHAT_ACTION_KINDS,
  type ChatConversationStage,
  type ChatProjectFacts,
  type ChatProjectMode,
  type ChatSession,
} from "@workflow/protocol";

type SessionInput = Pick<ChatSession, "stage">;

export function resolveProjectConversationStage(input: {
  session?: SessionInput;
  state?: Record<string, unknown>;
  projectMode: ChatProjectMode;
  projectFacts: ChatProjectFacts;
  requestedConversationStage?: unknown;
  legacyStage?: unknown;
  nextAction?: unknown;
}): ChatConversationStage {
  const requestedConversationStage = readConversationStage(
    input.requestedConversationStage
  );
  if (requestedConversationStage) {
    return requestedConversationStage;
  }

  switch (input.projectMode) {
    case "adoption":
      return resolveAdoptionStage(input);
    case "iteration":
      return resolveIterationStage(input.state);
    case "incubation":
    default:
      return resolveIncubationStage(input);
  }
}

function resolveIncubationStage(input: {
  session?: SessionInput;
  state?: Record<string, unknown>;
  legacyStage?: unknown;
  nextAction?: unknown;
}) {
  if (input.nextAction === CHAT_ACTION_KINDS.RUN_ROUNDTABLE) {
    return "roundtable_discussion";
  }

  const legacyStage = readLegacyStage(input.legacyStage ?? input.session?.stage);

  switch (legacyStage) {
    case "blueprint":
      return "blueprint_design";
    case "tech_alignment":
      return "project_design";
    case "project_ready":
    case "project_created":
      return "project_ready";
    case "explore":
    default:
      return "direction_exploration";
  }
}

function resolveIterationStage(state?: Record<string, unknown>) {
  if (hasReleasePreparationSignal(state)) {
    return "release_preparation";
  }

  if (hasFeatureIterationSignal(state)) {
    return "feature_iteration";
  }

  if (hasFeatureStructuringSignal(state)) {
    return "feature_structuring";
  }

  return "project_scan";
}

function resolveAdoptionStage(input: {
  state?: Record<string, unknown>;
  projectFacts: ChatProjectFacts;
}) {
  if (!input.projectFacts.project_exists) {
    return "import_assessment";
  }

  if (hasFeatureIterationSignal(input.state)) {
    return "feature_iteration";
  }

  if (hasFeatureStructuringSignal(input.state)) {
    return "feature_structuring";
  }

  return "project_scan";
}

function hasFeatureStructuringSignal(state?: Record<string, unknown>) {
  if (!state) {
    return false;
  }

  return getFeatureArrayLength(state.feature_candidates) > 0;
}

function hasFeatureIterationSignal(state?: Record<string, unknown>) {
  if (!state) {
    return false;
  }

  return Boolean(
    readRecord(state.active_feature) ||
      readRecord(readRecord(state.project_feature_alignment)?.active_feature) ||
      hasFeatureSnapshotItems(state.feature_snapshot)
  );
}

function hasReleasePreparationSignal(state?: Record<string, unknown>) {
  if (!state) {
    return false;
  }

  const readiness = readTrimmedString(state.release_readiness);
  if (readiness === "near_ready" || readiness === "ready") {
    return true;
  }

  const projectDirection = readRecord(state.project_direction);
  const adoptionStatus = readTrimmedString(projectDirection?.adoption_status);
  const projectStatus = readTrimmedString(projectDirection?.project_status).toLowerCase();

  return adoptionStatus === "scanned" || projectStatus.includes("ready");
}

function hasFeatureSnapshotItems(value: unknown) {
  const snapshot = readRecord(value);
  return typeof snapshot?.total === "number" && snapshot.total > 0;
}

function getFeatureArrayLength(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item) => {
        const record = readRecord(item);
        return typeof record?.title === "string" && record.title.trim().length > 0;
      }).length
    : 0;
}

function readLegacyStage(value: unknown) {
  return value === "blueprint" ||
    value === "tech_alignment" ||
    value === "project_ready" ||
    value === "project_created"
    ? value
    : "explore";
}

function readConversationStage(
  value: unknown
): ChatConversationStage | undefined {
  return value === "direction_exploration" ||
    value === "roundtable_discussion" ||
    value === "blueprint_design" ||
    value === "project_design" ||
    value === "project_ready" ||
    value === "import_assessment" ||
    value === "project_scan" ||
    value === "feature_structuring" ||
    value === "feature_iteration" ||
    value === "release_preparation"
    ? value
    : undefined;
}

function readTrimmedString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
