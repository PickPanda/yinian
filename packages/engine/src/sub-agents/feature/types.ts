export type FeatureCandidate = {
  title: string;
  description: string;
  flow_id: "development" | "design" | "research" | "content";
};

export type PrioritizedFeature = {
  feature_id?: string;
  title: string;
  priority: "p0" | "p1" | "p2";
  readiness: "idea" | "forming" | "ready" | "active" | "blocked";
  why_now: string;
  missing_for_start: string[];
};
