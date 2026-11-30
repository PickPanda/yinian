import type { Feature, FeaturePriority, FeatureStatus } from "@workflow/protocol";
import { readStringArray, readTrimmedString } from "@/shared/value-readers";
import type { RuntimeFeatureRecord } from "./storage";

export function toFeatureListItem(feature: Feature) {
  return {
    id: feature.id,
    name: feature.name,
    status: feature.status,
    priority: feature.priority,
    flow_id: feature.flow_id,
    current_stage: feature.current_stage_id ?? feature.current_stage ?? "",
    goal: readTrimmedString(feature.brief?.goal),
  };
}

export function compareFeatureImportance(
  left: ReturnType<typeof toFeatureListItem>,
  right: ReturnType<typeof toFeatureListItem>
) {
  return scoreFeature(right) - scoreFeature(left) || left.name.localeCompare(right.name);
}

export function buildFeatureHighlights(items: Array<ReturnType<typeof toFeatureListItem>>) {
  return items.slice(0, 5).map((item) => ({
    id: item.id,
    name: item.name,
    reason: describeFeatureImportance(item),
    status: item.status,
    priority: item.priority,
  }));
}

export function buildDuplicateGroups(items: Array<ReturnType<typeof toFeatureListItem>>) {
  const groups = new Map<string, Array<ReturnType<typeof toFeatureListItem>>>();

  for (const item of items) {
    const key = normalizeFeatureName(item.name);
    const existing = groups.get(key) ?? [];
    existing.push(item);
    groups.set(key, existing);
  }

  return Array.from(groups.entries())
    .filter(([, group]) => group.length > 1)
    .map(([, group]) => ({
      normalized_name: normalizeFeatureName(group[0]?.name ?? ""),
      titles: group.map((item) => item.name),
      ids: group.map((item) => item.id),
    }));
}

export function groupDuplicateRecords(records: RuntimeFeatureRecord[]) {
  const groups = new Map<string, RuntimeFeatureRecord[]>();

  for (const record of records) {
    const key = normalizeFeatureName(record.feature.name);
    const existing = groups.get(key) ?? [];
    existing.push(record);
    groups.set(key, existing);
  }

  return Array.from(groups.entries()).map(([normalizedName, groupRecords]) => ({
    normalizedName,
    records: groupRecords,
  }));
}

export function compareRecordForDeduping(left: RuntimeFeatureRecord, right: RuntimeFeatureRecord) {
  return scoreFeature(toFeatureListItem(right.feature)) - scoreFeature(toFeatureListItem(left.feature));
}

export function resolveFeatureRecord(
  records: RuntimeFeatureRecord[],
  payload: Record<string, unknown>
) {
  const featureId = readTrimmedString(payload.feature_id);
  if (featureId) {
    return records.find((record) => record.feature.id === featureId);
  }

  const featureName =
    readTrimmedString(payload.feature_name) || readTrimmedString(payload.feature_title);
  if (!featureName) {
    return undefined;
  }

  const normalized = normalizeFeatureName(featureName);
  const matched = records.filter(
    (record) => normalizeFeatureName(record.feature.name) === normalized
  );

  if (matched.length !== 1) {
    return undefined;
  }

  return matched[0];
}

export function buildFeaturePatch(payload: Record<string, unknown>, feature: Feature) {
  const priority = normalizeFeaturePriority(payload.priority);
  const status = normalizeFeatureStatus(payload.status);
  const flowId = normalizeFlowId(payload.flow_id);
  const stageId = readTrimmedString(payload.current_stage_id);
  const name = readTrimmedString(payload.name);
  const goal = readTrimmedString(payload.goal);
  const scope = readOptionalStringArray(payload.scope);
  const outOfScope = readOptionalStringArray(payload.out_of_scope);
  const acceptanceCriteria = readOptionalStringArray(payload.acceptance_criteria);

  return {
    name: name || undefined,
    priority,
    status,
    flow_id: flowId,
    current_stage_id: stageId || undefined,
    goal: goal || undefined,
    scope,
    out_of_scope: outOfScope,
    acceptance_criteria: acceptanceCriteria,
    existing_brief: feature.brief,
  };
}

export function hasFeaturePatch(patch: ReturnType<typeof buildFeaturePatch>) {
  return Boolean(
    patch.name ||
      patch.priority ||
      patch.status ||
      patch.flow_id ||
      patch.current_stage_id ||
      patch.goal ||
      patch.scope ||
      patch.out_of_scope ||
      patch.acceptance_criteria
  );
}

export function mergeFeatureBrief(
  feature: Feature,
  patch: ReturnType<typeof buildFeaturePatch>
) {
  const currentBrief = feature.brief;
  const nextGoal = patch.goal ?? currentBrief?.goal;
  const nextScope = patch.scope ?? currentBrief?.scope ?? [];
  const nextOutOfScope = patch.out_of_scope ?? currentBrief?.out_of_scope ?? [];
  const nextAcceptance =
    patch.acceptance_criteria ?? currentBrief?.acceptance_criteria ?? [];

  if (!nextGoal && !currentBrief) {
    return undefined;
  }

  return {
    goal: nextGoal || "",
    scope: nextScope,
    out_of_scope: nextOutOfScope,
    acceptance_criteria: nextAcceptance,
    priority:
      patch.priority ? toBriefPriority(patch.priority) : currentBrief?.priority ?? "p1",
  };
}

export function resolveChangedFields(currentFeature: Feature, nextFeature: Feature) {
  const changedFields: string[] = [];

  if (currentFeature.name !== nextFeature.name) changedFields.push("name");
  if (currentFeature.priority !== nextFeature.priority) changedFields.push("priority");
  if (currentFeature.status !== nextFeature.status) changedFields.push("status");
  if (currentFeature.flow_id !== nextFeature.flow_id) changedFields.push("flow_id");
  if ((currentFeature.current_stage_id ?? "") !== (nextFeature.current_stage_id ?? "")) {
    changedFields.push("current_stage_id");
  }
  if (JSON.stringify(currentFeature.brief) !== JSON.stringify(nextFeature.brief)) {
    changedFields.push("brief");
  }

  return changedFields;
}

function describeFeatureImportance(item: ReturnType<typeof toFeatureListItem>) {
  if (item.status === "active") {
    return "这是当前 active Feature，应优先关注。";
  }

  if (item.priority === "P0") {
    return "这是最高优先级 Feature。";
  }

  if (item.status === "blocked") {
    return "这是当前阻塞中的 Feature，需要尽快处理。";
  }

  return "这是当前阶段值得优先留意的 Feature。";
}

function scoreFeature(item: ReturnType<typeof toFeatureListItem>) {
  let score = 0;

  if (item.status === "active") score += 500;
  if (item.status === "blocked") score += 320;
  if (item.status === "running") score += 260;
  if (item.priority === "P0") score += 220;
  if (item.priority === "P1") score += 160;
  if (item.status === "draft" || item.status === "pending") score += 80;
  if (item.status === "done") score -= 60;

  return score;
}

function normalizeFeatureName(value: string) {
  return readTrimmedString(value).toLowerCase().replace(/\s+/g, " ");
}

function normalizeFeaturePriority(value: unknown): FeaturePriority | undefined {
  if (value === "P0" || value === "P1" || value === "P2" || value === "P3") {
    return value;
  }

  return undefined;
}

function normalizeFeatureStatus(value: unknown): FeatureStatus | undefined {
  if (
    value === "draft" ||
    value === "active" ||
    value === "running" ||
    value === "blocked" ||
    value === "done" ||
    value === "failed" ||
    value === "pending" ||
    value === "skipped"
  ) {
    return value;
  }

  return undefined;
}

function normalizeFlowId(value: unknown) {
  if (
    value === "development" ||
    value === "design" ||
    value === "research" ||
    value === "content"
  ) {
    return value;
  }

  return undefined;
}

function readOptionalStringArray(value: unknown) {
  const array = readStringArray(value);
  return array.length > 0 ? array : undefined;
}

function toBriefPriority(priority: FeaturePriority) {
  if (priority === "P0") return "p0";
  if (priority === "P1") return "p1";
  return "p2";
}

export function mergeFeatureSource(
  source: Feature["source"] | undefined,
  updater: "human" | "yinian"
) {
  if (!source) {
    return {
      kind: updater,
      created_by: updater,
      last_updated_by: updater,
    };
  }

  return {
    kind: source.created_by === updater ? updater : "mixed",
    created_by: source.created_by,
    last_updated_by: updater,
  } as const;
}
