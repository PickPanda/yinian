import { AdvancedContext } from "./AdvancedContext";
import { IdeaDigest } from "./IdeaDigest";
import { IterationPriorities } from "./IterationPriorities";
import { PromptDebugPanel } from "./PromptDebugPanel";
import { ProductDirection } from "./ProductDirection";
import { RiskSignals } from "./RiskSignals";
import { CurrentSituation } from "./CurrentSituation";
import { ConfirmedFacts } from "./ConfirmedFacts";
import { NextStepAdvice } from "./NextStepAdvice";
import { PendingDecisions } from "./PendingDecisions";
import {
  buildSessionInsightsModel,
  type SessionInsightsActions,
  type SessionInsightsData,
} from "./SessionInsightsModel";
import { buildSessionInsightsPresentation } from "./buildSessionInsightsPresentation";

export type SessionInsightsProps = {
  data: SessionInsightsData;
  actions: SessionInsightsActions;
  showPromptDebug?: boolean;
};

export function hasRenderableSessionInsights(
  data: SessionInsightsData,
  options?: {
    showPromptDebug?: boolean;
  },
) {
  const viewModel = buildSessionInsightsModel(data);
  const presentation = buildSessionInsightsPresentation({ data, viewModel });
  const hasPromptDebug = Boolean(
    options?.showPromptDebug && data.lastResult?.prompt_debug,
  );

  return (
    presentation.primarySections.length > 0 ||
    presentation.stageSections.length > 0 ||
    presentation.auxiliarySections.length > 0 ||
    hasPromptDebug
  );
}

export function SessionInsights({
  data,
  actions,
  showPromptDebug = false,
}: SessionInsightsProps) {
  const viewModel = buildSessionInsightsModel(data);
  const presentation = buildSessionInsightsPresentation({ data, viewModel });
  const hasVisibleSections = hasRenderableSessionInsights(data, {
    showPromptDebug,
  });

  if (!hasVisibleSections) {
    return null;
  }

  const renderPrimarySection = (
    sectionId: (typeof presentation.primarySections)[number],
  ) => {
    switch (sectionId) {
      case "currentSituation":
        return (
          <CurrentSituation
            key={sectionId}
            stage={data.stage}
            stageMeta={data.stageMeta}
            projectAssessment={data.lastResult?.project_assessment}
            projectExecutionAssessment={
              data.lastResult?.project_execution_assessment
            }
            currentThought={viewModel.currentThought}
            ideaDigestDetails={viewModel.ideaDigestDetails}
            productShape={viewModel.productShape}
            summaryText={viewModel.summary}
            mvpHypothesis={viewModel.mvpHypothesis}
            summaryVariant={presentation.currentSituationSummaryVariant}
            blueprintInfo={data.blueprintInfo}
            recipeInfo={data.recipeInfo}
            recipeConfirmationReply={data.recipeConfirmationReply}
            maturity={viewModel.maturity}
            clarity={viewModel.clarity}
            recipeLoading={data.recipeLoading}
            loading={data.loading}
            restoring={data.restoring}
            onStartProjectCreation={
              data.stage === "project_ready"
                ? actions.onRequestProjectCreationConfirmation
                : undefined
            }
            onContinueBlueprint={actions.onContinueBlueprint}
            onEnterTechnicalConfirmation={actions.onEnterTechnicalConfirmation}
          />
        );
      case "nextStepAdvice":
        return (
          <NextStepAdvice
            key={sectionId}
            recommendedActions={viewModel.recommendedActions}
            reasoningSummary={viewModel.reasoningSummary}
            primaryRecommendedActionId={viewModel.primaryRecommendedActionId}
          />
        );
      case "pendingDecisions":
        return (
          <PendingDecisions
            key={sectionId}
            pendingQuestions={viewModel.pendingQuestions}
            pendingConfirmation={viewModel.pendingConfirmation}
            loading={data.loading}
            restoring={data.restoring}
            onConfirmProjectCreation={actions.onConfirmProjectCreation}
            onCancelProjectCreation={actions.onCancelProjectCreation}
          />
        );
      case "confirmedFacts":
        return (
          <ConfirmedFacts key={sectionId} facts={viewModel.confirmedFacts} />
        );
      default:
        return null;
    }
  };

  const renderStageSection = (
    sectionId: (typeof presentation.stageSections)[number],
  ) => {
    switch (sectionId) {
      case "ideaDigest":
        return (
          <IdeaDigest
            key={sectionId}
            thought={viewModel.currentThought}
            details={viewModel.ideaDigestDetails}
          />
        );
      case "productDirection":
        return (
          <ProductDirection
            key={sectionId}
            productShape={viewModel.productShape}
            summary={viewModel.summary}
            mvpHypothesis={viewModel.mvpHypothesis}
          />
        );
      case "iterationPriorities":
        return (
          <IterationPriorities
            key={sectionId}
            items={viewModel.iterationPriorities}
          />
        );
      case "riskSignals":
        return <RiskSignals key={sectionId} risks={viewModel.risks} />;
      default:
        return null;
    }
  };

  const renderAuxiliarySection = (
    sectionId: (typeof presentation.auxiliarySections)[number],
  ) => {
    switch (sectionId) {
      case "advancedContext":
        return (
          <AdvancedContext key={sectionId} items={viewModel.advancedContext} />
        );
      default:
        return null;
    }
  };

  return (
    <aside className="min-h-0 overflow-y-auto scrollbar-auto-hide">
      <div className="space-y-4">
        {presentation.primarySections.map(renderPrimarySection)}
        {presentation.stageSections.map(renderStageSection)}
        {presentation.auxiliarySections.map(renderAuxiliarySection)}
        {showPromptDebug && data.lastResult?.prompt_debug ? (
          <PromptDebugPanel debug={data.lastResult.prompt_debug} />
        ) : null}
      </div>
    </aside>
  );
}
