import {
  CHAT_ACTION_KINDS,
  ChatStageMetaSchema,
  type ChatNextAction,
  type ChatStage,
  type ChatStageMeta,
} from "@workflow/protocol";
import { getStringArrayLength, hasNonEmptyString } from "./state-signals";
import { buildChatReadiness, type ChatReadiness } from "./rules";

const NO_PENDING_SIGNALS_TEXT = "暂无明显缺口";

export function buildChatStageMeta(input: {
  stage: ChatStage;
  currentState?: Record<string, unknown>;
  nextAction?: ChatNextAction | string;
}): ChatStageMeta {
  const state = input.currentState ?? {};
  const readiness = buildChatReadiness(state);
  const pendingSignals = getPendingSignals(input.stage, state, readiness);

  return ChatStageMetaSchema.parse({
    stage: input.stage,
    label: getStageLabel(input.stage),
    objective: getStageObjective(input.stage),
    next_step: getStageNextStep({
      stage: input.stage,
      nextAction: input.nextAction,
      pendingSignals,
    }),
    pending_signals: pendingSignals,
    readiness,
  });
}

export function formatPendingSignalsText(pendingSignals: string[]) {
  return pendingSignals.length ? pendingSignals.join("、") : NO_PENDING_SIGNALS_TEXT;
}

function getPendingSignals(
  stage: ChatStage,
  state: Record<string, unknown>,
  readiness: ChatReadiness
) {
  if (stage === "explore") {
    return [
      ...(getStringArrayLength(state.target_users) ? [] : ["目标用户"]),
      ...(getStringArrayLength(state.problems) ? [] : ["核心问题"]),
      ...(hasNonEmptyString(state.inferred_goal) ? [] : ["产品方向"]),
    ];
  }

  if (stage === "blueprint") {
    return readiness.blueprint_missing;
  }

  if (stage === "tech_alignment") {
    return readiness.recipe_missing;
  }

  if (stage === "project_ready") {
    return readiness.missing_requirements;
  }

  return [];
}

function getStageLabel(stage: ChatStage) {
  if (stage === "blueprint") return "Blueprint";
  if (stage === "tech_alignment") return "技术选型确认";
  if (stage === "project_ready") return "可生成项目";
  if (stage === "project_created") return "项目已创建";
  return "探索阶段";
}

function getStageObjective(stage: ChatStage) {
  if (stage === "blueprint") {
    return "收敛项目名、定位、MVP、Feature 与风险，形成可审阅蓝图。";
  }

  if (stage === "tech_alignment") {
    return "在同一对话中确认前端、后端、数据库、部署与目录结构等工程决策。";
  }

  if (stage === "project_ready") {
    return "确认当前 Blueprint 与 Recipe 已满足创建项目的最小条件。";
  }

  if (stage === "project_created") {
    return "项目已成功创建，接下来可以围绕 Bootstrap、Feature 和后续演化继续推进。";
  }

  return "明确目标用户、核心问题与产品方向，为后续蓝图收敛建立输入。";
}

function getStageNextStep(input: {
  stage: ChatStage;
  nextAction?: ChatNextAction | string;
  pendingSignals: string[];
}) {
  if (
    input.stage === "project_ready" ||
    input.nextAction === CHAT_ACTION_KINDS.CREATE_PROJECT
  ) {
    return "已接近创建项目，补齐最后缺失项后即可显式确认执行。";
  }

  if (input.stage === "project_created") {
    return "项目已落地，下一步继续围绕项目详情、Bootstrap 与 Feature 推进。";
  }

  if (
    input.stage === "blueprint" &&
    input.nextAction === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT
  ) {
    return "当前信息已接近可审阅状态，建议生成并审阅 Blueprint。";
  }

  if (input.pendingSignals.length) {
    return `继续确认：${input.pendingSignals.slice(0, 3).join("、")}。`;
  }

  if (input.stage === "tech_alignment") {
    return "继续确认剩余工程决策，并收敛 open decisions。";
  }

  if (input.stage === "blueprint") {
    return "继续收敛 Blueprint 草稿，明确范围与风险。";
  }

  return "继续用自然对话沉淀产品目标与问题边界。";
}
