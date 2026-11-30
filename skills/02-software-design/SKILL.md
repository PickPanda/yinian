# 软件设计原则

> AI 适配层，规范真源位于 `.agents/architecture.md`

## 角色

- 把模块职责、边界、分层和依赖方向规则映射为 Agent 可执行约束
- 遇到模块设计与文件拆分判断时，优先读取 `.agents/architecture.md`

## 规范真源

- `.agents/architecture.md`
- `.agents/conventions.md`

## 使用方式

- 需要判断模块职责、依赖方向、边界稳定性和分层合理性时使用
- 如果没有更强局部约束，默认同时遵守 `.agents/conventions.md`
