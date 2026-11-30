/**
 * chat 会话管理层：
 * 负责会话读取、归档、人物同步与项目绑定一致性维护。
 */
import {
  deleteChatSession,
  enforceActiveChatSessionLimit,
  exists,
  getProject,
  listChatSessions,
  loadChatMessages,
  loadChatSession,
  loadChatState,
  readJsonSafe,
  saveChatSession,
  saveChatState,
  setChatSessionStatus,
} from "@workflow/workspace";
import path from "node:path";
import { readDefaultProjectCreationRoot, resolveProjectWorkspaceRoot } from "@/lib/workspace/directories";
import { resolveStage, resolveStageMeta } from "@/modules/chat/stage";
import { syncProjectRuntimeState } from "@/modules/project-runtime/core";
import { slugify } from "@/shared/slug";
import {
  readRecordString,
  readTrimmedString,
} from "@/shared/value-readers";
import { ensureRoundtableSkills } from "../../skills/roundtable-skills";
import {
  applyActivePersonaState,
  getActivePersonaSkillIds,
} from "../persona/persona-state";
import {
  buildChatProjectPresence,
  readProjectPresenceFromState,
  type ChatProjectPresence,
} from "./project-presence";
import {
  syncPersistedProjectFacts,
  syncProjectFactsState,
} from "../facts";
import { loadSessionBlueprint, loadSessionRecipe } from "./session-artifacts";

export async function listChatSessionsForWorkflow(workflowRoot: string) {
  return await listChatSessions(workflowRoot);
}

export async function listRoundtableSkillsForWorkflow(workflowRoot: string) {
  return await ensureRoundtableSkills(workflowRoot);
}

export async function ensureActiveChatSession(workflowRoot: string, chatId: string) {
  const session = await loadChatSession(workflowRoot, chatId);

  if (session.status !== "archived") {
    return session;
  }

  return await saveChatSession(workflowRoot, {
    ...session,
    status: "active",
  });
}

export async function getChatSessionDetail(
  workflowRoot: string,
  chatId: string,
  options?: {
    hydrateProjectPresenceOnEntry?: boolean;
  }
) {
  const session = await loadChatSession(workflowRoot, chatId);
  const state = await loadChatState<Record<string, unknown>>(workflowRoot, chatId, {});
  const normalized =
    options?.hydrateProjectPresenceOnEntry === false
      ? {
          session,
          state,
          projectRecoveryNotice: undefined,
          projectPresence: readProjectPresenceFromState(state),
        }
      : await hydrateProjectPresenceOnSessionEntry({
          workflowRoot,
          chatId,
          session,
          state,
        });
  const factSynced = await syncPersistedProjectFacts({
    workflowRoot,
    chatId,
    session: normalized.session,
    state: normalized.state,
  });
  const runtimeSynced = await syncProjectRuntimeState({
    currentState: factSynced.state,
    projectFacts: factSynced.projectFacts,
  });
  const enrichedFacts = syncProjectFactsState({
    session: normalized.session,
    state: runtimeSynced.state,
  });
  const messages = await loadChatMessages(workflowRoot, chatId);

  const lastAssistantMessage = [...messages]
    .reverse()
    .find((message) => message.role === "assistant");
  const blueprint = await loadSessionBlueprint(
    workflowRoot,
    normalized.session.related?.blueprint_id
  );
  const recipe = await loadSessionRecipe(
    workflowRoot,
    normalized.session.related?.recipe_id
  );
  const resolvedStage = !normalized.projectRecoveryNotice && lastAssistantMessage?.meta
    ? resolveStage({
        meta: lastAssistantMessage.meta,
        state: enrichedFacts.state,
        fallbackStage: normalized.session.stage,
      })
    : null;
  const lastResult = !normalized.projectRecoveryNotice && lastAssistantMessage?.meta
    ? {
        ...lastAssistantMessage.meta,
        stage: resolvedStage ?? normalized.session.stage,
        stage_meta: resolveStageMeta({
          meta: lastAssistantMessage.meta,
          state: enrichedFacts.state,
          fallbackStage: normalized.session.stage,
        }),
      }
    : null;

  return {
    chatId,
    session: normalized.session,
    messages,
    state: enrichedFacts.state,
    session_persona_skill_ids: getActivePersonaSkillIds(enrichedFacts.state),
    last_result: lastResult,
    blueprint,
    recipe,
    project_recovery_notice: normalized.projectRecoveryNotice,
    project_presence: normalized.projectPresence,
    project_facts: enrichedFacts.projectFacts,
    iteration_facts: enrichedFacts.iterationFacts,
  };
}

export async function updateSessionPersonas(input: {
  workflowRoot: string;
  chatId: string;
  requestedSkillIds: string[];
}) {
  await ensureActiveChatSession(input.workflowRoot, input.chatId);

  const state = await loadChatState<Record<string, unknown>>(
    input.workflowRoot,
    input.chatId,
    {}
  );
  const availableSkills = await ensureRoundtableSkills(input.workflowRoot);
  const sessionPersonaSkills = input.requestedSkillIds.length
    ? availableSkills.filter((skill) => input.requestedSkillIds.includes(skill.id))
    : [];
  const nextState = applyActivePersonaState(state, sessionPersonaSkills);

  await saveChatState(input.workflowRoot, input.chatId, nextState);

  return {
    chatId: input.chatId,
    state: nextState,
    session_persona_skill_ids: getActivePersonaSkillIds(nextState),
  };
}

export async function setChatArchivedStatus(input: {
  workflowRoot: string;
  chatId: string;
  archived: boolean;
}) {
  const session = await setChatSessionStatus(
    input.workflowRoot,
    input.chatId,
    input.archived ? "archived" : "active"
  );

  if (!input.archived) {
    await enforceActiveChatSessionLimit(input.workflowRoot, undefined, 20);
  }

  return {
    chatId: input.chatId,
    status: session.status,
  };
}

export async function removeChatSession(workflowRoot: string, chatId: string) {
  await deleteChatSession(workflowRoot, chatId);

  return {
    chatId,
    deleted: true,
  };
}

export async function ensureChatProjectBindingConsistency(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
}) {
  return await reconcileProjectPresence(input);
}

function dedupeProjectLocations(
  locations: Array<{
    root: string;
    workflowRoot: string;
  }>
) {
  const seen = new Set<string>();

  return locations.filter((location) => {
    const key = `${location.root}::${location.workflowRoot}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

async function findExistingProjectLocation(
  locations: Array<{
    root: string;
    workflowRoot: string;
  }>
) {
  for (const location of locations) {
    if (
      (await exists(location.root)) &&
      (await exists(location.workflowRoot)) &&
      (await exists(path.join(location.workflowRoot, "project.json")))
    ) {
      return {
        ...location,
        project: await getProjectFromRuntime(location.workflowRoot),
      };
    }
  }

  return null;
}

async function getProjectFromRuntime(workflowRoot: string) {
  return await readProjectJson(workflowRoot);
}

async function readProjectJson(workflowRoot: string) {
  return await readJsonSafe<Record<string, unknown> | null>(
    path.join(workflowRoot, "project.json"),
    null
  );
}

async function hydrateProjectPresenceOnSessionEntry(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
}) {
  const storedPresence = readProjectPresenceFromState(input.state);

  if (!shouldHydrateProjectPresenceOnSessionEntry(input.session, storedPresence)) {
    return {
      session: input.session,
      state: input.state,
      projectRecoveryNotice: undefined,
      projectPresence: storedPresence,
    };
  }

  return await reconcileProjectPresence(input);
}

async function reconcileProjectPresence(input: {
  workflowRoot: string;
  chatId: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
}) {
  const target = await resolveProjectPresenceTarget(input);
  const existingProject = await findExistingProjectLocation(target.candidates);
  const projectPresence = buildChatProjectPresence({
    checked: true,
    exists: Boolean(existingProject),
    source: "session_entry",
    checked_at: new Date().toISOString(),
    project_id:
      readRecordString(existingProject?.project, "id") || target.projectId || undefined,
    project_name:
      readRecordString(existingProject?.project, "name") || target.projectName || undefined,
    project_root: existingProject?.root || target.projectRoot || undefined,
    project_workflow_root:
      existingProject?.workflowRoot || target.projectWorkflowRoot || undefined,
  });
  const nextState = {
    ...input.state,
    project_presence: projectPresence,
  };

  await saveChatState(input.workflowRoot, input.chatId, nextState);

  return {
    session: input.session,
    state: nextState,
    projectRecoveryNotice: undefined,
    projectPresence,
  };
}

function shouldHydrateProjectPresenceOnSessionEntry(
  session: Awaited<ReturnType<typeof loadChatSession>>,
  storedPresence: ChatProjectPresence
) {
  return session.stage === "project_ready" && !storedPresence.checked;
}

async function resolveProjectPresenceTarget(input: {
  workflowRoot: string;
  session: Awaited<ReturnType<typeof loadChatSession>>;
  state: Record<string, unknown>;
}) {
  const stateProjectId = readTrimmedString(input.state.project_id);
  const relatedProjectId = readTrimmedString(input.session.related?.project_id);
  const stateProjectRoot = readTrimmedString(input.state.project_root);
  const stateProjectWorkflowRoot = readTrimmedString(
    input.state.project_workflow_root
  );
  const defaultProjectRoot = (await readDefaultProjectCreationRoot()) ?? "";
  const blueprint = await loadSessionBlueprint(
    input.workflowRoot,
    input.session.related?.blueprint_id
  );
  const recipe = await loadSessionRecipe(
    input.workflowRoot,
    input.session.related?.recipe_id
  );
  const projectName =
    readTrimmedString(input.state.project_name) ||
    recipe?.recipe.project.name ||
    blueprint?.blueprint.project.name ||
    "";
  const projectId =
    stateProjectId ||
    relatedProjectId ||
    slugify(projectName) ||
    blueprint?.blueprint.project.id ||
    "";
  const derivedProjectRoot =
    stateProjectRoot ||
    (projectId
      ? defaultProjectRoot
        ? path.join(defaultProjectRoot, "projects", projectId)
        : ""
      : "");
  const derivedWorkflowRoot =
    stateProjectWorkflowRoot ||
    (derivedProjectRoot ? resolveProjectWorkspaceRoot(derivedProjectRoot) : "");
  const registryProject = projectId ? await getProject(projectId) : null;

  return {
    projectId,
    projectName,
    projectRoot: derivedProjectRoot,
    projectWorkflowRoot: derivedWorkflowRoot,
    candidates: dedupeProjectLocations(
      [
        derivedProjectRoot
          ? {
              root: derivedProjectRoot,
              workflowRoot:
                derivedWorkflowRoot || resolveProjectWorkspaceRoot(derivedProjectRoot),
            }
          : null,
        registryProject?.root
          ? {
              root: registryProject.root,
              workflowRoot:
                registryProject.workflowRoot ||
                resolveProjectWorkspaceRoot(registryProject.root),
            }
          : null,
      ].filter(
        (
          item
        ): item is {
          root: string;
          workflowRoot: string;
        } => Boolean(item)
      )
    ),
  };
}
