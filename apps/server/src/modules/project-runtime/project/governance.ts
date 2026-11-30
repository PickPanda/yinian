import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "@/shared/value-readers";
import type { Feature, ProjectInfo, Run } from "@workflow/protocol";

export function buildProjectGovernance(input: {
  state: Record<string, unknown>;
  project?: ProjectInfo;
  features: Feature[];
  runs: Run[];
  featureBacklog: {
    total: number;
    top_items: Array<{ id: string; title: string; status: string }>;
  };
}) {
  const iterationFacts = readRecord(input.state.iteration_facts);
  const projectDirection = readRecord(input.state.project_direction);
  const latestRun = [...input.runs]
    .sort((left, right) => right.started_at.localeCompare(left.started_at))
    .at(0);
  const activeFeature =
    input.project?.active_feature ||
    resolveActiveFeatureFromFeatures(input.features) ||
    undefined;

  return {
    project_id: input.project?.id || readTrimmedString(input.state.project_id),
    project_name:
      input.project?.name ||
      readTrimmedString(input.state.project_name) ||
      "当前项目",
    current_stage:
      input.project?.current_stage ||
      readTrimmedString(input.state.project_stage) ||
      "build",
    progress: input.project?.progress ?? 0,
    active_feature_id:
      activeFeature?.id || readTrimmedString(iterationFacts?.active_feature_id),
    active_feature_title:
      activeFeature?.name || readTrimmedString(iterationFacts?.active_feature_title),
    top_blockers: Array.from(
      new Set([
        ...readStringArray(input.state.top_blockers),
        ...readStringArray(iterationFacts?.top_blockers),
        ...readStringArray(projectDirection?.top_blockers),
      ].filter((item) => item.length > 0))
    ).slice(0, 4),
    next_iteration_focus:
      readTrimmedString(iterationFacts?.next_iteration_focus) ||
      readTrimmedString(projectDirection?.next_iteration_focus) ||
      readTrimmedString(projectDirection?.recommended_next_step) ||
      input.project?.next_move ||
      input.featureBacklog.top_items[0]?.title ||
      "",
    release_readiness:
      readTrimmedString(iterationFacts?.release_readiness) ||
      inferReleaseReadiness(input.project?.current_stage, input.features),
    feature_total: input.featureBacklog.total,
    run_total: input.runs.length,
    latest_run_status: latestRun?.status || "",
    synced_at: new Date().toISOString(),
  };
}

function resolveActiveFeatureFromFeatures(features: Feature[]) {
  return features.find((feature) => feature.status === "active") || features[0];
}

function inferReleaseReadiness(stage: string | undefined, features: Feature[]) {
  if (stage === "launch" || stage === "growth") {
    return "ready";
  }

  if (features.some((feature) => feature.status === "active")) {
    return "in_progress";
  }

  return features.length > 0 ? "forming" : "unknown";
}
