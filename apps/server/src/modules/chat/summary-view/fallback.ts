import {
  CHAT_INTERACTION_MODES,
  CHAT_UI_HINT_MODES,
  CHAT_UI_HINT_PRIMARY_FOCUSES,
  CHAT_UI_SECTION_EMPHASIS,
  CHAT_UI_SECTION_IDS,
  CHAT_UI_SUMMARY_VARIANTS,
  ChatUiHintSchema,
  type ChatUiHint,
} from "@workflow/protocol";
import type {
  EvaluateChatSummaryViewInput,
  SummaryViewPromptContext,
} from "./types";

export function buildFallbackSummaryView(input: EvaluateChatSummaryViewInput & {
  promptContext: SummaryViewPromptContext;
}): ChatUiHint {
  const hasProject = input.promptContext.artifactSummary.project.exists;
  const hasBlueprint = input.promptContext.artifactSummary.blueprint.exists;
  const hasRecipe = input.promptContext.artifactSummary.recipe.exists;
  const hasPendingAction = input.promptContext.hasPendingAction;
  const hasFeaturePriorityResult =
    Boolean(input.featurePriorityResult) ||
    input.promptContext.hasFeatureCandidates;
  const weakInput =
    input.promptContext.inputProfile.isWeak &&
    !input.promptContext.inputProfile.hasStateSignals;

  if (hasProject || input.stage === "project_created") {
    return createSummaryView({
      mode: CHAT_UI_HINT_MODES.EXECUTING,
      primaryFocus: CHAT_UI_HINT_PRIMARY_FOCUSES.FEATURE_EXECUTION,
      visibleSections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
        CHAT_UI_SECTION_IDS.ITERATION_PRIORITIES,
        CHAT_UI_SECTION_IDS.CONFIRMED_FACTS,
        CHAT_UI_SECTION_IDS.RISK_SIGNALS,
      ],
      primarySections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
      ],
      summaryVariant: CHAT_UI_SUMMARY_VARIANTS.STAGE_SUMMARY,
    });
  }

  if (input.stage === "project_ready" || hasRecipe) {
    return createSummaryView({
      mode: CHAT_UI_HINT_MODES.READY_TO_BUILD,
      primaryFocus: CHAT_UI_HINT_PRIMARY_FOCUSES.PROJECT_CREATION,
      visibleSections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
        CHAT_UI_SECTION_IDS.PENDING_DECISIONS,
        CHAT_UI_SECTION_IDS.CONFIRMED_FACTS,
        ...(hasFeaturePriorityResult
          ? [CHAT_UI_SECTION_IDS.ITERATION_PRIORITIES]
          : []),
      ],
      primarySections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
      ],
      summaryVariant: CHAT_UI_SUMMARY_VARIANTS.STAGE_SUMMARY,
    });
  }

  if (input.stage === "tech_alignment") {
    return createSummaryView({
      mode: CHAT_UI_HINT_MODES.READY_TO_BUILD,
      primaryFocus: CHAT_UI_HINT_PRIMARY_FOCUSES.TECH_DECISION,
      visibleSections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
        CHAT_UI_SECTION_IDS.PENDING_DECISIONS,
        CHAT_UI_SECTION_IDS.CONFIRMED_FACTS,
        CHAT_UI_SECTION_IDS.RISK_SIGNALS,
      ],
      primarySections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.PENDING_DECISIONS,
      ],
      summaryVariant: CHAT_UI_SUMMARY_VARIANTS.STAGE_SUMMARY,
    });
  }

  if (input.stage === "blueprint" || hasBlueprint) {
    return createSummaryView({
      mode: CHAT_UI_HINT_MODES.READY_TO_PLAN,
      primaryFocus: CHAT_UI_HINT_PRIMARY_FOCUSES.BLUEPRINT,
      visibleSections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
        CHAT_UI_SECTION_IDS.PRODUCT_DIRECTION,
        CHAT_UI_SECTION_IDS.CONFIRMED_FACTS,
        ...(hasPendingAction
          ? [CHAT_UI_SECTION_IDS.PENDING_DECISIONS]
          : []),
      ],
      primarySections: [
        CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
        CHAT_UI_SECTION_IDS.PRODUCT_DIRECTION,
      ],
      summaryVariant: CHAT_UI_SUMMARY_VARIANTS.STAGE_SUMMARY,
    });
  }

  if (weakInput) {
    return createSummaryView({
      mode: CHAT_UI_HINT_MODES.EMPTY,
      primaryFocus: CHAT_UI_HINT_PRIMARY_FOCUSES.THOUGHTS,
      visibleSections: [CHAT_UI_SECTION_IDS.DISCUSSION_PARTICIPANTS],
      primarySections: [CHAT_UI_SECTION_IDS.DISCUSSION_PARTICIPANTS],
      summaryVariant: CHAT_UI_SUMMARY_VARIANTS.WARMUP,
    });
  }

  return createSummaryView({
    mode:
      input.interactionMode === CHAT_INTERACTION_MODES.DISCUSSION
        ? CHAT_UI_HINT_MODES.COLLECTING
        : CHAT_UI_HINT_MODES.SUMMARIZING,
    primaryFocus: input.promptContext.inputProfile.hasStateSignals
      ? CHAT_UI_HINT_PRIMARY_FOCUSES.GOAL_ANALYSIS
      : CHAT_UI_HINT_PRIMARY_FOCUSES.THOUGHTS,
    visibleSections: [
      CHAT_UI_SECTION_IDS.CURRENT_SITUATION,
      CHAT_UI_SECTION_IDS.IDEA_DIGEST,
      CHAT_UI_SECTION_IDS.NEXT_STEP_ADVICE,
      CHAT_UI_SECTION_IDS.DISCUSSION_PARTICIPANTS,
    ],
    primarySections: [CHAT_UI_SECTION_IDS.IDEA_DIGEST],
    summaryVariant: input.promptContext.inputProfile.hasStateSignals
      ? CHAT_UI_SUMMARY_VARIANTS.THOUGHT_DIGEST
      : CHAT_UI_SUMMARY_VARIANTS.WARMUP,
  });
}

function createSummaryView(input: {
  mode: ChatUiHint["mode"];
  primaryFocus: ChatUiHint["primary_focus"];
  visibleSections: string[];
  primarySections?: string[];
  summaryVariant?: ChatUiHint["summary_variant"];
}): ChatUiHint {
  const visibleSections = Array.from(new Set(input.visibleSections)).slice(0, 6);
  const primarySectionSet = new Set(input.primarySections ?? []);
  const sectionEmphasis = Object.fromEntries(
    visibleSections.map((section) => [
      section,
      primarySectionSet.has(section)
        ? CHAT_UI_SECTION_EMPHASIS.PRIMARY
        : CHAT_UI_SECTION_EMPHASIS.SECONDARY,
    ]),
  );

  return ChatUiHintSchema.parse({
    mode: input.mode,
    primary_focus: input.primaryFocus,
    visible_sections: visibleSections,
    section_emphasis: sectionEmphasis,
    summary_variant: input.summaryVariant,
  });
}
