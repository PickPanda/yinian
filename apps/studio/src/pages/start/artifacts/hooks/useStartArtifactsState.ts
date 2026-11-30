import * as React from "react";
import type { ProjectRecipe } from "@workflow/protocol";
import type { BlueprintDraft } from "../BlueprintReviewCard";

export function useStartArtifactsState() {
  const [blueprintLoading, setBlueprintLoading] = React.useState(false);
  const [recipeLoading, setRecipeLoading] = React.useState(false);
  const [blueprintInfo, setBlueprintInfo] = React.useState<null | {
    id: string;
    markdown: string;
    json: string;
    blueprint: BlueprintDraft;
  }>(null);
  const [recipeInfo, setRecipeInfo] = React.useState<null | {
    recipe: ProjectRecipe;
    json: string;
    markdown: string;
  }>(null);
  const [recipeConfirmationReply, setRecipeConfirmationReply] =
    React.useState("");
  const [pendingRecipeFocus, setPendingRecipeFocus] = React.useState(false);

  return {
    blueprintLoading,
    setBlueprintLoading,
    recipeLoading,
    setRecipeLoading,
    blueprintInfo,
    setBlueprintInfo,
    recipeInfo,
    setRecipeInfo,
    recipeConfirmationReply,
    setRecipeConfirmationReply,
    pendingRecipeFocus,
    setPendingRecipeFocus,
  };
}
