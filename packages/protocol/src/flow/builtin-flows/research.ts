import type { FlowSpec } from "../flow";

export const RESEARCH_FLOW: FlowSpec = {
  id: "research",
  name: "Research Flow",
  description: "用于调研、分析、竞品研究、方向判断类 Feature。",
  stages: [
    {
      id: "question",
      name: "Question",
      order: 1,
      description: "明确要研究的问题、判断目标和输出用途。",
      output_artifacts: ["research-question.md"],
    },
    {
      id: "sources",
      name: "Sources",
      order: 2,
      description: "整理资料来源、竞品对象、参考案例和证据。",
      output_artifacts: ["sources.md"],
    },
    {
      id: "analysis",
      name: "Analysis",
      order: 3,
      description: "进行结构化分析，拆解事实、模式、差异和风险。",
      output_artifacts: ["analysis.md"],
    },
    {
      id: "insights",
      name: "Insights",
      order: 4,
      description: "沉淀关键洞察、机会点和反常识结论。",
      output_artifacts: ["insights.md"],
    },
    {
      id: "recommendation",
      name: "Recommendation",
      order: 5,
      description: "给出明确建议、取舍理由和下一步行动。",
      output_artifacts: ["recommendation.md"],
    },
  ],
};