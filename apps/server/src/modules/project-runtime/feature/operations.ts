import {
  FeatureSchema,
} from "@workflow/protocol";
import { resolveProjectRuntimeTarget } from "../core";
import {
  buildFeatureHighlights,
  buildDuplicateGroups,
  buildFeaturePatch,
  compareFeatureImportance,
  compareRecordForDeduping,
  hasFeaturePatch,
  mergeFeatureBrief,
  mergeFeatureSource,
  resolveChangedFields,
  resolveFeatureRecord,
  toFeatureListItem,
  groupDuplicateRecords,
} from "./operation-helpers";
import {
  buildFeatureSnapshot,
  loadRuntimeFeatureRecords,
  removeRuntimeFeature,
  saveRuntimeFeature,
} from "./storage";

export async function readProjectFeatureList(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const target = await requireProjectRuntimeTarget(input);
  const records = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  const items = records
    .map((record) => toFeatureListItem(record.feature))
    .sort(compareFeatureImportance);
  const limit = readPositiveInt(input.payload?.limit) ?? items.length;

  return {
    project_id: target.projectId,
    project_workflow_root: target.projectWorkflowRoot,
    total: items.length,
    items: items.slice(0, limit),
    highlights: buildFeatureHighlights(items),
    duplicate_groups: buildDuplicateGroups(items),
    feature_snapshot: buildFeatureSnapshot({
      projectId: target.projectId,
      projectWorkflowRoot: target.projectWorkflowRoot,
      features: records.map((record) => record.feature),
      createdCount: 0,
      existingCount: 0,
    }),
  };
}

export async function dedupeProjectFeatures(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const target = await requireProjectRuntimeTarget(input);
  const records = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  const duplicateGroups = groupDuplicateRecords(records).filter(
    (group) => group.records.length > 1
  );
  const removedFeatureIds: string[] = [];
  const keptFeatureIds: string[] = [];

  for (const group of duplicateGroups) {
    const ranked = [...group.records].sort(compareRecordForDeduping);
    const keeper = ranked[0];
    if (!keeper) {
      continue;
    }
    keptFeatureIds.push(keeper.feature.id);

    for (const duplicate of ranked.slice(1)) {
      await removeRuntimeFeature({
        projectWorkflowRoot: target.projectWorkflowRoot,
        featureId: duplicate.feature.id,
      });
      removedFeatureIds.push(duplicate.feature.id);
    }
  }

  const nextRecords = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  return {
    project_id: target.projectId,
    project_workflow_root: target.projectWorkflowRoot,
    duplicate_group_count: duplicateGroups.length,
    removed_feature_ids: removedFeatureIds,
    kept_feature_ids: keptFeatureIds,
    feature_snapshot: buildFeatureSnapshot({
      projectId: target.projectId,
      projectWorkflowRoot: target.projectWorkflowRoot,
      features: nextRecords.map((record) => record.feature),
      createdCount: 0,
      existingCount: 0,
    }),
  };
}

export async function updateProjectFeature(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const target = await requireProjectRuntimeTarget(input);
  const payload = input.payload ?? {};
  const records = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  const record = resolveFeatureRecord(records, payload);
  if (!record) {
    throw new Error("没有找到要修改的 Feature，请提供准确的 feature_id 或 feature_name。");
  }

  const currentFeature = record.feature;
  const patch = buildFeaturePatch(payload, currentFeature);
  if (!hasFeaturePatch(patch)) {
    throw new Error("当前没有可应用的 Feature 修改内容。");
  }

  const nextFeature = FeatureSchema.parse({
    ...currentFeature,
    name: patch.name ?? currentFeature.name,
    priority: patch.priority ?? currentFeature.priority,
    status: patch.status ?? currentFeature.status,
    flow_id: patch.flow_id ?? currentFeature.flow_id,
    current_stage_id: patch.current_stage_id ?? currentFeature.current_stage_id,
    current_stage: patch.current_stage_id ?? currentFeature.current_stage,
    brief: mergeFeatureBrief(currentFeature, patch),
    source: mergeFeatureSource(currentFeature.source, "yinian"),
  });

  await saveRuntimeFeature({
    projectWorkflowRoot: target.projectWorkflowRoot,
    feature: nextFeature,
  });

  const nextRecords = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  return {
    project_id: target.projectId,
    project_workflow_root: target.projectWorkflowRoot,
    feature_id: nextFeature.id,
    feature_name: nextFeature.name,
    changed_fields: resolveChangedFields(currentFeature, nextFeature),
    feature: toFeatureListItem(nextFeature),
    feature_snapshot: buildFeatureSnapshot({
      projectId: target.projectId,
      projectWorkflowRoot: target.projectWorkflowRoot,
      features: nextRecords.map((item) => item.feature),
      createdCount: 0,
      existingCount: 0,
    }),
  };
}

async function requireProjectRuntimeTarget(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const target = await resolveProjectRuntimeTarget({
    state: input.currentState,
    payload: input.payload,
  });

  if (!target.projectWorkflowRoot) {
    throw new Error("当前会话还没有真实项目工作区，无法操作 Feature。");
  }

  return target;
}

function readPositiveInt(value: unknown) {
  return typeof value === "number" && value > 0 ? Math.floor(value) : undefined;
}
