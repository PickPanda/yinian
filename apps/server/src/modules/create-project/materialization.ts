import { composeProjectCompletionReply } from "./completion-reply";
import { join } from "node:path";
import { slugify } from "../../shared/slug";
import {
  CHAT_ACTION_KINDS,
  CHAT_INTERACTION_MODES,
  CHAT_LLM_SOURCE_PREFIXES,
  CHAT_MESSAGE_EVENT_TYPES,
  type BlueprintSpec,
  type ChatSession,
  type ProjectInfo,
  type ProjectRecipe,
} from "@workflow/protocol";
import {
  appendChatMessage,
  ensureDir,
  initializeWorkflow,
  loadChatState,
  registerProject,
  registerWorkspaceProject,
  saveChatSession,
  saveChatState,
  writeJson,
  writeText,
  writeYaml,
} from "@workflow/workspace";
import { generateProjectScaffoldWithSkill } from "./execution";
import { renderProjectConventionMarkdown } from "./rules";
import { materializeProjectScaffold } from "./scaffold.ts";
import { ensureSystemSkills } from "../skills/system-skills";
import { ensureProjectTarget } from "./artifacts";
import {
  resolveProjectCreationRoot,
  resolveProjectWorkspaceRoot,
} from "../../lib/workspace/directories";
import { resolveStageMeta } from "../chat/stage";
import {
  buildInitialFeatures,
  buildProjectInfo,
  renderBootstrapInstructions,
} from "./materialization-support";

type ScaffoldRuntimeResult = Awaited<ReturnType<typeof generateProjectScaffoldWithSkill>>;

export async function materializeConfirmedProject(input: {
  incubationWorkflowRoot: string;
  chatId: string;
  session: ChatSession;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
  projectName?: string;
  projectRoot?: string;
}) {
  const projectName =
    input.projectName?.trim() ||
    input.recipe.project.name ||
    input.blueprint.project.name;
  const projectId =
    slugify(projectName) || input.blueprint.project.id || `project-${Date.now()}`;
  const projectRoot = await resolveProjectCreationRoot({
    projectId,
    projectRoot: input.projectRoot,
  });

  await ensureProjectTarget(projectRoot);

  const workflowRoot = resolveProjectWorkspaceRoot(projectRoot);
  const project = buildProjectInfo({
    id: projectId,
    name: projectName,
    root: projectRoot,
    workflowRoot,
    blueprint: input.blueprint,
    recipe: input.recipe,
  });

  await ensureSystemSkills(input.incubationWorkflowRoot);
  await initializeWorkflow(projectRoot);

  const scaffoldRuntime = await generateProjectScaffoldWithSkill({
    skillRoot: input.incubationWorkflowRoot,
    project,
    blueprint: input.blueprint,
    recipe: input.recipe,
  });
  await materializeProjectFiles({
    project,
    blueprint: input.blueprint,
    recipe: input.recipe,
    scaffoldRuntime,
  });
  await updateIncubationArtifacts({
    workflowRoot: input.incubationWorkflowRoot,
    blueprint: input.blueprint,
    recipe: input.recipe,
  });

  const registered = await registerProject(project);
  await registerWorkspaceProject(input.incubationWorkflowRoot, {
    id: registered.id,
    name: registered.name,
    projectRoot: registered.root,
    workflowRoot: registered.workflowRoot,
    meta: {
      chat_id: input.chatId,
      blueprint_id: input.blueprint.id,
      recipe_id: input.recipe.id,
    },
  });
  await saveChatSession(input.incubationWorkflowRoot, {
    ...input.session,
    stage: "project_created",
    related: {
      ...input.session.related,
      blueprint_id: input.blueprint.id,
      recipe_id: input.recipe.id,
      project_id: registered.id,
    },
  });
  const currentState = await loadChatState<Record<string, unknown>>(
    input.incubationWorkflowRoot,
    input.chatId,
    {}
  );
  await saveChatState(input.incubationWorkflowRoot, input.chatId, {
    ...currentState,
    project_id: registered.id,
    project_name: registered.name,
    project_root: registered.root,
    project_workflow_root: registered.workflowRoot,
    project_presence: {
      checked: true,
      exists: true,
      source: "session_entry",
      checked_at: new Date().toISOString(),
      project_id: registered.id,
      project_name: registered.name,
      project_root: registered.root,
      project_workflow_root: registered.workflowRoot,
    },
  });
  const reply = await composeProjectCompletionReply({
    workflowRoot: input.incubationWorkflowRoot,
    chatId: input.chatId,
    project: registered,
  });
  const message = await appendChatMessage(
    input.incubationWorkflowRoot,
    input.chatId,
    {
      role: "assistant",
      speaker: "YINIAN",
      content: reply.replyMd,
      meta: {
        stage: "project_created",
        clarity: 100,
        maturity: 100,
        next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
        stage_meta: resolveStageMeta({
          meta: {
            stage: "project_created",
            next_action: CHAT_ACTION_KINDS.CONTINUE_CHAT,
          },
          state: {
            blueprint_id: input.blueprint.id,
            recipe_id: input.recipe.id,
            project_id: registered.id,
          },
          fallbackStage: "project_created",
          fallbackNextAction: CHAT_ACTION_KINDS.CONTINUE_CHAT,
        }),
        questions: {
          critical: [],
          optional: [],
        },
        interaction_mode: CHAT_INTERACTION_MODES.DISCUSSION,
        reasoning_summary: "项目已成功创建，后续可基于真实项目继续推进。",
        recommended_actions: [],
        action_buttons: [],
        llm_source: reply.llmSource,
        execution_source: `${CHAT_LLM_SOURCE_PREFIXES.PROJECT_MATERIALIZER}/${scaffoldRuntime.llm_source}`,
        event_type: CHAT_MESSAGE_EVENT_TYPES.PROJECT_CREATED,
        project_id: registered.id,
        project_name: registered.name,
        project_root: registered.root,
        project_workflow_root: registered.workflowRoot,
      },
    },
    "incubating"
  );
  return {
    project: registered,
    scaffoldRuntime,
    message,
  };
}

async function materializeProjectFiles(input: {
  project: ProjectInfo;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
  scaffoldRuntime: ScaffoldRuntimeResult;
}) {
  await writeJson(join(input.project.workflowRoot, "project.json"), input.project);
  await ensureDir(join(input.project.workflowRoot, "bootstrap"));
  await writeJson(
    join(input.project.workflowRoot, "bootstrap", "blueprint.json"),
    input.blueprint
  );
  await writeJson(
    join(input.project.workflowRoot, "bootstrap", "project-recipe.json"),
    {
      ...input.recipe,
      status: "materialized",
    }
  );
  await materializeProjectScaffold(input, {
    artifact: input.scaffoldRuntime.artifact,
    llmSource: input.scaffoldRuntime.llm_source,
    skillId: input.scaffoldRuntime.skill_id,
  });
  await writeText(
    join(input.project.workflowRoot, "instructions", "bootstrap.md"),
    renderBootstrapInstructions(input.blueprint, input.recipe)
  );
  await writeText(
    join(input.project.workflowRoot, "instructions", "project-convention.md"),
    renderProjectConventionMarkdown(input.recipe)
  );

  for (const feature of buildInitialFeatures(
    input.project,
    input.blueprint,
    input.recipe
  )) {
    await writeYaml(
      join(input.project.workflowRoot, "features", feature.id, "feature.yaml"),
      feature
    );
  }
}

async function updateIncubationArtifacts(input: {
  workflowRoot: string;
  blueprint: BlueprintSpec;
  recipe: ProjectRecipe;
}) {
  await writeJson(
    join(
      input.workflowRoot,
      "artifacts",
      "blueprints",
      input.blueprint.id,
      "blueprint.json"
    ),
    {
      ...input.blueprint,
      status: "converted",
    }
  );
  await writeJson(
    join(
      input.workflowRoot,
      "artifacts",
      "project-recipes",
      input.recipe.id,
      "project-recipe.json"
    ),
    {
      ...input.recipe,
      status: "materialized",
    }
  );
}
