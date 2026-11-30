import {
  runBlueprintDraft,
  runProjectRecipeDraft,
  runProjectRecipeChatTurn,
} from "@workflow/engine";
import { initRuntime, loadChatState } from "@workflow/workspace";
import {
  loadBlueprintArtifactById,
  loadProjectRecipeArtifactById,
  overwriteProjectRecipeArtifacts,
  persistBlueprintArtifacts,
  persistProjectRecipeArtifacts,
} from "./artifacts";
import {
  syncBlueprintSessionRelation,
  syncRecipeSessionFromRecipe,
} from "./session-sync";

export async function generateBlueprint(input: {
  root: string;
  chatId?: string;
  currentState?: Record<string, unknown>;
}) {
  await initRuntime({ root: input.root });

  const currentState =
    input.currentState ??
    (input.chatId
      ? await loadChatState<Record<string, unknown>>(input.root, input.chatId, {})
      : {});

  const blueprint = await runBlueprintDraft({
    current_state: currentState,
    project_root: input.root,
  });

  const artifacts = await persistBlueprintArtifacts(input.root, blueprint);
  await syncBlueprintSessionRelation(input.root, input.chatId, blueprint.id);

  return {
    blueprint,
    artifacts,
  };
}

export async function generateProjectRecipeDraft(input: {
  root: string;
  chatId?: string;
  blueprintId?: string;
  blueprint?: Record<string, unknown> | null;
}) {
  await initRuntime({ root: input.root });

  const currentState = input.chatId
    ? await loadChatState<Record<string, unknown>>(input.root, input.chatId, {})
    : {};
  const blueprint =
    input.blueprint ??
    (input.blueprintId
      ? await loadBlueprintArtifactById(input.root, input.blueprintId)
      : null);

  if (!blueprint) {
    throw new Error("blueprint or blueprintId is required");
  }

  const recipe = await runProjectRecipeDraft({
    blueprint: blueprint as Parameters<typeof runProjectRecipeDraft>[0]["blueprint"],
    current_state: currentState,
  });

  const artifacts = await persistProjectRecipeArtifacts(input.root, recipe);
  await syncRecipeSessionFromRecipe(input.root, input.chatId, recipe);

  return {
    recipe,
    artifacts,
  };
}

export async function chatProjectRecipe(input: {
  root: string;
  recipeId: string;
  chatId?: string;
  message: string;
}) {
  await initRuntime({ root: input.root });

  const recipe = await loadProjectRecipeArtifactById(input.root, input.recipeId);
  if (!recipe) {
    throw new Error("recipe not found");
  }

  const currentState = input.chatId
    ? await loadChatState<Record<string, unknown>>(input.root, input.chatId, {})
    : {};

  const result = await runProjectRecipeChatTurn({
    recipe: recipe as Parameters<typeof runProjectRecipeChatTurn>[0]["recipe"],
    input: input.message,
    current_state: currentState,
  });

  const artifacts = await overwriteProjectRecipeArtifacts(input.root, result.recipe);
  await syncRecipeSessionFromRecipe(input.root, input.chatId, result.recipe);

  return {
    reply_md: result.reply_md,
    recipe: result.recipe,
    artifacts,
  };
}

export type BlueprintGenerationResult = Awaited<ReturnType<typeof generateBlueprint>>;
export type ProjectRecipeDraftResult = Awaited<
  ReturnType<typeof generateProjectRecipeDraft>
>;
export type ProjectRecipeChatResult = Awaited<ReturnType<typeof chatProjectRecipe>>;
