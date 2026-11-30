---
name: "typescript-design"
description: "Guides TypeScript type boundaries and constraints. Invoke when designing public types, DTOs, unions, validation, and refactor-safe contracts."
---

# TypeScript 设计技能

## 来源

- 规范源文件：`skills/07-typescript-design-SKILL.md`
- `skills/` 中的文档是该技能的长期规范来源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 定义公共类型
- 设计 DTO
- 收紧 `any`
- 类型重构
- 边界建模

## 使用要求

- 类型就是设计，不是事后补充
- 关键边界优先显式类型
- 让错误状态无法表达
- 类型命名表达真实领域含义
- 保持类型简单，避免炫技型泛型
- 外部数据先校验再进入可信类型

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `skills/*.md` 再落地实现
