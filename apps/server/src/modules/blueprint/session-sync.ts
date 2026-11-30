import { resolveConversationStage } from "@workflow/engine";
import type { ChatSession, ProjectRecipe } from "@workflow/protocol";
import {
  loadChatSession,
  loadChatState,
  saveChatSession,
  saveChatState,
} from "@workflow/workspace";
import { buildRecipeChatState } from "./markdown";

export async function syncBlueprintSessionRelation(
  root: string,
  chatId: string | undefined,
  blueprintId: string
) {
  if (!chatId) {
    return;
  }

  try {
    const session = await loadChatSession(root, chatId);
    await saveChatSession(root, {
      ...session,
      related: {
        ...session.related,
        blueprint_id: blueprintId,
      },
    });
  } catch {
    // Ignore missing session updates. Artifact generation should still succeed.
  }
}

export async function syncRecipeSessionFromRecipe(
  root: string,
  chatId: string | undefined,
  recipe: ProjectRecipe
) {
  if (!chatId) {
    return;
  }

  try {
    const currentState = await loadChatState<Record<string, unknown>>(root, chatId, {});
    const session = await loadChatSession(root, chatId);
    const nextState = {
      ...currentState,
      ...buildRecipeChatState(recipe),
    };

    await persistRecipeSessionState(root, chatId, session, nextState, recipe);
  } catch {
    // Ignore session sync failures so recipe updates still succeed.
  }
}

async function persistRecipeSessionState(
  root: string,
  chatId: string,
  session: ChatSession,
  nextState: Record<string, unknown>,
  recipe: ProjectRecipe
) {
  const nextStage = resolveConversationStage({
    session,
    currentState: nextState,
  });

  await saveChatState(root, chatId, nextState);
  await saveChatSession(root, {
    ...session,
    stage: nextStage,
    related: {
      ...session.related,
      blueprint_id: recipe.blueprint_id,
      recipe_id: recipe.id,
    },
  });
}
