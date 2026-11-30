import type { FlowSpec } from "../flow";

export const CONTENT_FLOW: FlowSpec = {
  id: "content",
  name: "Content Flow",
  description: "用于文案、官网内容、PRD、说明文档等内容产出类 Feature。",
  stages: [
    {
      id: "brief",
      name: "Brief",
      order: 1,
      description: "明确内容目标、受众、语气、渠道和使用场景。",
      output_artifacts: ["content-brief.md"],
    },
    {
      id: "outline",
      name: "Outline",
      order: 2,
      description: "产出结构大纲、章节层级和核心信息点。",
      output_artifacts: ["outline.md"],
    },
    {
      id: "draft",
      name: "Draft",
      order: 3,
      description: "生成内容初稿。",
      output_artifacts: ["draft.md"],
    },
    {
      id: "polish",
      name: "Polish",
      order: 4,
      description: "优化表达、节奏、信息密度和品牌语气。",
      output_artifacts: ["polish.md"],
    },
    {
      id: "publish",
      name: "Publish Ready",
      order: 5,
      description: "整理最终发布版本和交付说明。",
      output_artifacts: ["publish.md"],
    },
  ],
};