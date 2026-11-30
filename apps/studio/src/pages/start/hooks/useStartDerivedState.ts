import * as React from "react";
import type { ChatMessageResponse } from "@/services/client";
import type {
  ChatStage,
  ChatStageMeta,
  ProjectRecipe,
} from "@workflow/protocol";
import type { BlueprintDraft } from "../artifacts/BlueprintReviewCard";
import {
  buildLiveReadiness,
  buildLiveStageMeta,
  deriveLiveStage,
  hasCurrentChatProject,
} from "../utils/liveStage";
import { getStateString } from "../utils/startState";

export function useStartDerivedState(input: {
  state: Record<string, unknown>;
  messages: Parameters<typeof hasCurrentChatProject>[0]["messages"];
  lastResult: ChatMessageResponse | null;
  blueprintInfo: {
    id: string;
    markdown: string;
    json: string;
    blueprint: BlueprintDraft;
  } | null;
  recipeInfo: {
    recipe: ProjectRecipe;
    json: string;
    markdown: string;
  } | null;
  recipeLoading: boolean;
}) {
  const hasCreatedProject = React.useMemo(
    () =>
      hasCurrentChatProject({
        state: input.state,
        messages: input.messages,
        lastResult: input.lastResult,
      }),
    [input.lastResult, input.messages, input.state],
  );

  const liveReadiness = React.useMemo(
    () =>
      buildLiveReadiness({
        state: input.state,
        blueprintInfo: input.blueprintInfo,
        recipeInfo: input.recipeInfo,
      }),
    [input.blueprintInfo, input.recipeInfo, input.state],
  );

  const currentStage = React.useMemo<ChatStage>(() => {
    const resultStage = input.lastResult?.stage;
    if (resultStage) {
      return resultStage;
    }

    return deriveLiveStage({
      state: input.state,
      readiness: liveReadiness,
      blueprintInfo: input.blueprintInfo,
      recipeInfo: input.recipeInfo || (input.recipeLoading ? input.recipeInfo : null),
      hasCreatedProject,
    });
  }, [
    hasCreatedProject,
    input.blueprintInfo,
    input.lastResult?.stage,
    input.recipeInfo,
    input.recipeLoading,
    input.state,
    liveReadiness,
  ]);

  const currentStageMeta = React.useMemo<ChatStageMeta>(() => {
    if (input.lastResult?.stage_meta && input.lastResult.stage === currentStage) {
      return input.lastResult.stage_meta;
    }

    return buildLiveStageMeta({
      stage: currentStage,
      readiness: liveReadiness,
    });
  }, [currentStage, input.lastResult?.stage, input.lastResult?.stage_meta, liveReadiness]);

  const suggestedProjectName =
    getStateString(input.state, "project_name").trim() ||
    input.recipeInfo?.recipe.project.name ||
    input.blueprintInfo?.blueprint.project.name ||
    "new-project";

  return {
    currentStage,
    currentStageMeta,
    suggestedProjectName,
  };
}
