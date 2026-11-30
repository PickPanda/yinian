import type { ChatStage } from "@workflow/protocol";

export type SessionInsightsSectionId =
  | "currentSituation"
  | "nextStepAdvice"
  | "pendingDecisions"
  | "confirmedFacts"
  | "ideaDigest"
  | "productDirection"
  | "iterationPriorities"
  | "riskSignals"
  | "advancedContext";

export type SessionInsightsLayout = {
  primarySections: SessionInsightsSectionId[];
  stageSections: SessionInsightsSectionId[];
  auxiliarySections: SessionInsightsSectionId[];
};

export function buildSessionInsightsLayout(
  stage: ChatStage,
): SessionInsightsLayout {
  if (stage === "project_created") {
    return {
      primarySections: [
        "currentSituation",
        "nextStepAdvice",
        "pendingDecisions",
        "confirmedFacts",
      ],
      stageSections: ["iterationPriorities", "riskSignals"],
      auxiliarySections: ["advancedContext"],
    };
  }

  if (stage === "project_ready") {
    return {
      primarySections: [
        "currentSituation",
        "nextStepAdvice",
        "pendingDecisions",
        "confirmedFacts",
      ],
      stageSections: ["productDirection", "riskSignals"],
      auxiliarySections: ["advancedContext"],
    };
  }

  if (stage === "tech_alignment") {
    return {
      primarySections: [
        "currentSituation",
        "nextStepAdvice",
        "pendingDecisions",
        "confirmedFacts",
      ],
      stageSections: ["productDirection", "iterationPriorities", "riskSignals"],
      auxiliarySections: ["advancedContext"],
    };
  }

  if (stage === "blueprint") {
    return {
      primarySections: [
        "currentSituation",
        "nextStepAdvice",
        "pendingDecisions",
        "confirmedFacts",
      ],
      stageSections: ["ideaDigest", "productDirection", "riskSignals"],
      auxiliarySections: ["advancedContext"],
    };
  }

  return {
    primarySections: [
      "currentSituation",
      "nextStepAdvice",
      "pendingDecisions",
      "confirmedFacts",
    ],
    stageSections: ["ideaDigest", "productDirection", "riskSignals"],
    auxiliarySections: ["advancedContext"],
  };
}
