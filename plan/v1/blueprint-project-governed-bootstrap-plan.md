# Blueprint To Project Governed Bootstrap Plan

## 背景

当前链路已经具备两段能力：

- `Chat -> Blueprint`
- `Project / Feature` 执行运行时

但 `Blueprint -> Project` 之间仍然缺少一个关键层：

- 技术选型确认
- 架构范式约束
- UI 设计规范约束
- 项目初始化模板化

如果直接从 `Blueprint` 自由生成 `Project`，系统会出现两个问题：

1. 项目结构和技术栈不稳定，每次生成都可能“自由发挥”
2. UI、前端分层、组件使用、目录结构无法保持一致，后续 `Feature` 推进成本会越来越高

因此，`Blueprint -> Project` 之间必须引入一个显式的“确认与规范化”层。

## 目标

在 `Blueprint` 转换为 `Project` 之前，增加一段可确认、可持久化、可复用的中间链路，使系统能够：

- 先根据 `Blueprint` 产出一份技术选型与项目创建草案
- 允许用户确认或调整关键技术决策
- 将决策固化为稳定的项目初始化契约
- 按统一范式创建项目，而不是让 AI 直接自由生成目录和 UI
- 为后续 `Feature` 初始化与执行提供稳定基础

目标链路调整为：

`Chat -> Blueprint -> Project Recipe Draft -> Recipe Confirmation Chat -> Confirmed Recipe -> Project -> Features`

## 非目标

V1 不做以下事情：

- 不做任意技术栈的开放式支持
- 不做全自动多模板市场
- 不做无限制 UI 风格生成
- 不让 `Feature` 直接依赖聊天上下文
- 不在 V1 中引入复杂的交互式架构设计器

V1 只支持“少量受控模板 + 明确的规则化项目生成”。

## 核心原则

### 1. Blueprint 不是最终执行契约

`Blueprint` 解决的是“做什么”和“为什么做”，但不应该直接决定“项目具体怎么搭”。

执行前必须补一层可确认的工程决策对象。

### 2. Project 只能从稳定契约生成

`Project` 不应该直接由自由 prompt 生成，而应该从一个结构化、可验证的 `Project Recipe` 物化出来。

### 3. 技术选型必须显式化

诸如以下问题必须先确认，再建项目：

- 前端框架
- 服务端形态
- 数据存储
- 鉴权方式
- 部署形态
- UI 组件与设计系统来源
- 包管理与 monorepo 策略

### 4. UI 不能自由发挥

前端 UI 必须受统一设计系统和消费规则约束。

V1 中必须明确：

- 新项目必须遵循指定的 UI 范式，而不是自由生成
- 页面结构可以组合，但视觉语言不能随意漂移
- 项目创建必须基于明确的 design tokens、component rules、layout rules
- UI 规范应以稳定契约输出，并成为 project recipe 的一部分
- 具体的 UI 规范对象与约束模型，在后续协议阶段定义

### 5. 稳定核心，变化边缘

应将以下内容视为稳定核心：

- 协议
- project recipe
- project bootstrap 规则
- feature bootstrap 规则

将以下内容视为可变化边缘：

- Blueprint 文案
- 推荐技术方案
- 提示词
- UI 页面上的交互呈现方式

## V1 新增的中间对象

V1 建议新增一个可对话演进的中间对象，而不是直接让 `Blueprint` 变 `Project`。

### Project Recipe Boundary

作用：作为真正的项目初始化契约。

建议包含：

- `id`
- `blueprint_id`
- `status`
- `project`
- `source`
- `product_scope`
- `technical_decisions`
- `architecture_rules`
- `ui_rules`
- `repo_layout`
- `open_decisions`
- `decision_log`
- `assumptions`
- `recommended_defaults`
- `bootstrap_actions`
- `feature_bootstrap_policy`

这个对象在 V1 中会经历多个状态：

- `draft`
- `clarifying`
- `reviewing`
- `confirmed`
- `materialized`

只有 `Project Recipe` 被确认后，才允许创建 `Project`。

## 建议的领域边界

### Blueprint

负责：

- 产品定位
- MVP 范围
- feature backlog 候选
- immediate next steps

不负责：

- 最终技术选型
- 最终 repo 结构
- UI 规范定义

### Project Recipe

负责：

- 承接 Blueprint 生成第一版技术方案草案
- 记录待确认项、假设项、推荐默认项
- 在多轮对话中持续更新 recipe state
- 固化已确认的工程决策
- 约束项目初始化结构
- 提供 deterministic bootstrap 输入

### Project Bootstrap

负责：

- 根据 recipe 初始化 `.workflow`
- 初始化项目元信息
- 初始化约束文档和基础目录
- 注册 project

不负责：

- 即时创建所有业务代码
- 自由生成 UI 结构

## V1 规范化建项目的范式

V1 不能做“任意架构生成”，而应该做“受控范式生成”。

建议先固定一套主范式。

### 推荐主范式

- Monorepo 优先
- TypeScript 优先
- `apps/* + packages/*` 分层优先
- `protocol first`
- `runtime/resources/actions/queries` 分层优先
- 前端走：
  - React
  - TanStack Router
  - TanStack Query
  - token 驱动样式
  - 组件层 / 页面层 / 状态层 / 服务层分离
- 服务端走：
  - Hono
  - zod schema
  - route -> action/query -> resource

### 前端规范

项目创建时应自动写入或继承以下约束：

- 新项目必须有自己独立的 design tokens、基础组件层和页面布局层
- 优先生成 token 与组件契约，而不是复制 YINIAN 现有实现
- 页面层、组件层、状态层、服务层分离
- 不允许在 feature 执行中直接生成一套新的 design language
- 页面模板必须按 recipe 初始化，不能从 YINIAN 页面直接复制

### UI 设计规范来源

V1 的正确做法不是让新项目直接引用 YINIAN 内部实现，而是让 YINIAN 输出一套独立的 UI 规范契约，例如：

- `design_principles`
- `token_guidelines`
- `component_rules`
- `layout_guidelines`
- `interaction_rules`

Project Recipe 中必须能记录：

- `ui_system`
- `design_principles`
- `token_strategy`
- `component_strategy`
- `layout_guideline`

### 工程架构规范

Project Recipe 中必须记录并固化：

- `protocol first`
- `engine 不负责文件写入`
- `runtime 不做 AI 推理`
- `resource 负责原子读写`
- `action/query` 分离
- `feature` 作为最小执行单元

这些原则与现有 [YINIAN-Architecture.md](file:///Users/panda/Documents/Yinian/docs/YINIAN-Architecture.md) 一致。

## 建议的数据流

### Phase A：生成 Blueprint

输入：

- `chat state`

输出：

- `blueprint.json`
- `blueprint.md`

### Phase B：生成 Project Recipe Draft

输入：

- `blueprint`
- 指定范式
- 默认技术策略
- 可用模板与约束

输出：

- `project-recipe.json`
- `project-recipe.md`

内容包括：

- 推荐技术栈
- 目录结构草案
- UI 规范草案
- 默认项
- 待确认项
- 假设项

### Phase C：Recipe Confirmation Chat

用户继续通过对话确认 Project Recipe。

用户需要确认的最小集合：

- 前端框架
- 服务端框架
- 数据层
- 鉴权
- 部署目标
- 目录结构
- UI 风格与规范
- 是否使用 monorepo

系统每轮都要：

- 读取当前 recipe state
- 合并新的用户决策
- 更新 open decisions / assumptions / confirmed decisions
- 判断是否可以进入确认态

只有关键项确认完成，才能进入下一步。

### Phase D：Confirm Recipe

输入：

- project recipe
- recipe confirmation chat state

输出：

- `project-recipe.json`
- `project-recipe.md`
- `status = confirmed`

这是 V1 最重要的稳定中间产物。

### Phase E：Materialize Project

输入：

- project recipe

输出：

- `project.json`
- `.workflow/project.yaml` 或等效项目元数据
- 初始化目录
- 初始化规范文档

### Phase F：Bootstrap Features

输入：

- project recipe
- blueprint.features

输出：

- `features/<id>/feature.yaml`
- 初始 timeline / stage context

## Blueprint 到 Project 的逐步实施清单

这一节用于把 `Blueprint -> Project` 中间链路拆成可逐步交付的实施步骤。

每一步都必须明确：

- 目标
- 输入
- 输出
- 服务端改动
- Studio 改动
- 完成标准

### Step 1：让 Blueprint 可被真正审阅

目标：

- 不再只提示“蓝图已生成”
- 让用户能直接看到 blueprint 的核心内容
- 让后续 recipe draft 有明确上游输入

输入：

- `blueprint.json`
- `blueprint.md`

输出：

- Blueprint 审阅视图
- Blueprint 摘要卡片
- 明确的下一步动作入口

服务端改动：

- 保持现有 blueprint 生成接口
- 补充 blueprint 读取接口或在现有返回中直接返回核心字段

Studio 改动：

- 在对话页或 Blueprint Review 中展示：
  - project
  - positioning
  - mvp scope
  - features
  - risks
  - immediate next steps

完成标准：

- 用户生成 blueprint 后能直接判断内容是否有用
- 不再只看到 artifact 路径

### Step 2：生成 Project Recipe Draft

目标：

- 基于 blueprint 生成第一版项目初始化草案
- 明确推荐技术方案、目录结构、UI 规范草案和待确认项

输入：

- `blueprint`
- 指定范式
- 默认技术策略
- 可用模板与约束

输出：

- `project-recipe.json`
- `project-recipe.md`
- 初始 `open_decisions`
- 初始 `recommended_defaults`

服务端改动：

- 新增 `POST /blueprint/:id/project-recipe-draft`
- 新增 recipe artifact 存储能力

Studio 改动：

- Blueprint Review 中增加 `生成 Project Recipe Draft`
- 新增 Project Recipe Draft Review 视图

完成标准：

- 给定 blueprint，系统能稳定生成一份 recipe 初稿
- 初稿不是自由文本，而是结构化对象

### Step 3：进入 Recipe Confirmation Chat

目标：

- 允许用户通过自然语言逐步确认 recipe
- 让高成本工程决策通过对话达成一致

输入：

- 当前 `project recipe`
- 用户的新一轮确认输入

输出：

- 更新后的 recipe state
- 更新后的 `open_decisions`
- 新的确认状态

服务端改动：

- 新增 `POST /project-recipes/:id/chat`
- 新增 recipe chat turn 持久化
- 新增 recipe state patch 合并逻辑

Studio 改动：

- 新增 Recipe Confirmation Chat 视图
- 展示：
  - 已确认项
  - 待确认项
  - 推荐默认项
  - 当前目录结构和技术栈草案

完成标准：

- 用户可以像聊天一样调整 recipe
- 每轮对话后 recipe state 都能被稳定更新

### Step 4：确认 Project Recipe

目标：

- 在 materialize project 之前锁定 recipe
- 避免未确认的关键决策直接进入项目初始化

输入：

- `project recipe`
- recipe chat 累积状态

输出：

- `status = confirmed`
- 缺失项校验结果

服务端改动：

- 新增 `POST /project-recipes/:id/confirm`
- 校验必填字段、关键决策是否齐全

Studio 改动：

- 在 Recipe Review 中增加 `确认 Recipe`
- 对未确认项给出显式阻断提示

完成标准：

- 只有满足最小确认条件的 recipe 才能进入建项目阶段

### Step 5：Materialize Project

目标：

- 根据 confirmed recipe 生成真正的 project
- 写入元信息、目录结构和初始化规范文档

输入：

- `confirmed project recipe`

输出：

- `project.json`
- `.workflow/project.yaml` 或等效元数据
- 初始化目录结构
- 规范文档

服务端改动：

- 新增 `POST /projects/materialize-from-recipe`
- 实现 project materializer

Studio 改动：

- 在 Recipe Review 中增加 `创建项目`
- 创建成功后跳转到 project / features 工作区

完成标准：

- Project 不再是空壳
- Project 具备稳定架构和 UI 规范来源

### Step 6：Bootstrap Features

目标：

- 从 blueprint.features 初始化第一版 feature backlog
- 让项目创建后能立即进入执行阶段

输入：

- `project recipe`
- `blueprint.features`

输出：

- `features/<id>/feature.yaml`
- feature 初始状态
- 初始 timeline / context

服务端改动：

- 新增 `POST /projects/:id/bootstrap-features`
- 建立 blueprint -> recipe -> project -> feature 关联

Studio 改动：

- 创建项目后提供 `初始化 Features`
- 初始化完成后进入 Features Workspace

完成标准：

- 项目创建完成后可以直接进入 feature 推进

### 推荐实施顺序

按以下顺序逐步落地：

1. Step 1：先把 Blueprint 审阅做出来
2. Step 2：再补 Project Recipe Draft 生成
3. Step 3：再接 Recipe Confirmation Chat
4. Step 4：补 Confirm Recipe
5. Step 5：最后做 Materialize Project
6. Step 6：项目创建稳定后再接 Feature Bootstrap

不要跳过前 4 步直接做项目初始化。

## 建议新增的服务端能力

### 1. Blueprint -> Project Recipe Draft

新增接口：

- `POST /blueprint/:id/project-recipe-draft`

职责：

- 根据 Blueprint 生成 recipe 初稿
- 不直接建项目

### 2. Recipe Confirmation Chat

新增接口：

- `POST /project-recipes/:id/chat`

职责：

- 通过对话更新 recipe state
- 持久化用户确认后的技术决策
- 返回新的 open decisions 与确认状态

### 3. Confirm Project Recipe

新增接口：

- `POST /project-recipes/:id/confirm`

职责：

- 将 recipe 锁定为 confirmed
- 校验是否具备创建项目的必要字段

### 4. Materialize Project

新增接口：

- `POST /projects/materialize-from-recipe`

职责：

- 根据 recipe 初始化 project

### 5. Bootstrap Features

新增接口：

- `POST /projects/:id/bootstrap-features`

职责：

- 根据 blueprint backlog 初始化 features

## 建议新增的协议对象

建议在 `packages/protocol` 新增：

- `project/project-recipe.ts`
- `project/project-recipe-chat.ts`

### ProjectRecipe 最小字段

- `id`
- `blueprint_id`
- `status`
- `project`
- `product_scope`
- `technical_decisions`
- `architecture_rules`
- `ui_rules`
- `repo_layout`
- `open_decisions`
- `decision_log`
- `assumptions`
- `recommended_defaults`
- `feature_bootstrap_policy`
- `created_at`
- `updated_at`

### ProjectRecipeChat 最小字段

- `id`
- `recipe_id`
- `messages`
- `state_patch`
- `open_decisions`
- `next_action`
- `created_at`
- `updated_at`

## 建议新增的模块分层

### Engine

新增能力：

- `project-recipe draft agent`
- `project-recipe chat agent`

职责：

- 只做推理与草案生成
- 不直接写文件

### Workspace / Feature Runtime

新增能力：

- recipe artifact 存储
- project materialization
- feature bootstrap

职责：

- 落盘
- 注册
- 初始化目录和资源

### Studio

新增交互页或面板：

- Blueprint Review
- Project Recipe Draft Review
- Recipe Confirmation Chat
- Recipe Review
- Create Project
- Bootstrap Features

## Studio 交互建议

在当前对话区完成 Blueprint 后，后续不应立即出现“创建项目”。

正确顺序应该是：

1. `生成 Blueprint`
2. `生成 Project Recipe Draft`
3. `通过对话确认 Recipe`
4. `确认 Recipe`
5. `创建项目`
6. `初始化 Features`

### Blueprint Review

展示：

- Blueprint 摘要
- feature backlog
- MVP scope

动作：

- `继续修改 Blueprint`
- `生成 Project Recipe Draft`

### Project Recipe Draft Review

展示：

- 推荐技术栈
- 目录结构草案
- UI 规范草案
- 项目结构建议

动作：

- `继续通过对话确认`
- `接受初稿`
- `修改关键决策`

### Recipe Confirmation Chat

展示：

- 当前 recipe state
- 已确认项
- 待确认项
- 推荐默认项

动作：

- 用户继续自然语言确认
- 系统每轮更新 recipe state
- 当关键项齐全时允许 `确认 Recipe`

### Project Recipe Review

展示：

- 项目目录结构
- 包划分
- UI 系统约束
- Feature 初始化策略

动作：

- `确认并创建 Project`

## V1 实施阶段

### Phase 1：补协议

交付：

- `ProjectRecipeSchema`
- `ProjectRecipeChatSchema`

完成标准：

- recipe 与 recipe chat 都可以独立序列化、校验、持久化

### Phase 2：补 Engine 草案生成

交付：

- `runProjectRecipeDraft`
- `runProjectRecipeChatTurn`

完成标准：

- 给定 blueprint，可生成稳定 recipe 草案
- 给定 chat input，可稳定更新 recipe state
- 有 deterministic fallback

### Phase 3：补服务端 API

交付：

- 生成 project recipe draft
- recipe confirmation chat
- confirm recipe
- materialize project

完成标准：

- 接口形成完整链路

### Phase 4：补 Project Materializer

交付：

- 根据 recipe 创建 project 元信息
- 写入初始化结构
- 写入规范文档

完成标准：

- Project 不再是空壳
- Project 具备稳定技术和 UI 约束来源

### Phase 5：补 Feature Bootstrap

交付：

- 从 blueprint.features 初始化 feature backlog

完成标准：

- `.workflow/features` 可稳定落盘
- feature 与 blueprint/project 关联完整

### Phase 6：补 Studio 流程

交付：

- 从对话区进入 Blueprint Review
- 从 Blueprint Review 进入 Project Recipe Draft Review
- 从 Recipe Confirmation Chat 进入 Project 创建

完成标准：

- 用户能完整走完链路

## V1 成功标准

V1 完成后，应满足：

- `Blueprint` 之后不是直接建项目，而是先生成并确认 `Project Recipe`
- 项目创建可追溯到一份稳定的 `Project Recipe`
- 新项目遵循统一目录结构和分层规范
- UI 创建遵循稳定的 token / component / layout 契约，但不依赖 YINIAN 自身代码
- Feature backlog 从 Blueprint 稳定初始化
- 后续 Feature 执行不再依赖自由 prompt 发挥

## 建议优先级

建议按以下顺序推进：

1. 先定义 `ProjectRecipe` 与 `ProjectRecipeChat` 协议
2. 再做 `Blueprint -> Project Recipe Draft`
3. 再做 `Recipe Confirmation Chat`
4. 再做 `Recipe -> Project`
5. 最后做 `Project -> Features`

不要跳过 recipe draft 与 recipe confirmation chat，直接做 `Blueprint -> Project`。

## 对当前项目的直接意义

这一步做完后，YINIAN 的主闭环会从：

`Chat -> Blueprint -> Project -> Feature`

升级为：

`Chat -> Blueprint -> Project Recipe Draft -> Recipe Confirmation Chat -> Confirmed Recipe -> Project -> Feature`

这会让系统从“能生成方向”走向“能按范式落地执行”，也是后续稳定推进 `Feature` 与 `Run` 的真正起点。
