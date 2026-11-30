/**
 * chat 动作执行层：
 * 负责执行已放行的动作，并回写消息、状态与相关产物。
 */
import {
  CHAT_ACTION_KINDS,
  CHAT_LLM_SOURCE_PREFIXES,
  CHAT_MESSAGE_EVENT_TYPES,
  type ChatSession,
} from "@workflow/protocol";
import {
  readStringArray,
  readTrimmedString,
} from "../../../shared/value-readers";
import {
  generateBlueprint,
  generateProjectRecipeDraft,
} from "../../blueprint/orchestration";
import {
  loadBlueprintArtifactById,
  loadProjectRecipeArtifactById,
} from "../../create-project/artifacts";
import { materializeConfirmedProject } from "../../create-project/materialization";
import {
  executeCreateFeatureAction,
  executeDedupeFeatureAction,
  executeReadFeatureListAction,
  executeUpdateFeatureAction,
} from "./feature-action-executor";
import type { ChatRecommendedAction } from "./action-types";
import { appendExecutorAssistantMessage } from "./executor-message";
import { createRoundtableDiscussion } from "../persona/roundtable";

type ExecuteChatActionInput = {
  workflowRoot: string;
  chatId: string;
  session: ChatSession;
  state: Record<string, unknown>;
  action: ChatRecommendedAction;
};

export async function executeChatAction(input: ExecuteChatActionInput) {
  switch (input.action.kind) {
    case CHAT_ACTION_KINDS.GENERATE_BLUEPRINT:
      return await executeGenerateBlueprintAction(input);
    case CHAT_ACTION_KINDS.GENERATE_RECIPE:
      return await executeGenerateRecipeAction(input);
    case CHAT_ACTION_KINDS.RUN_ROUNDTABLE:
      return await executeRunRoundtableAction(input);
    case CHAT_ACTION_KINDS.CREATE_PROJECT:
      return await executeCreateProjectAction(input);
    case CHAT_ACTION_KINDS.CREATE_FEATURE:
      return await executeCreateFeatureAction(input);
    case CHAT_ACTION_KINDS.READ_FEATURE_LIST:
      return await executeReadFeatureListAction(input);
    case CHAT_ACTION_KINDS.DEDUPE_FEATURE:
      return await executeDedupeFeatureAction(input);
    case CHAT_ACTION_KINDS.UPDATE_FEATURE:
      return await executeUpdateFeatureAction(input);
    default:
      return null;
  }
}

export function isExecutorAction(kind: ChatRecommendedAction["kind"]) {
  return (
    kind === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT ||
    kind === CHAT_ACTION_KINDS.GENERATE_RECIPE ||
    kind === CHAT_ACTION_KINDS.RUN_ROUNDTABLE ||
    kind === CHAT_ACTION_KINDS.CREATE_PROJECT ||
    kind === CHAT_ACTION_KINDS.CREATE_FEATURE ||
    kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST ||
    kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE ||
    kind === CHAT_ACTION_KINDS.UPDATE_FEATURE
  );
}

async function executeGenerateBlueprintAction(input: ExecuteChatActionInput) {
  const result = await generateBlueprint({
    root: input.workflowRoot,
    chatId: input.chatId,
    currentState: input.state,
  });
  const message = await appendExecutorAssistantMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    action: input.action,
    content: `已根据当前对话生成 Blueprint 草案：${result.blueprint.project.name}。你可以继续补充，或进入技术选型确认。`,
    state: input.state,
    executionResult: result,
    llmSource: `${CHAT_LLM_SOURCE_PREFIXES.CHAT_EXECUTOR}/generate_blueprint`,
    extra: {
      event_type: CHAT_MESSAGE_EVENT_TYPES.BLUEPRINT_GENERATED,
      blueprint_id: result.blueprint.id,
    },
  });

  return {
    kind: input.action.kind,
    messages: [message],
    blueprint: {
      id: result.blueprint.id,
      blueprint: result.blueprint,
      artifacts: result.artifacts,
    },
    recipe: null,
  };
}

async function executeGenerateRecipeAction(input: ExecuteChatActionInput) {
  const blueprintId =
    resolvePayloadId(input.action.payload?.blueprint_id) ?? input.session.related?.blueprint_id;

  if (!blueprintId) {
    throw new Error("当前还没有可用 Blueprint，无法生成 Recipe");
  }

  const result = await generateProjectRecipeDraft({
    root: input.workflowRoot,
    chatId: input.chatId,
    blueprintId,
  });
  const nextState = {
    ...input.state,
    project_name: result.recipe.project.name,
  };
  const message = await appendExecutorAssistantMessage({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    action: input.action,
    content: `已根据当前 Blueprint 生成 Project Recipe：${result.recipe.project.name}。下一步可以继续确认细节，或准备创建项目。`,
    state: nextState,
    executionResult: result,
    llmSource: `${CHAT_LLM_SOURCE_PREFIXES.CHAT_EXECUTOR}/generate_recipe`,
    extra: {
      event_type: CHAT_MESSAGE_EVENT_TYPES.RECIPE_GENERATED,
      blueprint_id: result.recipe.blueprint_id,
      recipe_id: result.recipe.id,
    },
  });

  return {
    kind: input.action.kind,
    messages: [message],
    blueprint: null,
    recipe: {
      id: result.recipe.id,
      recipe: result.recipe,
      artifacts: result.artifacts,
    },
  };
}

async function executeRunRoundtableAction(input: ExecuteChatActionInput) {
  const roundtable = await createRoundtableDiscussion({
    workflowRoot: input.workflowRoot,
    chatId: input.chatId,
    requestedSkillIds: readStringArray(input.action.payload?.skill_ids),
    inputContext:
      readTrimmedString(input.action.payload?.input_context) ||
      readTrimmedString(input.action.payload?.focus_topic),
  });

  return {
    kind: input.action.kind,
    messages: [roundtable.message],
    blueprint: null,
    recipe: null,
    roundtable: roundtable.roundtable,
  };
}

async function executeCreateProjectAction(input: ExecuteChatActionInput) {
  const blueprintId =
    resolvePayloadId(input.action.payload?.blueprint_id) ?? input.session.related?.blueprint_id;
  const recipeId =
    resolvePayloadId(input.action.payload?.recipe_id) ?? input.session.related?.recipe_id;

  if (!blueprintId || !recipeId) {
    throw new Error("当前会话缺少 Blueprint 或 Recipe，无法创建项目");
  }

  const blueprint = await loadBlueprintArtifactById(input.workflowRoot, blueprintId);
  const recipe = await loadProjectRecipeArtifactById(input.workflowRoot, recipeId);

  if (!blueprint || !recipe) {
    throw new Error("当前会话缺少 Blueprint 或 Recipe artifact，无法创建项目");
  }

  const result = await materializeConfirmedProject({
    incubationWorkflowRoot: input.workflowRoot,
    chatId: input.chatId,
    session: input.session,
    blueprint,
    recipe,
    projectName: resolvePayloadString(input.action.payload?.project_name),
    projectRoot: resolvePayloadString(input.action.payload?.project_root),
  });

  return {
    kind: input.action.kind,
    messages: [result.message],
    blueprint: null,
    recipe: null,
    project: result.project,
  };
}

function readId(value: unknown) {
  return readTrimmedString(value).length > 0;
}

function resolvePayloadId(value: unknown) {
  return readId(value) ? String(value) : undefined;
}

function resolvePayloadString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}
