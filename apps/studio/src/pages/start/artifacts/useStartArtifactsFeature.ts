import * as React from "react";
import { api } from "@/services/client";
import type { ChatStage } from "@workflow/protocol";
import { isTechAlignmentStage } from "../utils/liveStage";
import { PROJECT_RECIPE_SECTION_ID } from "./ProjectRecipeReviewCard";
import { useStartArtifactsState } from "./hooks/useStartArtifactsState";

export function useStartArtifactsFeature(input: {
  workflowRoot: string;
  chatId?: string;
  clearPageError: () => void;
  showPlainError: (message: string) => void;
  draft: string;
  setDraft: React.Dispatch<React.SetStateAction<string>>;
  focusChatComposer: () => void;
  refreshCurrentChatDerivedState: (chatId: string) => Promise<void>;
  sendMessage: (input: string) => Promise<void>;
}) {
  const artifacts = useStartArtifactsState();

  const revealRecipeDraft = React.useCallback(() => {
    const recipeSection = document.getElementById(PROJECT_RECIPE_SECTION_ID);
    recipeSection?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  React.useEffect(() => {
    if (!artifacts.recipeInfo || !artifacts.pendingRecipeFocus) {
      return;
    }

    revealRecipeDraft();
    input.focusChatComposer();
    artifacts.setPendingRecipeFocus(false);
  }, [
    artifacts.pendingRecipeFocus,
    artifacts.recipeInfo,
    artifacts.setPendingRecipeFocus,
    input.focusChatComposer,
    revealRecipeDraft,
  ]);

  const syncRecipeFromMainConversation = React.useCallback(
    async (message: string, stage: ChatStage) => {
      if (!artifacts.blueprintInfo || !isTechAlignmentStage(stage)) {
        return;
      }

      let activeRecipe = artifacts.recipeInfo;

      if (!activeRecipe) {
        const result = await api.generateProjectRecipeDraft({
          root: input.workflowRoot,
          chatId: input.chatId,
          blueprintId: artifacts.blueprintInfo.id,
          blueprint: artifacts.blueprintInfo.blueprint as Record<
            string,
            unknown
          >,
        });
        activeRecipe = {
          recipe: result.recipe,
          json: result.artifacts.json,
          markdown: result.artifacts.markdown,
        };
        artifacts.setRecipeInfo(activeRecipe);
      }

      const update = await api.updateProjectRecipe({
        root: input.workflowRoot,
        chatId: input.chatId,
        recipeId: activeRecipe.recipe.id,
        input: message,
      });

      activeRecipe = {
        recipe: update.recipe,
        json: update.artifacts.json,
        markdown: update.artifacts.markdown,
      };

      artifacts.setRecipeInfo(activeRecipe);
      artifacts.setRecipeConfirmationReply(update.reply_md);

      if (input.chatId) {
        await input.refreshCurrentChatDerivedState(input.chatId);
      }
    },
    [
      artifacts.blueprintInfo,
      artifacts.recipeInfo,
      artifacts.setRecipeConfirmationReply,
      artifacts.setRecipeInfo,
      input.chatId,
      input.refreshCurrentChatDerivedState,
      input.workflowRoot,
    ],
  );

  const generateBlueprint = React.useCallback(async () => {
    if (artifacts.blueprintLoading) return;

    artifacts.setBlueprintLoading(true);
    input.clearPageError();

    try {
      await input.sendMessage("请基于当前对话整理并生成 Blueprint 草案。");
    } catch (err) {
      const message = err instanceof Error ? err.message : "生成蓝图失败";
      input.showPlainError(message);
    } finally {
      artifacts.setBlueprintLoading(false);
    }
  }, [artifacts, input]);

  const generateProjectRecipeDraft = React.useCallback(async () => {
    if (artifacts.recipeLoading || !artifacts.blueprintInfo) return;

    artifacts.setRecipeLoading(true);
    input.clearPageError();

    try {
      await input.sendMessage("请基于当前 Blueprint 继续生成 Project Recipe。");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "生成 Project Recipe Draft 失败";
      input.showPlainError(message);
    } finally {
      artifacts.setRecipeLoading(false);
    }
  }, [artifacts, input]);

  const continueBlueprintEditing = React.useCallback(() => {
    if (!input.draft.trim()) {
      input.setDraft(
        "请基于当前 Blueprint 继续调整产品定位、MVP 范围或 feature 列表。",
      );
    }
    input.focusChatComposer();
  }, [input]);

  const startTechnicalConfirmation = React.useCallback(async () => {
    if (artifacts.recipeLoading || !artifacts.blueprintInfo) {
      return;
    }

    artifacts.setPendingRecipeFocus(true);

    if (artifacts.recipeInfo) {
      revealRecipeDraft();
      if (!input.draft.trim()) {
        input.setDraft("请继续确认前端、后端、数据库、部署与目录结构。");
      }
      input.focusChatComposer();
      artifacts.setRecipeConfirmationReply(
        (current) =>
          current || "已进入技术选型确认，继续在主对话中确认整体方案。",
      );
      return;
    }

    await generateProjectRecipeDraft();
  }, [artifacts, generateProjectRecipeDraft, input, revealRecipeDraft]);

  return {
    ...artifacts,
    syncRecipeFromMainConversation,
    generateBlueprint,
    generateProjectRecipeDraft,
    continueBlueprintEditing,
    startTechnicalConfirmation,
  };
}
