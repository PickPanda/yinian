---
name: "refactor-layering"
description: "Guides refactoring, file splitting, and layering decisions to reduce complexity without over-fragmenting code. Invoke when files are bloated, responsibilities are mixed, or abstractions need cleanup."
---

# 重构与分层

## 角色

- 这是重构入口技能，负责统筹拆分、分层和复杂度治理
- 重构时先判断职责与边界，再决定是否拆文件或抽象
- 避免为了规范而碎片化，避免为了抽象而增加理解成本
- 专题细则来自对应源文档与专题技能

## 规范来源

- 文档：`.agents/engineering.md`
- 文档：`.agents/architecture.md`
- 文档：`.agents/conventions.md`
- 文档：`skills/04-frontend-engineering-SKILL.md`
- 文档：`skills/05-component-design-SKILL.md`
- 文档：`skills/06-state-management-SKILL.md`
- 技能：`engineering-principles`
- 技能：`software-design`
- 技能：`frontend-engineering`
- 技能：`component-design`
- 技能：`state-management`

## 使用方式

- 本技能负责做重构入口判断和总纲约束
- 需要专题规则时，进一步参考上面的对应专题技能与源文档
- `.agents/` 中的文档是长期维护的规范真源，`skills/` 与 `.trae/skills/` 是 AI 适配层
