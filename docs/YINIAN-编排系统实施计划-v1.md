# YINIAN 编排系统实施计划 v1

## 目标

基于现有三份设计文档：

- `YINIAN-编排系统设计草图-v1.md`
- `YINIAN-编排系统协议字段-Zod草案-v1.md`
- `YINIAN-编排系统目录与模块职责拆分-v1.md`

第一阶段实施目标不是一次性做完整编排系统，而是先打通一条最小可运行主链路：

> Main Agent 能识别当前项目主场与阶段，编排层能基于状态做基础路由，并能在最小范围内委托专业能力。

## 实施原则

### 1. 先搭骨架，再接能力

先把协议、状态、目录、路由骨架立起来，再逐步接入 Product / Engineering / Feature 等专业节点。

### 2. 不推翻现有主链路

保留当前：

- `message-turn.ts`
- `pending-action-orchestrator.ts`
- `action-executor.ts`

第一版在其上演进，不做重写式替换。

### 3. 先解决“怎么编排”，再解决“怎么做更复杂”

第一阶段重点是：

- `project_mode`
- `conversation_stage`
- `project_facts`
- `delegation_intents`

先不把所有 Agent 和所有事实一次做满。

### 4. 每个阶段都要能独立验证

每一阶段都必须有明确完成标记和验证方式，避免大包大揽。

## 范围定义

### v1 实施范围内

- 新增编排协议字段
- 补主场/阶段解析
- 补项目事实同步
- 建立 orchestration 目录骨架
- 建立最小 delegation 骨架
- 打通一条最小委托链路

### v1 暂不进入

- 完整 checkpoint 持久化
- 所有 Domain Agents 一次接完
- 导入已有项目主链路
- 完整 Feature iteration runtime 重构
- 外部 graph 框架引入

## 分阶段计划

## Phase 1：协议与状态骨架

### Phase 1 目标

先把编排系统需要的基础协议补齐，让服务端可以显式消费这些状态。

### Phase 1 主要改动

#### `packages/protocol/src/chat/`

新增：

- `project-mode.ts`
- `conversation-stage.ts`
- `project-facts.ts`
- `agent-delegation.ts`

视复杂度决定是否同步加入：

- `iteration-facts.ts`
- `agent-result.ts`

修改：

- `chat-turn.ts`
- `index.ts`

### 本阶段先落的最小字段

必须先上：

- `project_mode`
- `conversation_stage`
- `project_facts`
- `delegation_intents`

可后置：

- `iteration_facts`
- `agent_results`

### Phase 1 完成标记

- protocol 可以导出新增 schema
- server 代码可以编译通过
- 现有 chat turn 消费端不因新增字段破坏编译

### Phase 1 验证方式

- TypeScript 类型检查通过
- 相关包 build 通过

## Phase 2：模式与阶段解析骨架

### Phase 2 目标

让系统不再只依赖旧 `stage`，而是能先判断当前属于哪个主场、哪个对话阶段。

### Phase 2 主要改动

#### `apps/server/src/modules/chat/orchestration/router/`

新增：

- `resolve-project-mode.ts`
- `resolve-conversation-stage.ts`
- `resolve-next-node.ts`

#### `apps/server/src/modules/chat/message-turn.ts`

接入：

- `project_mode` 解析
- `conversation_stage` 解析

### 当前推荐最小判断规则

#### `project_mode`

- 没有真实项目：`incubation`
- 有真实项目：`iteration`
- 明确导入已有项目：`adoption`

#### `conversation_stage`

先只支持最小集合：

- `direction_exploration`
- `blueprint_design`
- `project_design`
- `project_ready`
- `project_scan`
- `feature_structuring`
- `feature_iteration`
- `import_assessment`

### Phase 2 完成标记

- `message-turn` 能稳定产出 `project_mode`
- `message-turn` 能稳定产出 `conversation_stage`
- 旧 `stage` 仍保留兼容

### Phase 2 验证方式

- 单元测试覆盖模式/阶段判断
- 典型输入 case 能得到预期结果

## Phase 3：项目事实同步骨架

### Phase 3 目标

把真实项目事实从零散分支里抽出来，形成统一同步点。

### Phase 3 主要改动

#### `apps/server/src/modules/chat/facts/`

新增：

- `project-facts.ts`
- `fact-sync.ts`

如复杂度允许再补：

- `iteration-facts.ts`

#### 接入点

- `message-turn.ts`
- `action-executor.ts`
- `pending-action-orchestrator.ts`

### 第一版优先同步的事实

- `project_exists`
- `project_source`
- `project_id`
- `project_root`
- `blueprint_id`
- `recipe_id`

### Phase 3 完成标记

- 创建项目后 `project_facts` 能稳定更新
- 生成 Blueprint / Recipe 后相关 id 能稳定回写
- 主对话不再只靠 reply 文本判断项目是否存在

### Phase 3 验证方式

- Blueprint 生成 case
- Recipe 生成 case
- Create project case

## Phase 4：委托骨架接入

### Phase 4 目标

让 Main Agent 输出的 `delegation_intents` 可以进入服务端编排层消费。

### Phase 4 主要改动

#### `apps/server/src/modules/chat/orchestration/delegation/`

新增：

- `delegation-orchestrator.ts`
- `delegation-router.ts`
- `delegation-types.ts`

#### `message-turn.ts`

在主对话结果出来后：

1. 解析 `delegation_intents`
2. 进入 delegation orchestrator
3. 决定是否真正执行

### 第一版策略

第一阶段不做复杂并行，不做完整 checkpoint。

只支持：

- 单个委托意图
- 串行执行
- 无需确认或简单确认

### Phase 4 完成标记

- `delegation_intents` 能被 server 消费
- 编排层能决定“执行 / 跳过”
- 不破坏现有 action 流程

### Phase 4 验证方式

- 构造一个带 `delegation_intents` 的 chat result
- 验证 orchestrator 能正确消费

## Phase 5：最小专业节点接入

### Phase 5 目标

先打通一条真正的“主 Agent -> 专业节点 -> 回到主链路”的最小委托闭环。

### 第一版只接 2-3 个节点

优先级建议：

1. `Product Agent`
2. `Engineering Agent`
3. `Feature Agent`

原因：

- `Product Agent` 承接项目孵化主场
- `Engineering Agent` 承接项目创建主场
- `Feature Agent` 承接项目迭代主场

### Phase 5 主要改动

#### `packages/engine/src/sub-agents/`

新增：

- `product/`
- `engineering/`
- `feature/`

#### `apps/server/src/modules/chat/agents/`

新增：

- `product-agent.ts`
- `engineering-agent.ts`
- `feature-agent.ts`

### 第一版每个 Agent 只要求做到

- 有明确输入
- 有结构化输出
- 不直接写复杂项目实体
- 先以“专业分析/建议/拆分结果”形式回传

### 建议先打通的三条链路

#### 链路 1：项目孵化

- `incubation + blueprint_design`
- Main Agent -> Product Agent

#### 链路 2：项目设计 / 创建前

- `project_design / project_ready`
- Main Agent -> Engineering Agent

#### 链路 3：项目迭代

- `iteration + feature_structuring`
- Main Agent -> Feature Agent

### Phase 5 完成标记

- 至少一条委托链路可真实运行
- 主对话能读取专业节点结果继续回复
- 不破坏现有 blueprint / create_project / create_feature 主链

### Phase 5 验证方式

- 端到端 case：
  - 一个孵化 case
  - 一个项目设计 case
  - 一个 feature 拆分 case

## Phase 6：迭代事实与项目跟踪

### Phase 6 目标

开始把“项目迭代”和“全局跟踪”从纯回复语义提升为结构化事实。

### Phase 6 主要改动

#### `packages/protocol/src/chat/`

补充：

- `iteration-facts.ts`
- `agent-result.ts`

#### `apps/server/src/modules/chat/facts/`

补充：

- `iteration-facts.ts`

#### `apps/server/src/modules/project-runtime/`

建议开始规范：

- `feature-backlog/`
- `feature-iteration/`
- `project-governance/`

### 第一版先同步的迭代事实

- `active_feature_id`
- `active_feature_stage`
- `top_blockers`
- `next_iteration_focus`

### Phase 6 完成标记

- 主对话能稳定感知当前活跃 Feature
- 主对话能输出结构化迭代重点
- 为后续 Project Agent 铺好基础

## 模块落地顺序建议

为了减少改动面，建议按下面顺序推进：

1. `packages/protocol/src/chat`
2. `apps/server/src/modules/chat/orchestration/router`
3. `apps/server/src/modules/chat/facts`
4. `apps/server/src/modules/chat/orchestration/delegation`
5. `packages/engine/src/sub-agents/product`
6. `packages/engine/src/sub-agents/engineering`
7. `packages/engine/src/sub-agents/feature`
8. `apps/server/src/modules/chat/agents/*`
9. `apps/server/src/modules/project-runtime/*`

## 每阶段验收清单

### Phase 1 验收

- 新 schema 可导出
- 编译通过

### Phase 2 验收

- 能解析 `project_mode`
- 能解析 `conversation_stage`

### Phase 3 验收

- 能同步 `project_facts`
- 创建项目链路不再只靠 reply 判断

### Phase 4 验收

- `delegation_intents` 可被 orchestrator 消费

### Phase 5 验收

- 至少一条主子 Agent 链路跑通

### Phase 6 验收

- `iteration_facts` 初步可用

## 风险与控制

### 风险 1：过早把所有动作都改成 Agent

控制：

- 第一版保留 action 体系
- 只挑 2-3 条关键链路做委托化

### 风险 2：`message-turn.ts` 继续膨胀

控制：

- 模式判断下沉到 router
- 事实同步下沉到 facts
- 委托消费下沉到 delegation

### 风险 3：状态语义重复

控制：

- `stage` 继续兼容
- 新增 `project_mode + conversation_stage`
- 明确各字段只表达一层语义

### 风险 4：子 Agent 直接侵入 runtime

控制：

- engine 只做结构化结果输出
- runtime 写入由 server 层控制

## 本轮建议先开工的最小切口

如果这一轮就要开始实现，我建议按这个最小切口启动：

1. 在 `packages/protocol/src/chat` 落 `project_mode / conversation_stage / project_facts / delegation_intents`
2. 在 `apps/server/src/modules/chat/orchestration/router` 落模式和阶段解析
3. 在 `apps/server/src/modules/chat/facts` 落 `project_facts` 同步

这三步做完后，就已经具备：

- 显式主场判断
- 显式阶段判断
- 显式项目事实

编排系统的骨架就算真正立住了。

## 总结

这版实施计划的关键不是“大而全”，而是先打通最小闭环：

- 先补协议
- 再补路由
- 再补事实
- 再接委托
- 最后逐步接入专业 Agent

这样既能保持当前系统可运行，也能把一念平滑推进到真正的主/子 Agent 编排系统。
