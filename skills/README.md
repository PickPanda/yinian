# Skills 目录说明

本目录是 AI 适配层目录。

目标：

- 沉淀个人编码信条与工程基因
- 为架构、前端、组件、状态、类型、API 设计提供参考
- 作为 `.trae/skills/` 真实 SKILL 的适配来源
- 保持“规范真源”与“可执行技能层”分离

核心工程基因：

- 简单而不简陋
- 清晰而不冗余
- 抽象而不过度
- 拆分而不碎片
- 灵活而不混乱
- 稳定而不保守

## 分组

### 1. 总纲

- `01-engineering-principles-SKILL.md`

说明：

适配 `.agents/engineering.md`，把工程原则映射为 AI 可执行入口。

### 2. 设计与架构

- `02-software-design-SKILL.md`
- `03-architecture-principles-SKILL.md`

说明：

适配 `.agents/architecture.md` 与 `.agents/conventions.md`，把模块设计和系统架构规则映射为 AI 可执行入口。

### 3. 前端工程

- `04-frontend-engineering-SKILL.md`
- `05-component-design-SKILL.md`
- `06-state-management-SKILL.md`

说明：

聚焦页面与组件分层、前端目录组织、组件职责、状态边界、数据流和可维护性。

### 4. 类型与接口

- `07-typescript-design-SKILL.md`
- `08-api-design-SKILL.md`

说明：

聚焦 TypeScript 类型设计、运行时校验、API 契约、服务封装、错误处理和数据转换。

### 5. 项目公约

- `09-project-convention/SKILL.md`

说明：

适配 `.agents/conventions.md`，把项目公约映射为 AI 可执行入口。

## 真实 SKILL 映射

### 专题 SKILL

- `.trae/skills/engineering-principles/SKILL.md`
- `.trae/skills/software-design/SKILL.md`
- `.trae/skills/architecture-principles/SKILL.md`
- `.trae/skills/frontend-engineering/SKILL.md`
- `.trae/skills/component-design/SKILL.md`
- `.trae/skills/state-management/SKILL.md`
- `.trae/skills/typescript-design/SKILL.md`
- `.trae/skills/api-design/SKILL.md`

### 聚合入口 SKILL

- `.trae/skills/engineering-genome/SKILL.md`
- `.trae/skills/frontend-delivery/SKILL.md`
- `.trae/skills/service-contracts/SKILL.md`
- `.trae/skills/refactor-layering/SKILL.md`

## 维护原则

- `.agents/` 是规范真源，负责沉淀完整原则与长期说明
- `skills/` 是 AI 适配层，负责把规范真源映射为 Agent 可执行入口
- `.trae/skills/` 是真实 SKILL，负责让 AI 可识别、可执行、可触发
- 新增或调整规则时，优先修改 `.agents/` 中的真源文档
- 再同步更新 `skills/` 与对应 `.trae/skills/<skill-name>/SKILL.md`
- 聚合入口 SKILL 只做入口与路由，不再维护一套重复规范
- 项目级公约应优先沉淀在 `.agents/conventions.md`，再同步到项目生成链和 Agent 入口
