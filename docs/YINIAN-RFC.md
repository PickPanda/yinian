# YINIAN RFC（Architecture Decision Records）

## ADR-001 Protocol First

所有模块共享统一协议，避免隐式数据结构。

## ADR-002 Chat First

任何操作都可以从自然对话开始，不强依赖固定流程。

## ADR-003 Feature 为最小执行单元

Feature 不局限于研发需求，而是任何可持续推进的工作。

## ADR-004 Workspace 与 Feature 分离

Workspace 保存全局状态；Feature Runtime 管理项目执行。

## ADR-005 Engine 不负责存储

Engine 仅负责 AI 推理；所有状态由 Runtime 持久化。

## ADR-006 Runtime 不负责 AI

Runtime 只负责加载、保存、管理资源。

## ADR-007 双输出模型

Agent 每轮输出： - reply_md（用户展示） - structured json（系统状态）

## ADR-008 State Patch

每轮仅输出增量，降低上下文和存储成本。

## ADR-009 Markdown 作为展示协议

统一以 Markdown 渲染，再由 UI Renderer 转为组件。

## ADR-010 LLM Provider 解耦

所有模型通过统一 LLM Runtime 接入，可自由切换 Provider。
