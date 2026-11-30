import { readTrimmedString } from "@/shared/value-readers";
import { resolveProjectRuntimeTarget } from "../core";
import { commitFeatureCandidates } from "./commit";
import { resolveFeatureRecord } from "./operation-helpers";
import {
  buildFeatureSnapshot,
  loadRuntimeFeatureRecords,
  removeRuntimeFeature,
} from "./storage";

export async function createProjectFeatures(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const snapshot = await commitFeatureCandidates({
    currentState: input.currentState,
    payload: input.payload,
  });

  return {
    project_id: snapshot.project_id,
    project_workflow_root: snapshot.project_workflow_root,
    created_feature_titles: snapshot.items.slice(-snapshot.created_count).map((item) => item.name),
    feature_snapshot: snapshot,
  };
}

export async function deleteProjectFeature(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const target = await requireProjectRuntimeTarget(input);
  const records = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  const record = resolveFeatureRecord(records, input.payload ?? {});
  if (!record) {
    throw new Error("没有找到要删除的 Feature，请提供准确的 feature_id 或 feature_name。");
  }

  await removeRuntimeFeature({
    projectWorkflowRoot: target.projectWorkflowRoot,
    featureId: record.feature.id,
  });

  const nextRecords = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  return {
    project_id: target.projectId,
    project_workflow_root: target.projectWorkflowRoot,
    deleted_feature_id: record.feature.id,
    deleted_feature_name: record.feature.name,
    feature_snapshot: buildFeatureSnapshot({
      projectId: target.projectId,
      projectWorkflowRoot: target.projectWorkflowRoot,
      features: nextRecords.map((item) => item.feature),
      createdCount: 0,
      existingCount: 0,
    }),
  };
}

export async function splitProjectFeature(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const payload = input.payload ?? {};
  const target = await requireProjectRuntimeTarget(input);
  const records = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  const record = resolveFeatureRecord(records, payload);
  if (!record) {
    throw new Error("没有找到要拆分的 Feature，请提供准确的 feature_id 或 feature_name。");
  }

  const newFeatures = readFeatureInputs(payload.new_features);
  if (newFeatures.length === 0) {
    throw new Error("当前没有可用于拆分的新 Feature 定义。");
  }

  const created = await createProjectFeatures({
    currentState: input.currentState,
    payload: {
      ...payload,
      feature_candidates: newFeatures,
      project_id: target.projectId,
      project_root: target.projectRoot,
      project_workflow_root: target.projectWorkflowRoot,
    },
  });

  const removeOriginal = payload.remove_original !== false;
  if (removeOriginal) {
    await removeRuntimeFeature({
      projectWorkflowRoot: target.projectWorkflowRoot,
      featureId: record.feature.id,
    });
  }

  const nextRecords = await loadRuntimeFeatureRecords(target.projectWorkflowRoot);
  return {
    project_id: target.projectId,
    project_workflow_root: target.projectWorkflowRoot,
    source_feature_id: record.feature.id,
    source_feature_name: record.feature.name,
    created_feature_titles: created.created_feature_titles,
    removed_original: removeOriginal,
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

function readFeatureInputs(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => {
      const title = readTrimmedString(item.title);
      if (!title) {
        return null;
      }

      return {
        title,
        description: readTrimmedString(item.description),
        flow_id:
          item.flow_id === "design" ||
          item.flow_id === "research" ||
          item.flow_id === "content"
            ? item.flow_id
            : "development",
      };
    })
    .filter(Boolean);
}
