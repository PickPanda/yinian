---
name: "engineering-principles"
description: "Applies the repository core engineering principles. Invoke when implementing, reviewing, or refactoring code to keep decisions simple, clear, and maintainable."
---

# 工程原则技能

## 来源

- 规范源文件：`.agents/engineering.md`
- 补充公约：`.agents/conventions.md`
- `.agents/` 中的文档是该技能的长期规范真源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 实现新功能
- 代码评审
- 方案取舍
- 重构与复杂度控制

## 使用要求

- 优先控制复杂度，而不是增加抽象
- 优先简单、直接、可验证的方案
- 代码首先服务于理解与修改
- 显式表达输入、输出、依赖与副作用
- 命名必须表达职责与意图
- 设计目标是未来修改成本更低

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `.agents/*.md` 与 `skills/` 适配层再落地实现
