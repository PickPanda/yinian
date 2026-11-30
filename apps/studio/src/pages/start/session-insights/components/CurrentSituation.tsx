import type {
  ChatProjectAssessment,
  ChatProjectExecutionAssessment,
  ChatStage,
  ChatStageMeta,
  ProjectRecipe,
  ChatUiSummaryVariant,
} from "@workflow/protocol";
import type { BlueprintDraft } from "../../artifacts/BlueprintReviewCard";
import { StageOverviewCard } from "../../artifacts/StageOverviewCard";

type CurrentSituationProps = {
  stage: ChatStage;
  stageMeta: ChatStageMeta;
  projectAssessment?: ChatProjectAssessment;
  projectExecutionAssessment?: ChatProjectExecutionAssessment;
  currentThought: string;
  ideaDigestDetails: string[];
  productShape: string;
  summaryText: string;
  mvpHypothesis: string[];
  summaryVariant?: ChatUiSummaryVariant;
  blueprintInfo?: {
    id: string;
    markdown: string;
    json: string;
    blueprint: BlueprintDraft;
  } | null;
  recipeInfo?: {
    recipe: ProjectRecipe;
    json: string;
    markdown: string;
  } | null;
  recipeConfirmationReply: string;
  maturity: number;
  clarity: number;
  recipeLoading: boolean;
  loading: boolean;
  restoring: boolean;
  onStartProjectCreation?: () => void;
  onContinueBlueprint: () => void;
  onEnterTechnicalConfirmation: () => void;
};

export function CurrentSituation(props: CurrentSituationProps) {
  return <StageOverviewCard {...props} />;
}
