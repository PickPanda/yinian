# YINIAN Architecture

## Architecture Principles

-   Protocol First：所有模块围绕协议工作。
-   Runtime First：运行时与资源分离。
-   AI First：Engine 只负责推理，不负责存储。
-   Workspace 与 Feature 解耦。

## Packages

  Package     职责
  ----------- --------------------------------------------------------
  protocol    全局协议定义
  system      文件、JSON、YAML、工具能力
  workspace   `.yinian` 全局运行时（Chat、Memory、Project Registry）
  feature     项目执行运行时（Feature、Run、Instruction、Timeline）
  llm         模型接入、路由、Fallback
  engine      AI Agent（Chat、Blueprint、Skill、Review...）

## Runtime

### Workspace Runtime

负责加载用户工作空间：

    .yinian/
      chats/
      memory/
      projects/
      skills/

### Feature Runtime

负责加载项目执行空间：

    project/
      .workflow/
        project.yaml
        features/
        runs/
        instructions/
        context/

## 分层

    UI
     │
    Engine
     │
    LLM
     │
    Workspace Runtime
     │
    Feature Runtime
     │
    Resources
     │
    System

## Engine

-   Chat：自然对话 + state_patch
-   Blueprint：生成产品蓝图
-   Skill：专家讨论
-   Planner：任务规划
-   Review：多角色评审
-   Summarizer：上下文压缩

## Data Flow

    User
    → Chat
    → ChatState
    → Blueprint
    → Project
    → Feature
    → Workflow
    → Run
    → Artifact
    → Memory

## Design Rules

-   Engine 不读写文件。
-   Runtime 不做 AI 推理。
-   Resources 负责原子读写。
-   Queries 聚合读取。
-   Actions 执行业务修改。
-   Protocol 是唯一数据契约。
