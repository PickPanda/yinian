/**
 * iteration facts 解析层：
 * 负责从 state 里的 feature/iteration 信号汇总当前迭代事实。
 */
import type { ChatIterationFacts } from "@workflow/protocol";
import {
  readOptionalTrimmedString,
  readRecord,
  readStringArray,
  readTrimmedString,
} from "@/shared/value-readers";

export function readIterationFactsFromState(
  state: Record<string, unknown>
): ChatIterationFacts | undefined {
  const record = readRecord(state.iteration_facts);
  if (!record) {
    return undefined;
  }

  return {
    active_feature_id: readOptionalTrimmedString(record.active_feature_id),
    active_feature_title: readOptionalTrimmedString(record.active_feature_title),
    active_feature_stage: readOptionalTrimmedString(record.active_feature_stage),
    top_blockers: readStringArray(record.top_blockers),
    next_iteration_focus: readOptionalTrimmedString(record.next_iteration_focus),
    release_readiness: readOptionalTrimmedString(record.release_readiness),
  };
}

export function resolveIterationFacts(input: {
  state: Record<string, unknown>;
}): ChatIterationFacts {
  const existingFacts = readIterationFactsFromState(input.state);
  const activeFeatureRecord =
    readRecord(input.state.active_feature) ??
    readRecord(readRecord(input.state.project_feature_alignment)?.active_feature);
  const featureSnapshot = readRecord(input.state.feature_snapshot);
  const activeSnapshotItem = resolveActiveSnapshotItem({
    activeFeatureId:
      readOptionalTrimmedString(activeFeatureRecord?.id) ??
      existingFacts?.active_feature_id,
    featureSnapshot,
  });
  const featurePriorityResult = readRecord(input.state.feature_prioritization);
  const projectDirection = readRecord(input.state.project_direction);
  const featureDirection = readRecord(input.state.feature_direction);

  return {
    active_feature_id:
      readOptionalTrimmedString(activeFeatureRecord?.id) ??
      existingFacts?.active_feature_id ??
      readOptionalTrimmedString(featurePriorityResult?.top_feature_id),
    active_feature_title:
      readOptionalTrimmedString(activeFeatureRecord?.name) ??
      existingFacts?.active_feature_title ??
      readOptionalTrimmedString(activeSnapshotItem?.name) ??
      readOptionalTrimmedString(featurePriorityResult?.top_feature_title),
    active_feature_stage:
      readOptionalTrimmedString(activeFeatureRecord?.current_stage) ??
      readOptionalTrimmedString(activeFeatureRecord?.current_stage_id) ??
      existingFacts?.active_feature_stage ??
      readOptionalTrimmedString(activeSnapshotItem?.status),
    top_blockers: resolveTopBlockers({
      existingFacts,
      state: input.state,
      projectDirection,
      featurePriorityResult,
    }),
    next_iteration_focus:
      existingFacts?.next_iteration_focus ??
      readOptionalTrimmedString(input.state.next_iteration_focus) ??
      readOptionalTrimmedString(featureDirection?.recommended_next_step) ??
      readOptionalTrimmedString(projectDirection?.next_iteration_focus) ??
      readOptionalTrimmedString(projectDirection?.recommended_next_step) ??
      readOptionalTrimmedString(featurePriorityResult?.top_feature_reason),
    release_readiness:
      existingFacts?.release_readiness ??
      readOptionalTrimmedString(input.state.release_readiness),
  };
}

function resolveActiveSnapshotItem(input: {
  activeFeatureId?: string;
  featureSnapshot?: Record<string, unknown>;
}) {
  const items = Array.isArray(input.featureSnapshot?.items)
    ? input.featureSnapshot.items
    : [];

  if (input.activeFeatureId) {
    const matched = items.find((item) => {
      const record = readRecord(item);
      return readTrimmedString(record?.id) === input.activeFeatureId;
    });

    if (matched) {
      return readRecord(matched);
    }
  }

  return items.length > 0 ? readRecord(items[0]) : undefined;
}

function resolveTopBlockers(input: {
  existingFacts?: ChatIterationFacts;
  state: Record<string, unknown>;
  projectDirection?: Record<string, unknown>;
  featurePriorityResult?: Record<string, unknown>;
}) {
  const blockers = [
    ...(input.existingFacts?.top_blockers ?? []),
    ...readStringArray(input.state.top_blockers),
    ...resolveMissingForStart(input.featurePriorityResult),
    ...readStringArray(input.projectDirection?.top_blockers),
  ].filter((item) => item.length > 0);

  return Array.from(new Set(blockers)).slice(0, 4);
}

function resolveMissingForStart(featurePriorityResult?: Record<string, unknown>) {
  const rankedFeatures = Array.isArray(featurePriorityResult?.ranked_features)
    ? featurePriorityResult.ranked_features
    : [];
  const first = rankedFeatures.length > 0 ? readRecord(rankedFeatures[0]) : undefined;

  return readStringArray(first?.missing_for_start);
}
