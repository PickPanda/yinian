import type { FlowSpec } from "../flow";

export const DEVELOPMENT_FLOW: FlowSpec = {
  id: "development",
  name: "Development Flow",
  description: "用于研发类 Feature，从需求澄清到开发、Review、测试。",
  stages: [
    {
      id: "intake",
      name: "Intake",
      order: 1,
      description: "明确需求来源、目标、上下文和约束。",
      output_artifacts: ["intake.md"],
    },
    {
      id: "spec",
      name: "Spec",
      order: 2,
      description: "产出功能规格，明确用户目标、范围、状态和验收标准。",
      output_artifacts: ["spec.md"],
    },
    {
      id: "plan",
      name: "Plan",
      order: 3,
      description: "拆解实现步骤、依赖、风险和执行顺序。",
      output_artifacts: ["plan.md"],
    },
    {
      id: "strategy",
      name: "Strategy",
      order: 4,
      description: "确定技术策略、改动范围、复用方案和实现路径。",
      output_artifacts: ["strategy.md"],
    },
    {
      id: "build",
      name: "Build",
      order: 5,
      description: "执行开发，实现功能并记录变更。",
      output_artifacts: ["build.md", "change-report.md"],
    },
    {
      id: "review",
      name: "Review",
      order: 6,
      description: "代码 Review、风险检查、质量检查。",
      output_artifacts: ["review.md"],
    },
    {
      id: "tester",
      name: "Tester",
      order: 7,
      description: "测试用例、回归测试、验收检查。",
      output_artifacts: ["test-report.md"],
    },
    {
      id: "debug",
      name: "Debug",
      order: 8,
      description: "仅在测试失败或异常时进入，定位并修复问题。",
      output_artifacts: ["debug-report.md"],
    },
  ],
};