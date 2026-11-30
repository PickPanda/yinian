---
name: "component-design"
description: "Guides React component concepts, APIs, and splitting decisions. Invoke when building, naming, or refactoring components."
---

# 组件设计技能

## 来源

- 规范源文件：`skills/05-component-design-SKILL.md`
- `skills/` 中的文档是该技能的长期规范来源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 设计组件
- 拆分组件
- 重构组件
- 调整 Props 与事件接口
- 判断是否需要复用

## 使用要求

- 组件表达一个明确概念
- 一个组件只承担一个主要职责
- 按职责与变化点拆分，而不是按行数拆分
- 组件接口保持少、清晰、稳定
- UI 与复杂逻辑分离
- 复用来自稳定抽象，而不是未来假设

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `skills/*.md` 再落地实现
