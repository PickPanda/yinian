---
name: "state-management"
description: "Guides state ownership and scope decisions. Invoke when designing local, feature, global, client, or server state flows."
---

# 状态管理技能

## 来源

- 规范源文件：`skills/06-state-management-SKILL.md`
- `skills/` 中的文档是该技能的长期规范来源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 设计状态结构
- 判断状态归属
- 调整 store
- 减少重复状态
- 梳理状态流

## 使用要求

- 任何状态都要先确定 owner
- 最小化状态数量与作用域
- 保持唯一事实来源
- 区分 UI / Client / Server State
- 更新路径必须可追踪且可预测
- 谨慎使用全局状态

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `skills/*.md` 再落地实现
