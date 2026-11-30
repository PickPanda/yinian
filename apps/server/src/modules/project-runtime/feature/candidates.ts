import { readTrimmedString } from "@/shared/value-readers";

export type FeatureCandidateRecord = {
  title: string;
  description: string;
  flow_id: "development" | "design" | "research" | "content";
};

export const FEATURE_CANDIDATE_SOURCES = {
  FEATURE_AGENT: "feature_agent",
  EXPLICIT_CONFIRMATION: "explicit_confirmation",
} as const;

export type FeatureCandidateSource =
  (typeof FEATURE_CANDIDATE_SOURCES)[keyof typeof FEATURE_CANDIDATE_SOURCES];

export function readFeatureCandidates(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    .map((item) => normalizeFeatureCandidate(item))
    .filter((item): item is FeatureCandidateRecord => Boolean(item));
}

export function readAuthoritativeFeatureCandidatesFromState(
  state: Record<string, unknown>
) {
  const source = readTrimmedString(state.feature_candidates_source);
  if (source !== FEATURE_CANDIDATE_SOURCES.FEATURE_AGENT) {
    return [];
  }

  return readFeatureCandidates(state.feature_candidates);
}

function normalizeFeatureCandidate(record: Record<string, unknown>) {
  const title = readTrimmedString(record.title);

  if (!title) {
    return null;
  }

  const flowId =
    record.flow_id === "development" ||
    record.flow_id === "design" ||
    record.flow_id === "research" ||
    record.flow_id === "content"
      ? record.flow_id
      : "development";

  return {
    title,
    description: readTrimmedString(record.description),
    flow_id: flowId,
  } satisfies FeatureCandidateRecord;
}
