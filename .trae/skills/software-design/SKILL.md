---
name: "software-design"
description: "Guides module and boundary design. Invoke when defining responsibilities, interfaces, dependencies, and layering inside the system."
---

# 软件设计技能

## 来源

- 规范源文件：`.agents/architecture.md`
- 补充公约：`.agents/conventions.md`
- `.agents/` 中的文档是该技能的长期规范真源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 模块设计
- 职责划分
- 接口设计
- 依赖整理
- 分层设计

## 使用要求

- 围绕职责设计，而不是围绕文件设计
- 边界先于实现，明确输入输出依赖
- 追求高内聚、低耦合
- 分层是为了隔离变化，不是为了显得复杂
- 接口表达能力，不泄漏内部实现
- 避免上帝对象与万能模块

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `.agents/*.md` 与 `skills/` 适配层再落地实现
