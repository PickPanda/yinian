---
name: "api-design"
description: "Guides API contracts, service layering, DTO transforms, and error handling. Invoke when building routes, clients, service methods, or request boundaries."
---

# API 与服务设计技能

## 来源

- 规范源文件：`skills/08-api-design-SKILL.md`
- `skills/` 中的文档是该技能的长期规范来源
- 当技能内容与源文档需要取舍时，以源文档为准

## 何时调用

- 新增 API
- 设计 Service
- 封装请求客户端
- 定义 DTO
- 统一错误处理

## 使用要求

- API 是契约，不只是请求地址
- 业务与通信细节必须分离
- Service 负责组合调用与数据转换
- 外部数据与内部模型按需分层
- 错误处理统一，不散落在页面与调用点
- 请求层集中处理 Header、Token、Timeout、Retry 等基础能力

## 输出要求

- 输出方案时优先保持简单、清晰、边界明确
- 如果实现与源文档存在冲突，应回到源文档重新对齐
- 需要进一步细化时，先阅读对应 `skills/*.md` 再落地实现
