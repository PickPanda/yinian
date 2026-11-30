import path from "node:path";
import {
  FeatureSchema,
  type Feature,
  type ChatFeaturePrioritization,
} from "@workflow/protocol";
import {
  ensureDir,
  exists,
} from "@workflow/workspace";
import { readTrimmedString } from "@/shared/value-readers";
import { resolveProjectRuntimeTarget } from "../core";
import {
  readFeatureCandidates,
  type FeatureCandidateRecord,
} from "./candidates";
import {
  buildFeatureSnapshot,
  loadRuntimeFeatureRecords,
  saveRuntimeFeature,
} from "./storage";

export async function commitFeatureCandidates(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const projectTarget = await resolveProjectTarget(input.currentState, input.payload);
  const featureCandidates = readFeatureCandidates(
    input.payload?.feature_candidates ?? input.currentState.feature_candidates
  );
  const featurePrioritization = readFeaturePrioritization(
    input.payload?.feature_prioritization ?? input.currentState.feature_prioritization
  );

  if (!projectTarget.projectWorkflowRoot) {
    throw new Error("当前会话还没有真实项目工作区，无法提交 Features");
  }

  if (featureCandidates.length === 0) {
    throw new Error("当前没有可提交的 Feature candidates");
  }

  const featuresRoot = path.join(projectTarget.projectWorkflowRoot, "features");
  await ensureDir(featuresRoot);

  const existingFeatures = await loadExistingFeatures(projectTarget.projectWorkflowRoot);
  const existingById = new Map(existingFeatures.map((feature) => [feature.id, feature]));

  let createdCount = 0;
  let existingCount = 0;

  for (const candidate of featureCandidates) {
    const featureId = slugifyFeatureId(candidate.title);

    if (!featureId) {
      continue;
    }

    if (existingById.has(featureId)) {
      const existingFeature = existingById.get(featureId)!;
      const enrichedFeature = buildFeatureResource({
        featureId,
        candidate,
        projectRoot: projectTarget.projectRoot,
        existingFeature,
        featurePrioritization,
      });

      if (JSON.stringify(enrichedFeature) !== JSON.stringify(existingFeature)) {
        await saveRuntimeFeature({
          projectWorkflowRoot: projectTarget.projectWorkflowRoot,
          feature: enrichedFeature,
        });
        existingById.set(featureId, enrichedFeature);
      }

      existingCount += 1;
      continue;
    }

    const feature = buildFeatureResource({
      featureId,
      candidate,
      projectRoot: projectTarget.projectRoot,
      featurePrioritization,
    });

    await saveRuntimeFeature({
      projectWorkflowRoot: projectTarget.projectWorkflowRoot,
      feature,
    });
    existingById.set(feature.id, feature);
    createdCount += 1;
  }

  return buildFeatureSnapshot({
    projectId: projectTarget.projectId,
    projectWorkflowRoot: projectTarget.projectWorkflowRoot,
    features: Array.from(existingById.values()),
    createdCount,
    existingCount,
  });
}

export async function buildFeatureSnapshotFromState(input: {
  currentState: Record<string, unknown>;
  payload?: Record<string, unknown>;
}) {
  const projectTarget = await resolveProjectTarget(input.currentState, input.payload);

  if (!projectTarget.projectWorkflowRoot || !(await exists(projectTarget.projectWorkflowRoot))) {
    return undefined;
  }

  const features = await loadExistingFeatures(projectTarget.projectWorkflowRoot);
  return buildFeatureSnapshot({
    projectId: projectTarget.projectId,
    projectWorkflowRoot: projectTarget.projectWorkflowRoot,
    features,
    createdCount: 0,
    existingCount: 0,
  });
}

async function resolveProjectTarget(
  state: Record<string, unknown>,
  payload?: Record<string, unknown>
) {
  const target = await resolveProjectRuntimeTarget({
    state,
    payload,
  });

  return {
    projectId: target.projectId,
    projectRoot: target.projectRoot,
    projectWorkflowRoot: target.projectWorkflowRoot,
  };
}

async function loadExistingFeatures(projectWorkflowRoot: string) {
  const records = await loadRuntimeFeatureRecords(projectWorkflowRoot);
  return records.map((record) => record.feature);
}

function buildFeatureResource(input: {
  featureId: string;
  candidate: FeatureCandidateRecord;
  projectRoot: string;
  existingFeature?: Feature;
  featurePrioritization?: ChatFeaturePrioritization;
}) {
  const brief = buildFeatureBrief(input.candidate, input.existingFeature);
  const matchedPriority = resolveFeaturePriority(
    input.featureId,
    input.candidate.title,
    input.featurePrioritization
  );

  return FeatureSchema.parse({
    id: input.featureId,
    name: input.candidate.title,
    flow_mode: input.existingFeature?.flow_mode ?? "lite",
    flow_id: input.existingFeature?.flow_id ?? input.candidate.flow_id,
    status: input.existingFeature?.status ?? "draft",
    current_stage_id: input.existingFeature?.current_stage_id ?? "intake",
    current_stage: input.existingFeature?.current_stage,
    priority: input.existingFeature?.priority ?? matchedPriority ?? "P1",
    change_policy: input.existingFeature?.change_policy ?? "changelog_first",
    debug_policy: input.existingFeature?.debug_policy ?? "on_test_failure_only",
    repo: {
      root: input.existingFeature?.repo.root || input.projectRoot,
    },
    stages: input.existingFeature?.stages ?? {},
    brief,
    source: input.existingFeature?.source ?? {
      kind: "yinian",
      created_by: "yinian",
      last_updated_by: "yinian",
    },
  });
}

function buildFeatureBrief(candidate: FeatureCandidateRecord, existingFeature?: Feature) {
  const existingBrief = existingFeature?.brief;
  const goal = existingBrief?.goal || candidate.description;

  if (!goal) {
    return existingBrief;
  }

  return {
    goal,
    scope: existingBrief?.scope ?? [],
    out_of_scope: existingBrief?.out_of_scope ?? [],
    acceptance_criteria: existingBrief?.acceptance_criteria ?? [],
    priority: existingBrief?.priority ?? "p1",
  };
}

function readFeaturePrioritization(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }

  try {
    return value as ChatFeaturePrioritization;
  } catch {
    return undefined;
  }
}

function resolveFeaturePriority(
  featureId: string,
  title: string,
  prioritization?: ChatFeaturePrioritization
) {
  const matched = prioritization?.ranked_features.find(
    (item) =>
      item.feature_id === featureId ||
      readTrimmedString(item.title).toLowerCase() ===
        readTrimmedString(title).toLowerCase()
  );

  if (!matched) {
    return undefined;
  }

  if (matched.priority === "p0") return "P0";
  if (matched.priority === "p1") return "P1";
  return "P2";
}

function slugifyFeatureId(title: string) {
  return readTrimmedString(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
