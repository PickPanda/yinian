---
name: "engineering-genome"
description: "Defines the user's core engineering principles for coding and design. Invoke for any implementation, refactor, or architecture task to keep changes simple, clear, layered, and stable."
---

# 工程基因

## 角色

- 这是总入口技能，负责统筹工程原则、软件设计和架构判断
- 实现、重构、设计时先对齐工程基因，再按需下钻到专题技能
- 涉及通用取舍时优先参考 `engineering-principles`
- 涉及模块职责与接口时参考 `software-design`
- 涉及系统边界与长期演进时参考 `architecture-principles`

## 规范来源

- 文档：`.agents/engineering.md`
- 文档：`.agents/architecture.md`
- 文档：`.agents/conventions.md`
- 技能：`engineering-principles`
- 技能：`software-design`
- 技能：`architecture-principles`

## 使用方式

- 本技能负责做总入口判断和总纲约束
- 需要专题规则时，进一步参考上面的对应专题技能与源文档
- `.agents/` 中的文档是长期维护的规范真源，`skills/` 与 `.trae/skills/` 是 AI 适配层
- 默认把 `.agents/conventions.md` 视为所有编码、重构、项目创建与项目迭代的通用公约
- 如果没有更强的局部约束，必须优先遵守项目公约中的职责清晰、合理拆分、复用优先、边界稳定与单文件不超过 300 行等规则
