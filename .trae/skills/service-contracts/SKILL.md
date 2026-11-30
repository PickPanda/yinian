---
name: "service-contracts"
description: "Defines backend/API/service/type contract rules for stable interfaces and explicit boundaries. Invoke for server routes, API clients, DTOs, validation, and service-layer design."
---

# 服务与契约规范

## 角色

- 这是服务边界入口技能，负责统筹类型边界与 API / Service 契约
- 类型、联合、DTO、校验边界优先参考 `typescript-design`
- API、Service、错误处理和数据转换优先参考 `api-design`

## 规范来源

- 文档：`skills/07-typescript-design-SKILL.md`
- 文档：`skills/08-api-design-SKILL.md`
- 技能：`typescript-design`
- 技能：`api-design`

## 使用方式

- 本技能负责做服务边界入口判断和总纲约束
- 需要专题规则时，进一步参考上面的对应专题技能与源文档
- `skills/` 中的文档是长期维护的规范源，`.trae/skills/` 是可识别执行层
