import type { ChatStage } from "@workflow/protocol";

const STAGE_STRATEGY_LINES: Record<ChatStage, string> = {
  explore: "优先明确目标用户、核心问题与产品目标，不要过早进入技术细节。",
  blueprint: "优先把方向、人群、第一版范围和关键风险聊清楚，不要过早深入工程实现。",
  tech_alignment: "优先确认实现路径和关键技术选择，把讨论拉回真正影响落地的决策。",
  project_ready: "优先补齐最后缺失项并做执行确认，不再重新发散讨论。",
  project_created: "项目已经落下来，优先围绕接下来的实现、打磨和推进继续前进。",
};

const STAGE_AVOID_LINES: Record<ChatStage, string> = {
  explore: "不要过早锁定技术栈或目录结构。",
  blueprint: "不要把讨论主轴切到数据库、部署或 repo layout。",
  tech_alignment: "不要重新发散到产品愿景和长期路线图。",
  project_ready: "不要重新打开大量新问题，只补关键缺口。",
  project_created: "不要回退到是否开始做这件事的确认，直接围绕已落地内容继续推进。",
};

export function getStageStrategyLine(stage: ChatStage) {
  return STAGE_STRATEGY_LINES[stage];
}

export function getStageAvoidLine(stage: ChatStage) {
  return STAGE_AVOID_LINES[stage];
}
