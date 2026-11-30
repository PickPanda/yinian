# YINIAN 编排系统设计草图 v1

## 背景

一念当前已经具备一条可用主链路：

- `主对话`
- `Blueprint / Recipe`
- `Project 创建`
- `Feature 创建`

但这条链路的系统语义还不够完整。

当前结构更接近：

- 主对话负责理解和建议
- action orchestrator 负责确认与放行
- action executor 负责执行动作

这套能力已经能工作，但还没有真正长成“一念自己的编排系统”。

当前最需要补齐的不是更多零散动作，而是一个稳定的总设计：

> 以 Main Agent 为中心、以项目状态为核心、以专业 Agent 为执行节点，持续推进项目从孵化到迭代。

## 设计目标

这版设计草图要回答五个问题：

1. Main Agent 和 Sub Agent 分别负责什么
2. 编排层应该围绕什么来路由
3. 一念的主场究竟覆盖哪些阶段
4. 现有能力如何平滑接入，而不是推翻重来
5. 后续如何从“对话驱动”演进到“项目全生命周期驱动”

## 一念的主场

一念不是只服务“从 0 到 1 的项目孵化”，也不是只服务“已有项目的执行推进”。

一念有三个同等重要的主场：

### 1. 项目孵化

当用户还没有真实项目时，一念负责：

- 通过对话沉淀方向
- 理清目标与边界
- 发起圆桌讨论
- 形成 Blueprint / MVP
- 进入架构与技术收敛
- 最终创建真实项目

### 2. 项目迭代

当真实项目已经存在时，一念负责：

- 读取项目现状
- 拆分 Feature
- 判断 Feature 是否过大
- 推进 Feature 生命周期
- 跟踪项目整体迭代情况
- 把项目逐步推进到可上线状态

### 3. 项目接管

当用户导入已有项目时，一念负责：

- 识别项目结构和当前现状
- 建立项目摘要与 backlog
- 找出最值得推进的 Feature
- 接管后续迭代和管理

所以，一念的总目标不是“完成一次对话”，而是：

> 围绕项目全生命周期持续推进。

## 核心原则

这版编排系统遵守以下原则：

### 1. 用户只面对 Main Agent

用户只和一念主对话交互，不直接面对多个专业 Agent。

### 2. Graph 管流程，Agent 管专业判断

流程路由、确认、中断、恢复属于编排层职责。  
产品、架构、工程、Feature、项目治理这些专业判断，交给对应 Agent。

### 3. 状态优先于 prompt 记忆

重要阶段、项目事实、迭代事实必须显式结构化，不能只依赖 prompt 和记忆推断。

### 4. 项目事实与对话状态分离

项目是否存在、项目是否导入、当前活跃 Feature、当前阻塞点，这些都是真实系统事实，不应混在纯聊天语义里。

### 5. 最小可演进

第一版在现有 `message-turn / pending-action-orchestrator / action-executor` 基础上演进，不推翻现有能力。

## 总体结构

```text
Human
  -> Main Agent
      -> Orchestrator
          -> Domain Agents
          -> Project Runtime
      -> Main Agent
  -> Human
```

### Main Agent

Main Agent 是唯一主入口，负责：

- 理解用户真实意图
- 维护长期上下文
- 判断当前属于哪个项目主场
- 判断当前最值得推进的点
- 决定是否委托专业 Agent
- 汇总执行结果并继续对话
- 跟踪项目全局推进状态

Main Agent 不直接承载所有专业能力。

### Orchestrator

Orchestrator 是系统流程调度器，负责：

- 根据状态决定下一节点
- 判断是否调用子 Agent
- 判断是否需要用户确认
- 管理 pending action
- 支持 interrupt / resume
- 回写状态、产物和事实

### Domain Agents

Domain Agents 是专业执行节点，负责特定领域任务。

### Project Runtime

Project Runtime 负责沉淀真实产物与真实事实，例如：

- Blueprint
- Recipe
- Project
- Feature backlog
- Feature stage
- iteration facts

## 借鉴来源

### 借鉴 LangGraph

吸收这些思想：

- 显式状态图
- 节点化执行
- 条件路由
- interrupt / resume
- checkpoint

不直接照搬整套框架 runtime。

### 借鉴 CrewAI

吸收这些思想：

- 专业 Agent 明确分工
- 角色边界清楚
- 由主控统一调度，而不是所有角色同时对外

### 借鉴 AutoGen

吸收这些思想：

- supervisor + 多 Agent 协作
- roundtable 式受控讨论

不直接照搬 Agent 间长回合自由聊天。

## 项目模式与阶段模型

第一版不再只依赖单一 `stage` 表达所有事情，而是拆成两层：

### 1. `project_mode`

表达当前主场：

- `incubation`
- `iteration`
- `adoption`

### 2. `conversation_stage`

表达当前场景内的推进阶段：

#### `incubation` 下的阶段

- `direction_exploration`
- `roundtable_discussion`
- `blueprint_design`
- `project_design`
- `project_ready`

#### `iteration` 下的阶段

- `project_scan`
- `feature_structuring`
- `feature_iteration`
- `release_preparation`

#### `adoption` 下的阶段

- `import_assessment`
- `project_scan`
- `feature_structuring`
- `feature_iteration`

## 状态模型

这版建议补充三组结构化状态。

### 1. `project_facts`

表达真实项目事实：

- `project_exists`
- `project_source: "new" | "imported"`
- `project_id`
- `project_root`
- `blueprint_id`
- `recipe_id`

### 2. `iteration_facts`

表达项目迭代事实：

- `active_feature_id`
- `active_feature_stage`
- `top_blockers`
- `next_iteration_focus`
- `release_readiness`

### 3. `delegation_intents`

表达 Main Agent 对专业节点的委托意图：

- `agent`
- `goal`
- `reason`
- `input_scope`
- `expected_outputs`
- `confirm_required`
- `payload`

## Domain Agents 设计

### 1. Product Agent

负责：

- 用户、场景、问题、价值
- MVP 边界
- Blueprint 收敛

不负责：

- 技术落地细节
- 项目代码结构扫描

### 2. Roundtable Agent

负责：

- 多角色观点碰撞
- 受控圆桌讨论
- 补充不同视角

不负责：

- 主流程总控
- 真实项目落地

### 3. Architecture Agent

负责：

- 架构边界
- 模块划分
- 依赖方向
- repo layout 设计

不负责：

- Feature 生命周期编排

### 4. Engineering Agent

负责：

- 技术选型
- Project 创建
- 工程落地路径
- 真实实现推进

不负责：

- 产品边界判断

### 5. Feature Agent

负责：

- 读取项目现状
- 拆分 Feature
- 判断 Feature 是否过大
- 判断是新建还是继续迭代
- 推进 Feature 生命周期

这是项目迭代主场中的关键 Agent。

### 6. Project Agent

负责：

- 导入已有项目
- 项目扫描
- backlog 建立
- 项目级全局跟踪
- 迭代治理

这是“项目接管”场景中的关键 Agent。

## 节点类型

一念编排系统的节点建议分三类：

### 1. Conversation Node

负责：

- 理解本轮输入
- 更新目标与上下文
- 识别阶段变化

### 2. Decision Node

负责：

- 判断当前是否需要委托
- 决定下一步流向
- 判断是否需要用户确认

### 3. Execution Node

负责：

- 调用专业 Agent
- 调用已有 runtime 能力
- 回写结果、产物和状态

## 路由规则

### `incubation`

默认优先：

- `Product Agent`

按需补充：

- `Roundtable Agent`
- `Architecture Agent`

### `project_design`

默认优先：

- `Architecture Agent`
- `Engineering Agent`

### `iteration`

默认优先：

- `Feature Agent`
- `Engineering Agent`

全局跟踪：

- `Project Agent`

### `adoption`

默认优先：

- `Project Agent`
- `Feature Agent`

按需补充：

- `Architecture Agent`
- `Engineering Agent`

## Main Agent 与 Sub Agent 的调用方式

Main Agent 不直接说“我要调用哪个 Agent”，而是输出委托意图，由编排层决定是否执行。

示意结构：

```ts
delegation_intents: [
  {
    agent: "feature",
    goal: "把当前需求拆成可执行 feature，并判断是新建还是继续迭代",
    reason: "当前项目已存在，用户目标已明确，需要进入 feature 迭代",
    input_scope: "project_runtime",
    expected_outputs: [
      "feature_candidates",
      "size_assessment",
      "iteration_recommendation"
    ],
    confirm_required: false
  }
]
```

执行结果再统一返回给 Main Agent：

```ts
agent_result: {
  agent: "feature",
  summary: "...",
  outputs: {...},
  state_patch: {...},
  artifacts: [...]
}
```

然后 Main Agent 再统一对用户表达。

## 与现有能力的映射

这版不是重写，而是在现有结构之上演进。

### 当前已有的核心能力

- `message-turn.ts`：主对话入口
- `pending-action-orchestrator.ts`：确认与放行雏形
- `action-executor.ts`：执行器雏形
- Blueprint / Recipe / Roundtable / Create Project / Create Feature：已有 runtime 能力

### v1 的演进方式

1. 保留现有 `action` 体系
2. 补充 `project_mode`
3. 补充 `conversation_stage`
4. 补充 `project_facts`
5. 补充 `iteration_facts`
6. 补充 `delegation_intents`
7. 把现有 executor 逐步升格成专业节点执行器

## 目录草图

```text
apps/server/src/modules/chat/
  message-turn.ts
  actions/
  delegation/
    delegation-orchestrator.ts
    delegation-router.ts
    delegation-types.ts
  agents/
    product-agent.ts
    roundtable-agent.ts
    architecture-agent.ts
    engineering-agent.ts
    feature-agent.ts
    project-agent.ts
```

```text
packages/protocol/src/chat/
  chat-turn.ts
  agent-delegation.ts
  project-facts.ts
  iteration-facts.ts
```

```text
packages/engine/src/
  chat/
  sub-agents/
    product/
    roundtable/
    architecture/
    engineering/
    feature/
    project/
```

## 推荐演进顺序

### Phase 1

- 定义状态模型
- 保留现有 action 编排
- 增加 delegation intent

### Phase 2

- 接入 `Product / Engineering / Feature`
- 打通 `项目孵化 -> 项目创建 -> 项目迭代`

### Phase 3

- 接入 `Project Agent`
- 支持导入已有项目与项目扫描

### Phase 4

- 接入 `Roundtable / Architecture`
- 完善多 Agent 协作与上线推进

## 这版 v1 不做什么

为了控制复杂度，v1 暂不做这些事情：

- 不引入完整外部 graph 框架
- 不做开放式 Agent 间长回合自由聊天
- 不做过重的事件总线系统
- 不把所有动作立刻都改造成 Agent
- 不在第一版引入过多角色类型

## 总结

这版草图的核心，不是把一念做成“很多 Agent 的集合”，而是把它做成：

> Main Agent 持续对外，Orchestrator 按项目状态路由，Domain Agents 负责专业执行，Project Runtime 沉淀真实项目事实。

这样，一念才能真正同时覆盖：

- 聊项目、孵化项目
- 创建真实项目
- 迭代已有项目
- 导入项目并继续推进

并最终围绕“项目全生命周期”形成自己的编排系统。
