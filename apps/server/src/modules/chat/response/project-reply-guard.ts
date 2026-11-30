import {
  CHAT_ACTION_KINDS,
  CHAT_INTERACTION_MODES,
  type ChatStage,
} from "@workflow/protocol";
import { readVerifiedProjectFromState } from "../session/project-presence";

const PROJECT_SUCCESS_PATTERNS = [
  /项目已.{0,12}(创建|生成|落地|初始化)/,
  /创建指令已完成/,
  /可以直接进入首批功能开发/,
];

const PROJECT_LOCATION_PATTERNS = [
  /项目(位置|目录)[:：]/,
  /\/Users\/[^\s`]+/,
  /[A-Za-z]:\\[^\s`]+/,
];

export function guardUnverifiedProjectReply(input: {
  replyMd: string;
  currentState: Record<string, unknown>;
  stage: ChatStage;
  nextAction: string;
  interactionMode: string;
}) {
  if (readVerifiedProjectFromState(input.currentState).exists) {
    return input.replyMd;
  }

  if (!shouldRewriteUnverifiedProjectReply(input)) {
    return input.replyMd;
  }

  return [
    "当前方案已经接近可创建状态，但真实项目目录还没有完成落盘。",
    "",
    "我先不把它描述成“已创建”。等系统正式执行创建后，我会再返回真实项目路径和后续入口。",
    "",
    "如果现在就要创建项目，我会继续走确认创建和物化流程。",
  ].join("\n");
}

function shouldRewriteUnverifiedProjectReply(input: {
  replyMd: string;
  stage: ChatStage;
  nextAction: string;
  interactionMode: string;
}) {
  if (!looksLikeProjectSuccessReply(input.replyMd)) {
    return false;
  }

  return (
    input.stage === "project_ready" ||
    input.stage === "project_created" ||
    input.nextAction === CHAT_ACTION_KINDS.CREATE_PROJECT ||
    input.interactionMode === CHAT_INTERACTION_MODES.ACTION_REQUESTED
  );
}

function looksLikeProjectSuccessReply(replyMd: string) {
  const hasSuccessSignal = PROJECT_SUCCESS_PATTERNS.some((pattern) =>
    pattern.test(replyMd)
  );
  const hasLocationSignal = PROJECT_LOCATION_PATTERNS.some((pattern) =>
    pattern.test(replyMd)
  );
  const hasImmediateExecutionSignal = /可以直接进入(首批功能开发|开发|实现)/.test(
    replyMd
  );

  return hasSuccessSignal || (hasLocationSignal && hasImmediateExecutionSignal);
}
