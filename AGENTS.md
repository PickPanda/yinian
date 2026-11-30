# AGENTS.md

当前仓库默认遵守 `.agents/` 下的规范真源：

- `.agents/conventions.md`

## First Read

- `.agents/engineering.md`
- `.agents/architecture.md`
- `.agents/conventions.md`
- `.agents/testing.md`
- `.agents/security.md`
- `.agents/review.md`

## Hard Rules

- 职责清晰：目录、模块、文件都必须表达明确职责，禁止把不同层的责任混在一起
- 合理拆分：文件过长、职责混杂或条件分支堆积时必须拆分，默认单文件不超过 300 行
- 复用优先：通用能力应下沉到稳定共享层，避免复制粘贴式实现
- 边界明确：协议、领域、应用、基础设施等边界要可见，依赖方向必须稳定
- 最小可演进：先生成最小但真实可运行的骨架，避免过度设计和一次性堆复杂度

## Editing Rules

- 修改前先判断所属层级、模块边界与依赖方向
- 文件接近 300 行或职责混杂时优先拆分，而不是继续堆叠
- 优先复用已有稳定能力，不为省事复制粘贴实现
- 没有更强局部约束时，默认以 `.agents/conventions.md` 作为编码、重构、评审与项目迭代的共同基线
