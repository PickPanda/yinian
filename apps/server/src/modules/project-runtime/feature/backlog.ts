import type { Feature } from "@workflow/protocol";
import { readRecord, readTrimmedString } from "@/shared/value-readers";

export function buildFeatureBacklog(input: {
  features: Feature[];
  featureCandidates?: unknown;
  featurePrioritization?: unknown;
}) {
  const topItems = [...input.features]
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 8)
    .map((feature) => ({
      id: feature.id,
      title: feature.name,
      status: feature.status,
      priority: feature.priority,
      flow_id: feature.flow_id,
      current_stage: feature.current_stage_id || feature.current_stage || "",
    }));

  return {
    total: input.features.length,
    active_count: input.features.filter((feature) => feature.status === "active").length,
    completed_count: input.features.filter((feature) => feature.status === "done").length,
    waiting_count: input.features.filter((feature) => feature.status !== "active").length,
    top_items: topItems,
    candidate_titles: readTitles(input.featureCandidates),
    prioritized_titles: readPrioritizedTitles(input.featurePrioritization),
  };
}

function readTitles(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const record = readRecord(item);
      return readTrimmedString(record?.title);
    })
    .filter((item) => item.length > 0)
    .slice(0, 6);
}

function readPrioritizedTitles(value: unknown) {
  const record = readRecord(value);
  const ranked = Array.isArray(record?.ranked_features) ? record.ranked_features : [];

  return ranked
    .map((item) => {
      const featureRecord = readRecord(item);
      return readTrimmedString(featureRecord?.title);
    })
    .filter((item) => item.length > 0)
    .slice(0, 6);
}
