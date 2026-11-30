# Workflow Runtime

A lightweight local runtime for your AI workflow system.

## Stack

- Bun
- React
- Vite
- TanStack Router
- TanStack Query
- Zustand
- Hono
- Zod
- SSE

## Structure

```text
workflow/
  apps/
    studio/
    server/
  packages/
    config/
    llm/
    protocol/
    engine/
    feature/
    rules/
    workspace/
    cli/
```

## Packages Map

- `packages/cli`
  - 一念系统的命令行入口，承接本地命令执行与开发调试入口。
- `packages/config`
  - 仓库级共享工程配置，包含 tsconfig、vite、biome 等基础配置。
- `packages/llm`
  - 大模型接入与调用管理，负责 provider 适配、模型路由、fallback 与消息构造。
- `packages/protocol`
  - 全局协议与类型边界，定义 Blueprint、Chat、Feature、Project、Skill 等核心 schema。
- `packages/engine`
  - 智能执行核心，负责对话、蓝图生成、项目配方生成、圆桌推理与 skill runtime 执行。
- `packages/feature`
  - Feature 推进域核心，负责功能资源模型、查询、指令、运行记录与时间线。
- `packages/rules`
  - AI 规则真源，当前主要服务项目创建与技术栈/目录结构约束。
- `packages/workspace`
  - 工作区运行时存储与本地仓储能力，负责 runtime path、artifact/chat/skill 资源读写与初始化。

## Layering

- 基础层
  - `config`、`protocol`、`llm`
- 存储与规则层
  - `workspace`、`rules`
- 执行层
  - `engine`
- 业务域层
  - `feature`
- 入口层
  - `cli`、`apps/server`、`apps/studio`

## Quick Start

```bash
bun install
bun run dev
```

UI:

- [http://localhost:5173](http://localhost:5173)

API:

- [http://localhost:8787](http://localhost:8787)

## Open a Project Workspace

By default, the server will try to read the current project root.

You can point it to a project containing `.workflow/` by setting:

```bash
WORKFLOW_PROJECT_ROOT=/absolute/path/to/your/project bun run dev:server
```

## API

- `GET /api/health`
- `GET /api/project`
- `GET /api/features`
- `GET /api/features/:id`
- `GET /api/skills`
- `GET /api/runs`
- `GET /api/events/stream`
- `POST /api/instructions`

## CLI Examples

```bash
bun run cli project inspect
bun run cli feature list
bun run cli feature show feature-account
```
