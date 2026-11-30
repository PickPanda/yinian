/**
 * chat 动作事实收集层：
 * 汇总 blueprint、recipe、project 与 feature 等动作决策所需上下文。
 */
import type { ChatSession } from "@workflow/protocol";
import {
  readAuthoritativeFeatureCandidatesFromState,
  type FeatureCandidateRecord,
} from "@/modules/project-runtime/feature";
import { readTrimmedString } from "@/shared/value-readers";
import { readVerifiedProjectFromState } from "../session/project-presence";
import { loadSessionBlueprint, loadSessionRecipe } from "../session/session-artifacts";

export type ChatActionFacts = {
  hasBlueprint: boolean;
  hasRecipe: boolean;
  projectId: string;
  hasProject: boolean;
  featureCount: number;
  featureCandidates: FeatureCandidateRecord[];
};

export async function resolveChatActionFacts(input: {
  workflowRoot: string;
  session: Pick<ChatSession, "related">;
  currentState: Record<string, unknown>;
}): Promise<ChatActionFacts> {
  const [blueprint, recipe] = await Promise.all([
    loadSessionBlueprint(input.workflowRoot, input.session.related?.blueprint_id),
    loadSessionRecipe(input.workflowRoot, input.session.related?.recipe_id),
  ]);
  const verifiedProject = readVerifiedProjectFromState(input.currentState);

  return {
    hasBlueprint: Boolean(blueprint),
    hasRecipe: Boolean(recipe),
    projectId:
      verifiedProject.project_id ||
      readTrimmedString(input.session.related?.project_id),
    hasProject: verifiedProject.exists,
    featureCount: resolveFeatureCount(input.currentState),
    featureCandidates: readAuthoritativeFeatureCandidatesFromState(
      input.currentState
    ),
  };
}

function resolveFeatureCount(state: Record<string, unknown>) {
  const featureSnapshot = readRecord(state.feature_snapshot);
  if (typeof featureSnapshot?.total === "number") {
    return featureSnapshot.total;
  }

  const featureBacklog = readRecord(state.feature_backlog);
  if (typeof featureBacklog?.total === "number") {
    return featureBacklog.total;
  }

  const projectRuntime = readRecord(state.project_runtime);
  if (typeof projectRuntime?.feature_total === "number") {
    return projectRuntime.feature_total;
  }

  return 0;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}
