import type { FlowSpec } from "../flow";

export const DESIGN_FLOW: FlowSpec = {
  id: "design",
  name: "Design Flow",
  description: "用于 UI、页面、视觉、交互设计类 Feature。",
  stages: [
    {
      id: "brief",
      name: "Brief",
      order: 1,
      description: "明确设计目标、页面场景、用户任务和视觉方向。",
      output_artifacts: ["design-brief.md"],
    },
    {
      id: "reference",
      name: "Reference",
      order: 2,
      description: "收集参考案例、风格方向和设计约束。",
      output_artifacts: ["reference.md"],
    },
    {
      id: "wireframe",
      name: "Wireframe",
      order: 3,
      description: "确定页面结构、信息层级和核心交互。",
      output_artifacts: ["wireframe.md"],
    },
    {
      id: "visual",
      name: "Visual",
      order: 4,
      description: "产出视觉方案、组件风格、布局细节和设计语言。",
      output_artifacts: ["visual-design.md"],
    },
    {
      id: "review",
      name: "Review",
      order: 5,
      description: "检查一致性、可用性、信息密度和产品表达。",
      output_artifacts: ["design-review.md"],
    },
    {
      id: "handoff",
      name: "Handoff",
      order: 6,
      description: "整理开发交付说明、组件拆分和实现注意事项。",
      output_artifacts: ["handoff.md"],
    },
  ],
};