import type { FeatureCandidate, PrioritizedFeature } from "./types";
import {
  readRecord,
  readStringArray,
  readTrimmedString,
} from "../parser-utils";
export type { FeatureCandidate, PrioritizedFeature };
export { readRecord, readStringArray, readTrimmedString } from "../parser-utils";

export type FeatureAgentResult = {
  summary: string;
  feature_candidates: FeatureCandidate[];
  feature_prioritization: {
    top_feature_id?: string;
    top_feature_title: string;
    top_feature_reason: string;
    ranked_features: PrioritizedFeature[];
  };
  recommended_next_step: string;
};

export function parseFeatureAgentResult(value: unknown): FeatureAgentResult | null {
  const record = resolveFeatureAgentRecord(value);
  if (!record) {
    return null;
  }

  const summary = readTrimmedString(record.summary);
  const recommendedNextStep = resolveRecommendedNextStep(record);
  const featurePrioritization = resolveFeaturePrioritizationRecord(record);
  const featureCandidates = readFeatureCandidates(
    record.feature_candidates ?? record.candidates
  );

  if (!summary || !recommendedNextStep || !featurePrioritization) {
    return null;
  }

  const rankedFeatures = readPrioritizedFeatures(
    featurePrioritization.ranked_features ?? featurePrioritization.prioritized_features
  );
  const topFeatureTitle =
    readTrimmedString(featurePrioritization.top_feature_title) ||
    readTrimmedString(featurePrioritization.top_feature_name) ||
    rankedFeatures[0]?.title ||
    "";
  const topFeatureReason =
    readTrimmedString(featurePrioritization.top_feature_reason) ||
    readTrimmedString(featurePrioritization.top_reason) ||
    rankedFeatures[0]?.why_now ||
    "";

  const normalizedRankedFeatures: PrioritizedFeature[] =
    rankedFeatures.length > 0
      ? rankedFeatures
      : topFeatureTitle && topFeatureReason
        ? [
            {
              feature_id:
                readTrimmedString(featurePrioritization.top_feature_id) || undefined,
              title: topFeatureTitle,
              priority: "p1",
              readiness: "forming",
              why_now: topFeatureReason,
              missing_for_start: [],
            },
          ]
        : [];

  if (
    !topFeatureTitle ||
    !topFeatureReason ||
    normalizedRankedFeatures.length === 0
  ) {
    return null;
  }

  return {
    summary,
    feature_candidates: featureCandidates,
    feature_prioritization: {
      top_feature_id: readTrimmedString(featurePrioritization.top_feature_id) || undefined,
      top_feature_title: topFeatureTitle,
      top_feature_reason: topFeatureReason,
      ranked_features: normalizedRankedFeatures,
    },
    recommended_next_step: recommendedNextStep,
  };
}

function resolveFeatureAgentRecord(value: unknown) {
  const record = readRecord(value);
  if (!record) {
    return undefined;
  }

  const nested =
    readRecord(record.result) ??
    readRecord(record.output) ??
    readRecord(record.data);

  return nested ?? record;
}

function resolveRecommendedNextStep(record: Record<string, unknown>) {
  return (
    readTrimmedString(record.recommended_next_step) ||
    readTrimmedString(record.next_step) ||
    readTrimmedString(record.next_action)
  );
}

function resolveFeaturePrioritizationRecord(record: Record<string, unknown>) {
  return (
    readRecord(record.feature_prioritization) ??
    readRecord(record.prioritization) ??
    readRecord(record.feature_priority_result)
  );
}

function readFeatureCandidates(value: unknown): FeatureCandidate[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const record = readRecord(item);
      if (!record) {
        return null;
      }

      const title = readTrimmedString(record.title);
      if (!title) {
        return null;
      }

      return {
        title,
        description: readTrimmedString(record.description),
        flow_id: normalizeFlowId(record.flow_id),
      } satisfies FeatureCandidate;
    })
    .filter((item): item is FeatureCandidate => Boolean(item))
    .slice(0, 5);
}

function readPrioritizedFeatures(value: unknown): PrioritizedFeature[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const items: PrioritizedFeature[] = [];

  for (const item of value) {
    const record = readRecord(item);
    if (!record) {
      continue;
    }

    const title = readTrimmedString(record.title);
    const whyNow =
      readTrimmedString(record.why_now) ||
      readTrimmedString(record.reason) ||
      readTrimmedString(record.why);
    if (!title || !whyNow) {
      continue;
    }

    items.push({
      feature_id: readTrimmedString(record.feature_id) || undefined,
      title,
      priority: normalizePriority(record.priority),
      readiness: normalizeReadiness(record.readiness),
      why_now: whyNow,
      missing_for_start: readStringArray(record.missing_for_start).slice(0, 4),
    });
  }

  return items.slice(0, 5);
}

function normalizeFlowId(value: unknown): FeatureCandidate["flow_id"] {
  if (
    value === "development" ||
    value === "design" ||
    value === "research" ||
    value === "content"
  ) {
    return value;
  }

  return "development";
}

function normalizePriority(value: unknown): PrioritizedFeature["priority"] {
  if (value === "p0" || value === "p1" || value === "p2") {
    return value;
  }

  return "p1";
}

function normalizeReadiness(value: unknown): PrioritizedFeature["readiness"] {
  if (
    value === "idea" ||
    value === "forming" ||
    value === "ready" ||
    value === "active" ||
    value === "blocked"
  ) {
    return value;
  }

  return "forming";
}
