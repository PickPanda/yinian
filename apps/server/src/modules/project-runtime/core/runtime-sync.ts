import type {
  ChatFeatureSnapshot,
  ChatProjectFacts,
} from "@workflow/protocol";
import { buildFeatureBacklog } from "../feature/backlog";
import { buildProjectAdoption } from "../project/adoption";
import { buildProjectGovernance } from "../project/governance";
import { loadProjectRuntimeResources } from "./runtime-resources";

export async function syncProjectRuntimeState<T extends Record<string, unknown>>(input: {
  currentState: T;
  projectFacts?: ChatProjectFacts;
}) {
  const resources = await loadProjectRuntimeResources({
    state: input.currentState,
  });
  if (!resources) {
    return {
      state: input.currentState,
    };
  }

  const featureBacklog = buildFeatureBacklog({
    features: resources.features,
    featureCandidates: input.currentState.feature_candidates,
    featurePrioritization: input.currentState.feature_prioritization,
  });
  const projectAdoption = buildProjectAdoption({
    projectFacts: input.projectFacts,
    project: resources.project,
    state: input.currentState,
    featureCount: resources.features.length,
  });
  const projectGovernance = buildProjectGovernance({
    state: input.currentState,
    project: resources.project,
    features: resources.features,
    runs: resources.runs,
    featureBacklog,
  });

  return {
    state: {
      ...input.currentState,
      project_id:
        input.currentState.project_id || resources.projectId || resources.project?.id,
      project_root: input.currentState.project_root || resources.projectRoot,
      project_workflow_root:
        input.currentState.project_workflow_root || resources.projectWorkflowRoot,
      feature_snapshot: buildFeatureSnapshot(resources),
      project_runtime: {
        project_id: resources.projectId || resources.project?.id,
        project_name: resources.project?.name || "",
        project_root: resources.projectRoot,
        project_workflow_root: resources.projectWorkflowRoot,
        source: input.projectFacts?.project_source || "unknown",
        feature_total: resources.features.length,
        run_total: resources.runs.length,
        synced_at: new Date().toISOString(),
      },
      feature_backlog: featureBacklog,
      project_adoption: projectAdoption,
      project_governance: projectGovernance,
    } as T,
  };
}

function buildFeatureSnapshot(input: {
  projectId?: string;
  projectWorkflowRoot: string;
  features: Array<{
    id: string;
    name: string;
    status: string;
    flow_id?: string;
  }>;
}): ChatFeatureSnapshot {
  return {
    project_id: input.projectId,
    project_workflow_root: input.projectWorkflowRoot,
    created_count: 0,
    existing_count: input.features.length,
    total: input.features.length,
    items: input.features.map((feature) => ({
      id: feature.id,
      name: feature.name,
      status: feature.status,
      flow_id: feature.flow_id,
    })),
  };
}
