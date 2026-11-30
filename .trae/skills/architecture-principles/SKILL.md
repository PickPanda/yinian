---
name: "architecture-principles"
description: "Guides system-level architecture choices. Invoke when deciding module boundaries, dependency direction, stable core, and long-term evolution."
---

# 架构原则技能

## 来源

- 规范源文件：`.agents/architecture.md`
- 补充公约：`.agents/conventions.md`
- `.agents/` 中的文档是该技能的长期规范真源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 系统边界设计
- 架构演进
- 模块化拆分
- 技术选型取舍
- 稳定核心与变化边缘判断

## 使用要求

- 架构本质是管理变化
- 先设计边界，再谈技术组合
- 稳定核心，灵活边缘
- 核心逻辑不依赖底层细节
- 优先演进，不轻易重写
- 避免超出问题规模的架构复杂度

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `.agents/*.md` 与 `skills/` 适配层再落地实现
