import type { ChatUiHint, ChatUiSectionId, ChatUiSummaryVariant } from "@workflow/protocol";
import { buildSessionInsightsLayout, type SessionInsightsSectionId } from "./SessionInsightsLayout";
import { buildSessionInsightsModel } from "./SessionInsightsModel";
import type { SessionInsightsData } from "./SessionInsightsModel";

type SessionInsightsViewModel = ReturnType<typeof buildSessionInsightsModel>;

export type SessionInsightsPresentation = {
  primarySections: SessionInsightsSectionId[];
  stageSections: SessionInsightsSectionId[];
  auxiliarySections: SessionInsightsSectionId[];
  currentSituationSummaryVariant: ChatUiSummaryVariant;
};

export function buildSessionInsightsPresentation(input: {
  data: SessionInsightsData;
  viewModel: SessionInsightsViewModel;
}): SessionInsightsPresentation {
  const { data, viewModel } = input;
  if (shouldUseMinimalFallbackPresentation(data)) {
    return {
      primarySections: [],
      stageSections: [],
      auxiliarySections: [],
      currentSituationSummaryVariant: "warmup",
    };
  }

  const layout = buildSessionInsightsLayout(data.stage);
  const hintedSections = getHintedSections(data.lastResult?.ui_hint);
  const hasExplicitHints = Boolean(hintedSections?.size);
  const summaryVariant = resolveSummaryVariant({
    stage: data.stage,
    uiHint: data.lastResult?.ui_hint,
    data,
    viewModel,
  });

  return {
    primarySections: layout.primarySections.filter((sectionId) =>
      shouldRenderSection(sectionId, hintedSections, {
        data,
        viewModel,
        summaryVariant,
        hasExplicitHints,
      }),
    ),
    stageSections: layout.stageSections.filter((sectionId) =>
      shouldRenderSection(sectionId, hintedSections, {
        data,
        viewModel,
        summaryVariant,
        hasExplicitHints,
      }),
    ),
    auxiliarySections: layout.auxiliarySections.filter((sectionId) =>
      shouldRenderSection(sectionId, hintedSections, {
        data,
        viewModel,
        summaryVariant,
        hasExplicitHints,
      }),
    ),
    currentSituationSummaryVariant: summaryVariant,
  };
}

function shouldUseMinimalFallbackPresentation(data: SessionInsightsData) {
  return (
    data.lastResult?.llm_source === "local_fallback" &&
    data.stage === "explore" &&
    !data.lastResult?.project_assessment &&
    !data.lastResult?.project_execution_assessment &&
    !data.blueprintInfo &&
    !data.recipeInfo
  );
}

function shouldRenderSection(
  sectionId: SessionInsightsSectionId,
  hintedSections: Set<SessionInsightsSectionId> | null,
  input: {
    data: SessionInsightsData;
    viewModel: SessionInsightsViewModel;
    summaryVariant: ChatUiSummaryVariant;
    hasExplicitHints: boolean;
  },
) {
  const { data, viewModel, summaryVariant, hasExplicitHints } = input;

  if (hintedSections && !hintedSections.has(sectionId)) {
    return false;
  }

  if (sectionId === "currentSituation") {
    if (hasExplicitHints) {
      return shouldShowCurrentSituation(summaryVariant, data, viewModel);
    }

    return shouldShowFallbackCurrentSituation(data, viewModel);
  }
  if (sectionId === "nextStepAdvice") {
    return Boolean(
      viewModel.reasoningSummary ||
        viewModel.recommendedActions.length ||
        hintedSections?.has(sectionId),
    );
  }
  if (sectionId === "pendingDecisions") {
    return Boolean(
      viewModel.pendingConfirmation ||
        (hasExplicitHints && viewModel.pendingQuestions.length) ||
        hintedSections?.has(sectionId),
    );
  }
  if (sectionId === "confirmedFacts") {
    return viewModel.confirmedFacts.length > 0;
  }
  if (sectionId === "ideaDigest") {
    return Boolean(data.blueprintInfo) && Boolean(viewModel.currentThought.trim());
  }
  if (sectionId === "productDirection") {
    if (!data.blueprintInfo && data.stage !== "tech_alignment") {
      return false;
    }
    return Boolean(
      viewModel.productShape ||
        viewModel.summary ||
        viewModel.mvpHypothesis.length,
    );
  }
  if (sectionId === "iterationPriorities") {
    return viewModel.iterationPriorities.length > 0;
  }
  if (sectionId === "riskSignals") {
    return viewModel.risks.length > 0;
  }
  if (sectionId === "advancedContext") {
    return Boolean(hintedSections?.has(sectionId)) && viewModel.advancedContext.length > 0;
  }

  return true;
}

function shouldShowCurrentSituation(
  summaryVariant: ChatUiSummaryVariant,
  data: SessionInsightsData,
  viewModel: SessionInsightsViewModel,
) {
  if (summaryVariant === "warmup") {
    return false;
  }

  if (summaryVariant === "stage_summary") {
    return true;
  }

  return hasSummaryMaterial(data, viewModel);
}

function shouldShowFallbackCurrentSituation(
  data: SessionInsightsData,
  viewModel: SessionInsightsViewModel,
) {
  return Boolean(
    data.lastResult?.project_assessment ||
      data.lastResult?.project_execution_assessment ||
      data.blueprintInfo ||
      data.recipeInfo ||
      viewModel.summary ||
      viewModel.productShape ||
      viewModel.confirmedFacts.length,
  );
}

function resolveSummaryVariant(input: {
  stage: SessionInsightsData["stage"];
  uiHint?: ChatUiHint;
  data: SessionInsightsData;
  viewModel: SessionInsightsViewModel;
}): ChatUiSummaryVariant {
  if (input.uiHint?.summary_variant) {
    return input.uiHint.summary_variant;
  }

  if (!hasSummaryMaterial(input.data, input.viewModel)) {
    return "warmup";
  }

  if (
    input.stage === "tech_alignment" ||
    input.stage === "project_ready" ||
    input.stage === "project_created" ||
    input.data.blueprintInfo
  ) {
    return "stage_summary";
  }

  return "thought_digest";
}

function hasSummaryMaterial(
  data: SessionInsightsData,
  viewModel: SessionInsightsViewModel,
) {
  return Boolean(
    data.draft.trim() ||
      viewModel.currentThought.trim() ||
      viewModel.summary ||
      viewModel.productShape ||
      viewModel.ideaDigestDetails.length,
  );
}

function getHintedSections(uiHint: ChatUiHint | undefined) {
  if (!uiHint?.visible_sections.length) {
    return null;
  }

  return new Set(
    uiHint.visible_sections
      .map(mapUiSectionIdToSessionSectionId)
      .filter((item): item is SessionInsightsSectionId => Boolean(item)),
  );
}

function mapUiSectionIdToSessionSectionId(
  sectionId: ChatUiSectionId,
): SessionInsightsSectionId | null {
  if (sectionId === "current_situation") return "currentSituation";
  if (sectionId === "next_step_advice") return "nextStepAdvice";
  if (sectionId === "pending_decisions") return "pendingDecisions";
  if (sectionId === "confirmed_facts") return "confirmedFacts";
  if (sectionId === "idea_digest") return "ideaDigest";
  if (sectionId === "product_direction") return "productDirection";
  if (sectionId === "iteration_priorities") return "iterationPriorities";
  if (sectionId === "risk_signals") return "riskSignals";
  if (sectionId === "advanced_context") return "advancedContext";
  return null;
}
