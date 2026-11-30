import path from "node:path";
import type { ChatStage } from "@workflow/protocol";
import {
  getFeatureArrayLength,
  getStringArrayLength,
  hasNonEmptyString,
  hasReadableProjectName,
  hasRecord,
  hasRepoLayout,
  hasVerifiedProject,
} from "../stage/state-signals";

export function enrichStatePatchFromInput(input: {
  input: string;
  currentState: Record<string, unknown>;
  patchRecord: Record<string, unknown>;
}) {
  const nextPatch = {
    ...input.patchRecord,
  };
  const trimmedInput = input.input.trim();

  const projectRoot = readString(nextPatch.project_root) ?? extractAbsolutePath(trimmedInput);
  if (projectRoot && readString(nextPatch.project_root) === undefined) {
    nextPatch.project_root = projectRoot;
  }

  const projectName =
    readString(nextPatch.project_name) ??
    extractProjectName(trimmedInput) ??
    inferProjectNameFromProjectRoot(projectRoot);
  if (projectName && readString(nextPatch.project_name) === undefined) {
    nextPatch.project_name = projectName;
  }

  if (
    !Array.isArray(nextPatch.feature_candidates) &&
    Array.isArray(input.currentState.feature_candidates)
  ) {
    nextPatch.feature_candidates = input.currentState.feature_candidates;
  }

  return nextPatch;
}

export function inferResponseClarity(state?: Record<string, unknown>) {
  const source = state ?? {};
  let score = 20;

  if (hasNonEmptyString(source.inferred_goal)) score += 15;
  if (getStringArrayLength(source.target_users) > 0) score += 15;
  if (getStringArrayLength(source.problems) > 0) score += 15;
  if (hasReadableProjectName(source)) score += 10;
  if (getFeatureArrayLength(source.feature_candidates) > 0) score += 10;
  if (hasRecord(source.technical_decisions)) score += 10;
  if (hasRepoLayout(source.repo_layout)) score += 10;

  return clampScore(score);
}

export function inferResponseMaturity(
  stage: ChatStage,
  state?: Record<string, unknown>,
) {
  const source = state ?? {};
  let score =
    stage === "project_created"
      ? 95
      : stage === "project_ready"
        ? 82
        : stage === "tech_alignment"
          ? 68
          : stage === "blueprint"
            ? 52
            : 30;

  if (hasReadableProjectName(source)) score += 5;
  if (getFeatureArrayLength(source.feature_candidates) > 0) score += 4;
  if (hasRecord(source.technical_decisions)) score += 4;
  if (hasRepoLayout(source.repo_layout)) score += 4;
  if (hasVerifiedProject(source)) score = 95;

  return clampScore(score);
}

function extractAbsolutePath(input: string) {
  const matched = input.match(/\/[A-Za-z0-9._~/-]+/);
  return matched?.[0];
}

function extractProjectName(input: string) {
  const directMatch = input.match(
    /(?:项目名|项目名称|名字|叫)\s*(?:是|为)?\s*[“"']?([A-Za-z0-9][A-Za-z0-9-_]{1,62})[”"']?/,
  );
  if (directMatch?.[1]) {
    return directMatch[1];
  }

  return undefined;
}

function inferProjectNameFromProjectRoot(projectRoot?: string) {
  if (!projectRoot) {
    return undefined;
  }

  const base = path.basename(projectRoot);
  return base || undefined;
}


function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}
