import type { LoadedFeatureRuntime } from "../runtime";
import { listFeatures } from "./feature";
import { listRuns } from "./run";

export async function buildDashboardSummary(
  runtime: LoadedFeatureRuntime
) {
  const features = await listFeatures(runtime);
  const runs = await listRuns(runtime);

  const stageCounts = features.reduce<Record<string, number>>(
    (acc, item) => {
      const stage = item.current_stage_id ?? item.current_stage ?? "unknown";
      acc[stage] = (acc[stage] || 0) + 1;
      return acc;
    },
    {}
  );

  return {
    summary: {
      totalFeatures: features.length,
      blockedFeatures: features.filter(
        (item) => item.status === "blocked"
      ).length,
    },
    stageCounts,
    recentRuns: runs.slice(0, 8),
  };
}