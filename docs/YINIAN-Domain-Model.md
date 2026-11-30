# YINIAN Domain Model

## 核心实体

    Workspace
    ├── Chat
    ├── Memory
    ├── Project Registry
    └── Skills

    Project
    ├── Workflow
    ├── Feature[]
    └── Context

    Feature
    ├── Stage
    ├── Run[]
    ├── Instruction[]
    ├── Artifact[]
    └── Timeline[]

    Run
    └── Artifact[]

    Chat
    ├── Messages
    ├── State
    └── Summary

## 实体职责

### Workspace

用户长期工作空间，保存全局上下文。

### Project

一个持续推进的项目。

### Workflow

项目采用的执行流程。

### Feature

最小执行单元，生命周期贯穿多个 Stage。

### Stage

Feature 当前执行阶段。

### Run

一次 Agent 执行记录。

### Instruction

触发 Run 的输入。

### Artifact

执行产物（文档、代码、图片等）。

### Timeline

Feature 生命周期事件。

### Skill

可复用的 AI 能力模块。

### Memory

长期知识与上下文。

### Chat

人与 AI 的交互入口。

## 关系

Workspace → 管理多个 Project

Project → 包含多个 Feature

Feature → 包含多个 Run

Run → 生成多个 Artifact

Chat → 更新 State

State → 驱动 Blueprint / Project / Feature
