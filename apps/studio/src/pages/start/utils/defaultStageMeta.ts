import type { ChatStage, ChatStageMeta } from "@workflow/protocol";

export function getDefaultStageMeta(stage: ChatStage): ChatStageMeta {
  if (stage === "blueprint") {
    return {
      stage,
      label: "Blueprint",
      objective: "收敛项目名、定位、MVP、Feature 与风险，形成可审阅蓝图。",
      next_step: "继续确认项目名、MVP 范围与 Feature 列表。",
      pending_signals: ["项目名", "MVP 范围", "Feature 列表"],
      readiness: {
        blueprint_ready: false,
        recipe_ready: false,
        project_ready: false,
        blueprint_missing: [
          "项目名",
          "目标用户",
          "核心问题",
          "MVP 范围",
          "Feature 初稿",
        ],
        recipe_missing: [],
        missing_requirements: [
          "项目名",
          "目标用户",
          "核心问题",
          "MVP 范围",
          "Feature 初稿",
        ],
      },
    };
  }

  if (stage === "tech_alignment") {
    return {
      stage,
      label: "技术选型确认",
      objective: "确认前端、后端、数据库、部署与目录结构等工程决策。",
      next_step: "继续减少待确认项，并收敛 Project Recipe Draft。",
      pending_signals: ["前端方案", "数据库方案", "目录结构"],
      readiness: {
        blueprint_ready: true,
        recipe_ready: false,
        project_ready: false,
        blueprint_missing: [],
        recipe_missing: [
          "前端方案",
          "服务端方案",
          "数据库方案",
          "鉴权方案",
          "部署策略",
          "Repo 策略",
          "目录结构",
        ],
        missing_requirements: [
          "前端方案",
          "服务端方案",
          "数据库方案",
          "鉴权方案",
          "部署策略",
          "Repo 策略",
          "目录结构",
        ],
      },
    };
  }

  if (stage === "project_ready") {
    return {
      stage,
      label: "可生成项目",
      objective: "Blueprint 与技术方案已接近稳定，等待最终确认创建项目。",
      next_step: "检查最后缺失项，然后进入显式创建项目。",
      pending_signals: [],
      readiness: {
        blueprint_ready: true,
        recipe_ready: true,
        project_ready: true,
        blueprint_missing: [],
        recipe_missing: [],
        missing_requirements: [],
      },
    };
  }

  if (stage === "project_created") {
    return {
      stage,
      label: "项目已创建",
      objective:
        "项目已经成功落地，后续围绕 Bootstrap、Feature 与演化继续推进。",
      next_step: "继续查看项目详情、Bootstrap 与首批 Feature 入口。",
      pending_signals: [],
      readiness: {
        blueprint_ready: true,
        recipe_ready: true,
        project_ready: true,
        blueprint_missing: [],
        recipe_missing: [],
        missing_requirements: [],
      },
    };
  }

  return {
    stage,
    label: "探索阶段",
    objective: "继续明确目标用户、核心问题与产品方向，为蓝图收敛做准备。",
    next_step: "继续讨论产品边界，形成更清晰的问题定义。",
    pending_signals: ["目标用户", "核心问题", "产品方向"],
    readiness: {
      blueprint_ready: false,
      recipe_ready: false,
      project_ready: false,
      blueprint_missing: [
        "项目名",
        "目标用户",
        "核心问题",
        "MVP 范围",
        "Feature 初稿",
      ],
      recipe_missing: [],
      missing_requirements: [
        "项目名",
        "目标用户",
        "核心问题",
        "MVP 范围",
        "Feature 初稿",
      ],
    },
  };
}
