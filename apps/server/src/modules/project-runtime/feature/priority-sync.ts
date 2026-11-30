import path from "node:path";
import {
  FeatureSchema,
  ProjectSchema,
  type ChatFeaturePrioritization,
  type ChatPrioritizedFeature,
  type Feature,
  type FeaturePriority,
} from "@workflow/protocol";
import {
  getProject,
  listDir,
  readYaml,
  registerProject,
  writeJson,
  writeYaml,
} from "@workflow/workspace";
import { readTrimmedString } from "@/shared/value-readers";
import { resolveProjectRuntimeTarget } from "../core";

export async function syncFeaturePrioritizationToRuntime(input: {
  currentState: Record<string, unknown>;
  featurePrioritization?: ChatFeaturePrioritization;
}) {
  const prioritization = input.featurePrioritization;

  if (!prioritization || prioritization.ranked_features.length === 0) {
    return undefined;
  }

  const projectTarget = await resolveProjectTarget(input.currentState);
  if (!projectTarget.projectId || !projectTarget.projectWorkflowRoot) {
    return undefined;
  }

  const features = await loadProjectFeatures(projectTarget.projectWorkflowRoot);
  if (features.length === 0) {
    return undefined;
  }

  const matched = alignPrioritizedFeatures(prioritization.ranked_features, features);
  if (matched.length === 0) {
    return undefined;
  }

  let updatedCount = 0;

  for (const item of matched) {
    const nextPriority = toFeaturePriority(item.item.priority);
    const nextSource = mergeFeatureSource(item.feature.source, "yinian");
    const nextFeature = FeatureSchema.parse({
      ...item.feature,
      priority: nextPriority,
      source: nextSource,
      brief: item.feature.brief
        ? {
            ...item.feature.brief,
            priority: item.feature.brief.priority ?? toBriefPriority(item.item.priority),
          }
        : item.feature.brief,
    });

    if (JSON.stringify(nextFeature) !== JSON.stringify(item.feature)) {
      await writeYaml(
        path.join(projectTarget.projectWorkflowRoot, "features", item.feature.id, "feature.yaml"),
        nextFeature
      );
      updatedCount += 1;
    }
  }

  const top = matched[0];
  if (!top) {
    return undefined;
  }
  const projectRecord = await getProject(projectTarget.projectId);

  if (!projectRecord) {
    return undefined;
  }

  const nextProject = ProjectSchema.parse({
    ...projectRecord,
    active_feature: {
      id: top.feature.id,
      name: top.feature.name,
      priority: toFeaturePriority(top.item.priority),
    },
    feature_count: {
      ...projectRecord.feature_count,
      total: features.length,
      active: 1,
      waiting: Math.max(0, features.length - 1),
    },
    next_move: top.item.why_now || prioritization.top_feature_reason || projectRecord.next_move,
  });

  await writeJson(path.join(projectTarget.projectWorkflowRoot, "project.json"), nextProject);
  await registerProject(nextProject);

  return {
    active_feature: nextProject.active_feature,
    updated_feature_count: updatedCount,
    matched_feature_ids: matched.map((item) => item.feature.id),
  };
}

async function resolveProjectTarget(state: Record<string, unknown>) {
  const target = await resolveProjectRuntimeTarget({ state });

  return {
    projectId: target.projectId,
    projectWorkflowRoot: target.projectWorkflowRoot,
  };
}

async function loadProjectFeatures(projectWorkflowRoot: string) {
  const ids = await listDir(path.join(projectWorkflowRoot, "features"));
  const features: Feature[] = [];

  for (const id of ids) {
    try {
      features.push(
        FeatureSchema.parse(
          await readYaml<Feature>(path.join(projectWorkflowRoot, "features", id, "feature.yaml"))
        )
      );
    } catch {
      // ignore invalid feature resource
    }
  }

  return features;
}

function alignPrioritizedFeatures(items: ChatPrioritizedFeature[], features: Feature[]) {
  const remaining = [...features];

  return items
    .map((item) => {
      const matchedIndex = remaining.findIndex((feature) => matchesPrioritizedFeature(item, feature));
      if (matchedIndex < 0) {
        return null;
      }

      const [feature] = remaining.splice(matchedIndex, 1);
      return { item, feature };
    })
    .filter(
      (
        item
      ): item is {
        item: ChatPrioritizedFeature;
        feature: Feature;
      } => Boolean(item)
    );
}

function matchesPrioritizedFeature(item: ChatPrioritizedFeature, feature: Feature) {
  if (item.feature_id && item.feature_id === feature.id) {
    return true;
  }

  return normalizeTitle(item.title) === normalizeTitle(feature.name);
}

function normalizeTitle(value: string) {
  return readTrimmedString(value).toLowerCase();
}

function toFeaturePriority(priority: ChatPrioritizedFeature["priority"]): FeaturePriority {
  if (priority === "p0") return "P0";
  if (priority === "p1") return "P1";
  return "P2";
}

function toBriefPriority(priority: ChatPrioritizedFeature["priority"]) {
  if (priority === "p0") return "p0";
  if (priority === "p1") return "p1";
  return "p2";
}

function mergeFeatureSource(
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
