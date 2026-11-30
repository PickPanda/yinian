---
name: "frontend-engineering"
description: "Guides frontend structure and delivery. Invoke for page structure, frontend layering, hooks/services separation, and UI flow organization."
---

# 前端工程技能

## 来源

- 规范源文件：`skills/04-frontend-engineering-SKILL.md`
- `skills/` 中的文档是该技能的长期规范来源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 页面实现
- 前端目录组织
- 前端分层
- 页面编排
- React 交付结构整理

## 使用要求

- 页面负责组合与编排，组件负责表达与交互
- 遵循 `Page -> Component -> Hook -> Service -> API` 分层
- 结构应表达职责，而不是纯按文件类型堆放
- 状态遵循最小作用域
- 数据流保持单向可预测
- 错误处理、依赖控制和性能优化都要克制

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `skills/*.md` 再落地实现
