import * as React from "react";
import {
  api,
  type ChatMessageResponse,
  type ProjectDetailResponse,
} from "@/services/client";
import type { BlueprintDraft } from "../../artifacts/BlueprintReviewCard";
import type { ConversationMessage } from "../utils/conversation";
import { mapHistoryMessages, mapLastResult } from "../utils/conversation";
import type { ProjectRecipe } from "@workflow/protocol";

export function useStartChatRestoration(input: {
  workflowRoot: string;
  routeChatId?: string;
  clearPageError: () => void;
  showPlainError: (message: string) => void;
  setRestoring: React.Dispatch<React.SetStateAction<boolean>>;
  setChatId: React.Dispatch<React.SetStateAction<string | undefined>>;
  setMessages: React.Dispatch<React.SetStateAction<ConversationMessage[]>>;
  setState: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  setSelectedRoundtableSkillIds: React.Dispatch<React.SetStateAction<string[]>>;
  setLastResult: React.Dispatch<
    React.SetStateAction<ChatMessageResponse | null>
  >;
  setBlueprintInfo: React.Dispatch<
    React.SetStateAction<
      | {
          id: string;
          markdown: string;
          json: string;
          blueprint: BlueprintDraft;
        }
      | null
    >
  >;
  setRecipeInfo: React.Dispatch<
    React.SetStateAction<
      | {
          recipe: ProjectRecipe;
          json: string;
          markdown: string;
        }
      | null
    >
  >;
  setRecipeConfirmationReply: React.Dispatch<React.SetStateAction<string>>;
  setExpandedProjectId: React.Dispatch<React.SetStateAction<string | null>>;
  setExpandedProjectDetail: React.Dispatch<
    React.SetStateAction<ProjectDetailResponse | null>
  >;
  setExpandedProjectLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setExpandedProjectError: React.Dispatch<React.SetStateAction<string>>;
  setDraft: React.Dispatch<React.SetStateAction<string>>;
}) {
  const {
    workflowRoot,
    routeChatId,
    clearPageError,
    showPlainError,
    setRestoring,
    setChatId,
    setMessages,
    setState,
    setSelectedRoundtableSkillIds,
    setLastResult,
    setBlueprintInfo,
    setRecipeInfo,
    setRecipeConfirmationReply,
    setExpandedProjectId,
    setExpandedProjectDetail,
    setExpandedProjectLoading,
    setExpandedProjectError,
    setDraft,
  } = input;

  const resetCurrentChat = React.useCallback(() => {
    setChatId(undefined);
    setMessages([]);
    setState({});
    setSelectedRoundtableSkillIds([]);
    setLastResult(null);
    setBlueprintInfo(null);
    setRecipeInfo(null);
    setRecipeConfirmationReply("");
    setExpandedProjectId(null);
    setExpandedProjectDetail(null);
    setExpandedProjectLoading(false);
    setExpandedProjectError("");
    clearPageError();
    setDraft("");
  }, [
    clearPageError,
    setBlueprintInfo,
    setChatId,
    setDraft,
    setExpandedProjectDetail,
    setExpandedProjectError,
    setExpandedProjectId,
    setExpandedProjectLoading,
    setLastResult,
    setMessages,
    setRecipeConfirmationReply,
    setRecipeInfo,
    setSelectedRoundtableSkillIds,
    setState,
  ]);

  const loadChatById = React.useCallback(
    async (nextChatId: string) => {
      setRestoring(true);
      clearPageError();

      try {
        const history = await api.getChat({
          workflowRoot,
          chatId: nextChatId,
          chatScope: "incubating",
        });

        setChatId(history.chatId);
        setMessages(mapHistoryMessages(history));
        setState(history.state ?? {});
        setSelectedRoundtableSkillIds(history.session_persona_skill_ids ?? []);
        setLastResult(mapLastResult(history));
        setBlueprintInfo(
          history.blueprint
            ? {
                id: history.blueprint.id,
                blueprint: history.blueprint.blueprint,
                json: history.blueprint.artifacts.json,
                markdown: history.blueprint.artifacts.markdown,
              }
            : null,
        );
        setRecipeInfo(
          history.recipe
            ? {
                recipe: history.recipe.recipe,
                json: history.recipe.artifacts.json,
                markdown: history.recipe.artifacts.markdown,
              }
            : null,
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "恢复会话失败";
        showPlainError(message);
      } finally {
        setRestoring(false);
      }
    },
    [
      clearPageError,
      setBlueprintInfo,
      setChatId,
      setLastResult,
      setMessages,
      setRecipeInfo,
      setRestoring,
      setSelectedRoundtableSkillIds,
      setState,
      showPlainError,
      workflowRoot,
    ],
  );

  const refreshCurrentChatDerivedState = React.useCallback(
    async (nextChatId: string) => {
      const history = await api.getChat({
        workflowRoot,
        chatId: nextChatId,
        chatScope: "incubating",
      });

      setState(history.state ?? {});
      setSelectedRoundtableSkillIds(history.session_persona_skill_ids ?? []);
      setLastResult(mapLastResult(history));
      setBlueprintInfo(
        history.blueprint
          ? {
              id: history.blueprint.id,
              blueprint: history.blueprint.blueprint,
              json: history.blueprint.artifacts.json,
              markdown: history.blueprint.artifacts.markdown,
            }
          : null,
      );
      setRecipeInfo(
        history.recipe
          ? {
              recipe: history.recipe.recipe,
              json: history.recipe.artifacts.json,
              markdown: history.recipe.artifacts.markdown,
            }
          : null,
      );
    },
    [
      setBlueprintInfo,
      setLastResult,
      setRecipeInfo,
      setSelectedRoundtableSkillIds,
      setState,
      workflowRoot,
    ],
  );

  React.useEffect(() => {
    let cancelled = false;

    if (!routeChatId) {
      resetCurrentChat();
      setRestoring(false);
      return;
    }

    resetCurrentChat();
    void loadChatById(routeChatId).catch(() => {
      if (!cancelled) {
        resetCurrentChat();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [loadChatById, resetCurrentChat, routeChatId, setRestoring]);

  return {
    resetCurrentChat,
    loadChatById,
    refreshCurrentChatDerivedState,
  };
}
