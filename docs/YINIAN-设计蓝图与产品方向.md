# YINIAN 设计蓝图（Vision Blueprint）

## 一、定位

YINIAN 不是 AI Coding，也不是 Workflow 工具，而是 **AI Native
Workspace（AI 原生工作空间）**。

目标是让 AI 从回答问题，进化为持续推进项目。

核心循环：

``` text
Chat
→ State
→ Blueprint
→ Project
→ Feature
→ Workflow
→ Run
→ Artifact
→ Memory
→ Chat
```

------------------------------------------------------------------------

## 二、设计原则

1.  AI First：所有能力以 AI 为入口。
2.  Chat First：自然对话驱动，而不是表单。
3.  Structured Output：所有 Agent 输出协议化 JSON。
4.  Feature 是最小执行单元。
5.  Project 承载长期目标，Feature 承载持续推进。
6.  Workspace 与 Project 解耦。

------------------------------------------------------------------------

## 三、整体架构

``` text
User
 │
 ▼
Engine (Chat / Blueprint / Skill ...)
 │
 ▼
LLM Runtime
 │
 ▼
Workspace Runtime (.yinian)
 │
 ▼
Feature Runtime (.workflow)
 │
 ▼
Project Files
```

------------------------------------------------------------------------

## 四、核心模块

### Protocol

统一协议层：

-   Chat
-   Project
-   Feature
-   Workflow
-   Skill
-   Run
-   Artifact
-   Timeline

------------------------------------------------------------------------

### System

基础能力：

-   fs
-   json
-   yaml
-   text
-   utils

------------------------------------------------------------------------

### Workspace

全局 AI Runtime：

-   Chat
-   Memory
-   Project Registry
-   Global Context

目录：

``` text
.yinian/
```

------------------------------------------------------------------------

### Feature

项目执行 Runtime：

-   Feature
-   Stage
-   Run
-   Instruction
-   Timeline
-   Artifact

目录：

``` text
project/.workflow/
```

------------------------------------------------------------------------

### Engine

AI 能力：

-   Chat Agent
-   Blueprint Agent
-   Skill Agent
-   Review Agent
-   Planner
-   Summarizer

------------------------------------------------------------------------

### LLM

统一模型入口：

-   OpenAI
-   Gemini
-   Claude
-   Ollama
-   Codex CLI

支持：

-   Router
-   Profile
-   Fallback

------------------------------------------------------------------------

## 五、产品能力演进

### V0.2（当前）

-   Protocol
-   System
-   Workspace Runtime
-   Feature Runtime
-   LLM Runtime
-   Chat Agent

------------------------------------------------------------------------

### V0.3

完成：

Chat → Blueprint → Project → Feature

新增：

-   Blueprint Engine
-   Action Dispatcher

------------------------------------------------------------------------

### V0.4

Workflow 执行：

Feature

↓

Spec

↓

Plan

↓

Build

↓

Review

↓

Done

------------------------------------------------------------------------

### V0.5

Memory：

Conversation

↓

Summary

↓

Knowledge

↓

Recall

------------------------------------------------------------------------

### V1.0

AI Workspace 闭环：

Chat

↓

Blueprint

↓

Project

↓

Feature

↓

Workflow

↓

Run

↓

Artifact

↓

Memory

↓

持续演进

------------------------------------------------------------------------

## 六、目录建议

``` text
packages/
├── protocol
├── system
├── workspace
├── feature
├── llm
└── engine
```

Engine：

``` text
chat/
blueprint/
skill/
planner/
review/
summarizer/
```

------------------------------------------------------------------------

## 七、最终目标

YINIAN 希望成为：

-   AI Workspace
-   AI Project OS
-   AI Execution System

不是帮助用户完成一个任务，而是帮助用户持续推进整个项目生命周期。
