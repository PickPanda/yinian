import { CHAT_ACTION_KINDS } from "@workflow/protocol";

export function buildChatActionPrompt(action: {
  kind: string;
  title: string;
  payload?: Record<string, unknown>;
}) {
  if (action.kind === CHAT_ACTION_KINDS.GENERATE_BLUEPRINT) {
    return "请基于当前对话整理并生成 Blueprint 草案。";
  }

  if (action.kind === CHAT_ACTION_KINDS.GENERATE_RECIPE) {
    return "请基于当前 Blueprint 继续生成 Project Recipe。";
  }

  if (action.kind === CHAT_ACTION_KINDS.RUN_ROUNDTABLE) {
    return "请围绕当前方向发起一轮圆桌讨论，帮助我继续判断方案。";
  }

  if (action.kind === CHAT_ACTION_KINDS.CREATE_PROJECT) {
    const projectName =
      typeof action.payload?.project_name === "string"
        ? action.payload.project_name.trim()
        : "";
    return projectName
      ? `请开始创建项目，项目名建议为 ${projectName}。`
      : "请开始创建项目。";
  }

  return `请继续推进这个动作：${action.title}`;
}
