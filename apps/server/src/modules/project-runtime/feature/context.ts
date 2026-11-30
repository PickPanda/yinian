import type { ChatProjectFacts } from "@workflow/protocol";
import { readRecord, readStringArray, readTrimmedString } from "@/shared/value-readers";
import {
  buildProjectAdoption,
  buildProjectGovernance,
  loadProjectStructureSummary,
} from "../project";
import { loadProjectRuntimeResources, resolveProjectRuntimeTarget } from "../core";
import {
  buildFeatureHighlights,
  buildDuplicateGroups,
  compareFeatureImportance,
  toFeatureListItem,
} from "./operation-helpers";
import { buildFeatureBacklog } from "./backlog";

export async function loadFeatureAgentContext(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const target = await resolveProjectRuntimeTarget({
    state: input.currentState,
    payload: input.payload,
  });

  if (!target.projectWorkflowRoot) {
    return undefined;
  }

  const resources = await loadProjectRuntimeResources({
    state: input.currentState,
    payload: input.payload,
  });
  const features = resources?.features ?? [];
  const items = features
    .map((record) => ({
      ...toFeatureListItem(record),
      scope: record.brief?.scope ?? [],
      out_of_scope: record.brief?.out_of_scope ?? [],
      acceptance_criteria: record.brief?.acceptance_criteria ?? [],
    }))
    .sort(compareFeatureImportance);
  const featureBacklog = buildFeatureBacklog({
    features,
    featureCandidates: input.currentState.feature_candidates,
    featurePrioritization: input.currentState.feature_prioritization,
  });
  const projectFacts = readProjectFacts(input.currentState.project_facts);
  const projectAdoption = buildProjectAdoption({
    projectFacts,
    project: resources?.project,
    state: input.currentState,
    featureCount: features.length,
  });
  const projectGovernance = buildProjectGovernance({
    state: input.currentState,
    project: resources?.project,
    features,
    runs: resources?.runs ?? [],
    featureBacklog,
  });
  const projectStructure = await loadProjectStructureSummary(target.projectRoot);
  const summarizedItems = items.slice(0, 12);

  return {
    project_id: target.projectId,
    project_root: target.projectRoot,
    project_workflow_root: target.projectWorkflowRoot,
    runtime_context: {
      source: ".yinian",
      project_name: resources?.project?.name || "",
      project_stage: projectGovernance.current_stage,
      project_progress: resources?.project?.progress ?? 0,
      feature_total: features.length,
      run_total: resources?.runs.length ?? 0,
      latest_run_status: projectGovernance.latest_run_status,
    },
    project_adoption: projectAdoption,
    project_governance: projectGovernance,
    project_structure: projectStructure,
    sequencing_signal: buildFeatureSequencingSignal({
      projectSource: projectAdoption.source,
      projectStructure,
      featureTotal: features.length,
      projectStage: projectGovernance.current_stage,
    }),
    feature_backlog: featureBacklog,
    total: items.length,
    highlights: buildFeatureHighlights(items),
    duplicate_groups: buildDuplicateGroups(items),
    active_feature_id: readTrimmedString(input.currentState.active_feature_id),
    top_blockers: readStringArray(input.currentState.top_blockers).slice(0, 5),
    next_iteration_focus: readTrimmedString(input.currentState.next_iteration_focus),
    items_truncated: items.length > summarizedItems.length,
    item_window_size: summarizedItems.length,
    items: summarizedItems,
  };
}

function buildFeatureSequencingSignal(input: {
  projectSource: string;
  projectStructure: Awaited<ReturnType<typeof loadProjectStructureSummary>>;
  featureTotal: number;
  projectStage: string;
}) {
  if (input.projectSource === "imported") {
    return {
      recommended_mode: "feature_iteration",
      reason:
        "当前是导入项目接管场景，默认优先围绕现有项目建立或治理迭代 Feature，而不是重新大规模拆分整项目。",
      missing_foundations: input.projectStructure?.missing_foundations ?? [],
      suggested_foundation_focus: [],
    };
  }

  const shouldFoundationFirst = input.projectStructure?.should_foundation_first === true;
  const isEarlyProjectStage =
    input.projectStage === "init" ||
    input.projectStage === "setup" ||
    input.projectStage === "build";

  if (shouldFoundationFirst && (input.featureTotal <= 2 || isEarlyProjectStage)) {
    return {
      recommended_mode: "engineering_foundation_first",
      reason:
        "当前项目仍缺少稳定工程骨架，应先补基础工程化 Feature，再继续拆业务功能。",
      missing_foundations: input.projectStructure?.missing_foundations ?? [],
      suggested_foundation_focus: [
        "项目脚手架与目录骨架",
        "运行与构建配置",
        "基础数据/接口骨架",
        "部署与环境配置",
      ],
    };
  }

  return {
    recommended_mode: "feature_delivery",
    reason: "当前项目已具备基础工程条件，可以继续围绕业务 Feature 拆分、治理和推进。",
    missing_foundations: input.projectStructure?.missing_foundations ?? [],
    suggested_foundation_focus: [],
  };
}

function readProjectFacts(value: unknown): ChatProjectFacts | undefined {
  const record = readRecord(value);
  if (!record) {
    return undefined;
  }

  return {
    project_exists: record.project_exists === true,
    project_source:
      record.project_source === "new" || record.project_source === "imported"
        ? record.project_source
        : undefined,
    project_id: readTrimmedString(record.project_id) || undefined,
    project_root: readTrimmedString(record.project_root) || undefined,
    blueprint_id: readTrimmedString(record.blueprint_id) || undefined,
    recipe_id: readTrimmedString(record.recipe_id) || undefined,
  };
}
