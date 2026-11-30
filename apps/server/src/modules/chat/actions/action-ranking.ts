/**
 * 推荐动作排序层：
 * 负责对候选动作做去重、打分与优先级排序。
 */
import {
  CHAT_ACTION_KINDS,
  CHAT_INTERACTION_MODES,
  type ChatInteractionMode,
  type ChatStageMeta,
} from "@workflow/protocol";
import type { ChatRecommendedAction } from "./action-types";

export function rankRecommendedActions(input: {
  actions: ChatRecommendedAction[];
  stageMeta: ChatStageMeta;
  interactionMode: ChatInteractionMode;
  hasBlueprint: boolean;
  hasRecipe: boolean;
  hasProject: boolean;
}) {
  const deduped = new Map<string, { action: ChatRecommendedAction; score: number; index: number }>();

  input.actions.forEach((action, index) => {
    const score = scoreAction({
      action,
      index,
      stageMeta: input.stageMeta,
      interactionMode: input.interactionMode,
      hasBlueprint: input.hasBlueprint,
      hasRecipe: input.hasRecipe,
      hasProject: input.hasProject,
    });
    const previous = deduped.get(action.kind);
    if (!previous || score > previous.score) {
      deduped.set(action.kind, { action, score, index });
    }
  });

  return Array.from(deduped.values())
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }
      return left.index - right.index;
    })
    .map((item) => item.action)
    .slice(0, 3);
}

type ScoreActionInput = {
  action: ChatRecommendedAction;
  index: number;
  stageMeta: ChatStageMeta;
  interactionMode: ChatInteractionMode;
  hasBlueprint: boolean;
  hasRecipe: boolean;
  hasProject: boolean;
};

type ScoreRule = (input: ScoreActionInput) => number;

const SCORE_RULES: ScoreRule[] = [
  (input) => (input.action.enabled ? 120 : -120),
  (input) => -input.index * 5,
  (input) => (input.interactionMode === CHAT_INTERACTION_MODES.ACTION_REQUESTED ? 20 : 0),
  (input) => (input.action.confirmRequired && input.action.enabled ? 12 : 0),
  (input) =>
    input.stageMeta.readiness.project_ready &&
    input.action.kind === CHAT_ACTION_KINDS.CREATE_PROJECT
      ? 180
      : 0,
  (input) =>
    !input.hasBlueprint && input.action.kind === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT ? 150 : 0,
  (input) =>
    input.hasBlueprint &&
    !input.hasRecipe &&
    input.action.kind === CHAT_ACTION_KINDS.GENERATE_RECIPE
      ? 160
      : 0,
  (input) => (input.hasBlueprint && input.action.kind === CHAT_ACTION_KINDS.OPEN_BLUEPRINT ? 60 : 0),
  (input) => (input.hasRecipe && input.action.kind === CHAT_ACTION_KINDS.OPEN_RECIPE ? 60 : 0),
  (input) => (input.hasProject && input.action.kind === CHAT_ACTION_KINDS.OPEN_PROJECT ? 160 : 0),
  (input) =>
    input.hasProject && input.action.kind === CHAT_ACTION_KINDS.CREATE_FEATURE ? 140 : 0,
  (input) =>
    input.hasProject && input.action.kind === CHAT_ACTION_KINDS.READ_FEATURE_LIST ? 135 : 0,
  (input) =>
    input.hasProject && input.action.kind === CHAT_ACTION_KINDS.UPDATE_FEATURE ? 130 : 0,
  (input) =>
    input.hasProject && input.action.kind === CHAT_ACTION_KINDS.DEDUPE_FEATURE ? 110 : 0,
  (input) =>
    input.action.kind === CHAT_ACTION_KINDS.RUN_ROUNDTABLE &&
    input.stageMeta.pending_signals.length > 0
      ? 45
      : 0,
  (input) => {
    if (
      input.stageMeta.stage !== "explore" ||
      input.action.kind !== CHAT_ACTION_KINDS.GENERATE_BLUEPRINT
    ) {
      return 0;
    }

    return input.stageMeta.readiness.blueprint_ready ? 80 : -20;
  },
  (input) =>
    input.stageMeta.stage === "project_created" &&
    input.action.kind === CHAT_ACTION_KINDS.CREATE_FEATURE
      ? 110
      : 0,
  (input) => {
    const stageSupportsRecipe =
      input.stageMeta.stage === "tech_alignment" || input.stageMeta.stage === "project_ready";

    if (!stageSupportsRecipe || input.action.kind !== CHAT_ACTION_KINDS.GENERATE_RECIPE) {
      return 0;
    }

    return input.stageMeta.readiness.recipe_ready ? 70 : -10;
  },
  (input) =>
    input.hasBlueprint && input.action.kind === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT ? -25 : 0,
  (input) =>
    input.hasRecipe && input.action.kind === CHAT_ACTION_KINDS.GENERATE_RECIPE ? -25 : 0,
  (input) =>
    !input.action.enabled && input.action.blockedBy.includes("project_not_ready") ? -40 : 0,
];

function scoreAction(input: ScoreActionInput) {
  return (
    getPriorityScore(input.action.priority) +
    SCORE_RULES.reduce((score, rule) => score + rule(input), 0)
  );
}

function getPriorityScore(priority: ChatRecommendedAction["priority"]) {
  if (priority === "p0") return 300;
  if (priority === "p1") return 200;
  return 100;
}
