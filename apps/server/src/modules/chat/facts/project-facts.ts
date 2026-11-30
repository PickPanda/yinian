/**
 * project facts 解析层：
 * 负责从 session related、state 与 project presence 中汇总真实项目事实。
 */
import type { ChatProjectFacts, ChatProjectSource, ChatSession } from "@workflow/protocol";
import {
  readOptionalTrimmedString,
  readRecord,
} from "@/shared/value-readers";
import { readProjectPresenceFromState } from "../session/project-presence";

type SessionRelated = Pick<ChatSession, "related">;

export function readProjectFactsFromState(
  state: Record<string, unknown>
): ChatProjectFacts | undefined {
  const record = readRecord(state.project_facts);

  if (!record) {
    return undefined;
  }

  return {
    project_exists: record.project_exists === true,
    project_source: readProjectSource(record.project_source),
    project_id: readOptionalTrimmedString(record.project_id),
    project_root: readOptionalTrimmedString(record.project_root),
    blueprint_id: readOptionalTrimmedString(record.blueprint_id),
    recipe_id: readOptionalTrimmedString(record.recipe_id),
  };
}

export function resolveProjectFacts(input: {
  session: SessionRelated;
  state: Record<string, unknown>;
}): ChatProjectFacts {
  const existingFacts = readProjectFactsFromState(input.state);
  const projectPresence = readProjectPresenceFromState(input.state);

  const blueprintId =
    existingFacts?.blueprint_id ??
    readOptionalTrimmedString(input.session.related?.blueprint_id) ??
    readOptionalTrimmedString(input.state.blueprint_id);
  const recipeId =
    existingFacts?.recipe_id ??
    readOptionalTrimmedString(input.session.related?.recipe_id) ??
    readOptionalTrimmedString(input.state.recipe_id);
  const projectId =
    readOptionalTrimmedString(projectPresence.project_id) ??
    existingFacts?.project_id ??
    readOptionalTrimmedString(input.state.project_id) ??
    readOptionalTrimmedString(input.session.related?.project_id);
  const projectRoot =
    readOptionalTrimmedString(projectPresence.project_root) ??
    existingFacts?.project_root ??
    readOptionalTrimmedString(input.state.project_root);
  const projectExists =
    projectPresence.exists === true || existingFacts?.project_exists === true;
  const projectSource = resolveProjectSource({
    existingSource: existingFacts?.project_source,
    projectExists,
    blueprintId,
    recipeId,
    projectId,
    projectRoot,
  });

  return {
    project_exists: projectExists,
    project_source: projectSource,
    project_id: projectId,
    project_root: projectRoot,
    blueprint_id: blueprintId,
    recipe_id: recipeId,
  };
}

function resolveProjectSource(input: {
  existingSource?: ChatProjectSource;
  projectExists: boolean;
  blueprintId?: string;
  recipeId?: string;
  projectId?: string;
  projectRoot?: string;
}): ChatProjectSource | undefined {
  if (input.existingSource) {
    return input.existingSource;
  }

  if (input.blueprintId || input.recipeId) {
    return "new";
  }

  if (input.projectExists || input.projectId || input.projectRoot) {
    return "imported";
  }

  return undefined;
}

function readProjectSource(value: unknown): ChatProjectSource | undefined {
  return value === "new" || value === "imported" ? value : undefined;
}
