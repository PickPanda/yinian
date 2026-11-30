# YINIAN 编排系统目录与模块职责拆分 v1

## 背景

`YINIAN-编排系统设计草图-v1.md` 已经定义了总体结构：

- Main Agent
- Orchestrator
- Domain Agents
- Project Runtime

`YINIAN-编排系统协议字段-Zod草案-v1.md` 进一步补充了：

- `project_mode`
- `conversation_stage`
- `project_facts`
- `iteration_facts`
- `delegation_intents`

接下来要回答的问题是：

> 这些语义应该分别落在哪些目录、模块和文件里，才能保持高内聚、低耦合，并复用现有代码。

这份文档只讨论目录与模块职责，不直接讨论具体实现细节。

## 设计目标

第一版目录拆分要做到四件事：

1. 不推翻现有 `apps/server/src/modules/chat` 主链路
2. 把“主对话 / 编排 / 专业执行 / 项目运行时”四层边界拉开
3. 让后续新增 Agent 和新增节点有明确落点
4. 避免继续把所有复杂度堆回 `message-turn.ts` 和 `pending-action-orchestrator.ts`

## 顶层分层

推荐把编排系统分成四层：

### 1. Conversation Layer

职责：

- 主对话入口
- prompt 组装
- LLM 推理
- 会话级状态合并

这一层只负责“理解与生成主对话结果”。

### 2. Orchestration Layer

职责：

- 基于状态做路由
- 判断是否委托
- 管理 pending / confirm / interrupt / resume
- 组织节点执行顺序

这一层只负责“流程调度”。

### 3. Domain Execution Layer

职责：

- 承载 Product / Roundtable / Architecture / Engineering / Feature / Project 这些专业能力入口

这一层只负责“专业任务执行”。

### 4. Runtime Layer

职责：

- 真正读写 Blueprint / Recipe / Project / Feature / Workspace 等实体
- 沉淀真实项目事实

这一层只负责“真实系统事实和产物”。

## 推荐目录结构

### 一、`packages/protocol`

职责：

- 定义编排协议
- 定义 chat 结果结构
- 定义委托协议和事实协议

推荐结构：

```text
packages/protocol/src/chat/
  chat.ts
  chat-turn.ts
  stage.ts
  state-patch.ts

  project-mode.ts
  conversation-stage.ts
  project-facts.ts
  iteration-facts.ts
  agent-delegation.ts
  agent-result.ts

  index.ts
```

各文件职责：

- `project-mode.ts`
  只定义 `project_mode`
- `conversation-stage.ts`
  只定义 `conversation_stage`
- `project-facts.ts`
  只定义真实项目事实结构
- `iteration-facts.ts`
  只定义迭代事实结构
- `agent-delegation.ts`
  只定义委托协议
- `agent-result.ts`
  只定义子 Agent 回传结构
- `chat-turn.ts`
  汇总现有 chat turn schema，并拼入新增字段

硬边界：

- protocol 不依赖 server 实现
- protocol 不依赖 engine prompt

## 二、`packages/engine`

职责：

- 承载 LLM agent 执行逻辑
- 承载各专业 Agent prompt 与解析
- 不承载业务路由

推荐结构：

```text
packages/engine/src/
  chat/
    agent.ts
    prompt.ts
    parser/
    stage/
    delegation/
      planner.ts
      types.ts
      index.ts

  sub-agents/
    product/
      agent.ts
      prompt.ts
      parser.ts
      index.ts
    roundtable/
      agent.ts
      prompt.ts
      parser.ts
      index.ts
    architecture/
      agent.ts
      prompt.ts
      parser.ts
      index.ts
    engineering/
      agent.ts
      prompt.ts
      parser.ts
      index.ts
    feature/
      agent.ts
      prompt.ts
      parser.ts
      index.ts
    project/
      agent.ts
      prompt.ts
      parser.ts
      index.ts
```

各目录职责：

- `chat/`
  Main Agent 的 LLM 能力，只产出主对话层结果
- `chat/delegation/`
  Main Agent 输出委托意图相关的内部类型和规划逻辑
- `sub-agents/*`
  各专业 Agent 的 prompt、解析和执行入口

硬边界：

- engine 不做项目路由决策
- engine 不直接写项目实体
- engine 只做“给它输入上下文，它返回结构化结果”

## 三、`apps/server/src/modules/chat`

这是第一版最关键的落点。

当前已有：

```text
apps/server/src/modules/chat/
  message-turn.ts
  actions/
  prompt/
  persona/
  response/
  session/
  summary-view/
```

推荐演进后的结构：

```text
apps/server/src/modules/chat/
  message-turn.ts

  prompt/
  response/
  session/
  summary-view/

  actions/
    action-executor.ts
    action-policy.ts
    action-ranking.ts
    action-types.ts
    confirmation.ts
    pending-action-orchestrator.ts

  orchestration/
    router/
      resolve-project-mode.ts
      resolve-conversation-stage.ts
      resolve-next-node.ts
    delegation/
      delegation-orchestrator.ts
      delegation-router.ts
      delegation-state.ts
      delegation-types.ts
    checkpoints/
      checkpoint-store.ts
      resume-decision.ts
    index.ts

  agents/
    product-agent.ts
    roundtable-agent.ts
    architecture-agent.ts
    engineering-agent.ts
    feature-agent.ts
    project-agent.ts

  facts/
    project-facts.ts
    iteration-facts.ts
    fact-sync.ts
```

### `message-turn.ts`

职责：

- 主对话的总入口
- 串起：读取 session -> 调 Main Agent -> 合并状态 -> 交给 orchestrator

不负责：

- 写复杂 routing 分支
- 承载各专业 Agent 调用细节
- 承载项目实体更新细节

目标：

- `message-turn.ts` 保持在“总装配”层

### `actions/`

职责：

- 继续承接当前动作体系
- 负责与现有 `next_action / recommended_actions / pending_action` 保持兼容

边界：

- `actions/` 先不删除
- 第一版把它看成旧编排层的兼容壳

后续演进：

- `action-executor.ts` 逐步收窄成“兼容已有动作入口”
- 新的专业节点执行逐步迁入 `orchestration/delegation` + `agents/`

### `orchestration/router/`

职责：

- 基于当前状态解析 `project_mode`
- 基于当前场景解析 `conversation_stage`
- 计算下一步应该进入哪个节点

建议文件：

- `resolve-project-mode.ts`
- `resolve-conversation-stage.ts`
- `resolve-next-node.ts`

硬边界：

- router 不调用 LLM
- router 不直接执行专业 Agent

### `orchestration/delegation/`

职责：

- 消费 `delegation_intents`
- 决定是否放行
- 决定串行/并行执行顺序
- 把执行结果收回并回写 state

建议文件：

- `delegation-orchestrator.ts`
- `delegation-router.ts`
- `delegation-state.ts`
- `delegation-types.ts`

### `orchestration/checkpoints/`

职责：

- 管理 interrupt / resume
- 管理需要用户确认的中间态

第一版如果不做完整 checkpoint 存储，也建议先预留目录。

### `agents/`

职责：

- 服务端专业 Agent 适配层
- 负责把 server runtime 上下文转换为 engine/sub-agent 可消费输入

建议每个 Agent 只有一个公开入口文件：

- `product-agent.ts`
- `roundtable-agent.ts`
- `architecture-agent.ts`
- `engineering-agent.ts`
- `feature-agent.ts`
- `project-agent.ts`

每个文件只做三件事：

1. 组装输入
2. 调 engine/sub-agent
3. 映射输出到 server 可消费结构

不在这里写复杂业务路由。

### `facts/`

职责：

- 维护 `project_facts`
- 维护 `iteration_facts`
- 把 Project Runtime 的真实事实同步回 chat state

建议文件：

- `project-facts.ts`
- `iteration-facts.ts`
- `fact-sync.ts`

这层的意义是：

不要让 `message-turn.ts` 或 `action-executor.ts` 直接到处拼状态字段。

## 四、`apps/server/src/modules/project-runtime`

如果一念要把“项目迭代”和“导入项目”作为长期主场，项目运行时必须继续下沉出稳定目录。

推荐新增或规范化的目录：

```text
apps/server/src/modules/project-runtime/
  import-project/
    index.ts
    scan-project.ts
    build-project-summary.ts

  feature-backlog/
    index.ts
    build-feature-candidates.ts
    normalize-feature-scope.ts
    assess-feature-size.ts

  feature-iteration/
    index.ts
    resolve-active-feature.ts
    build-iteration-summary.ts
    sync-feature-stage.ts

  project-governance/
    index.ts
    build-project-progress.ts
    compute-release-readiness.ts
```

各目录职责：

- `import-project/`
  导入已有项目、建立初始项目摘要
- `feature-backlog/`
  负责 Feature 拆分与粒度治理
- `feature-iteration/`
  负责迭代推进事实
- `project-governance/`
  负责项目全局进度与上线 readiness

硬边界：

- project runtime 不依赖 prompt
- project runtime 不依赖主对话回复格式

## 五、推荐的依赖方向

正确依赖方向建议是：

```text
protocol
  <- engine
  <- server/chat/orchestration
  <- server/project-runtime

engine
  <- server/agents

project-runtime
  <- server/agents
  <- server/orchestration

message-turn
  -> orchestration
  -> actions (兼容层)
  -> response
```

更直白一点：

- `protocol` 最底层，只定义契约
- `engine` 负责 LLM 能力
- `project-runtime` 负责实体事实
- `server/chat/orchestration` 负责把二者编排起来
- `message-turn` 只做入口组装

## 六、第一版模块职责表

| 模块 | 负责什么 | 不负责什么 |
| --- | --- | --- |
| `message-turn.ts` | 主入口、总装配、主对话链路 | 复杂路由、专业 Agent 细节 |
| `actions/` | 现有动作体系兼容 | 新编排系统主心智 |
| `orchestration/router/` | 判模式、判阶段、判下一节点 | 调 LLM、写实体 |
| `orchestration/delegation/` | 委托放行、执行顺序、结果回收 | prompt 生成 |
| `agents/` | 调专业 Agent，做输入输出映射 | 业务总控 |
| `facts/` | 同步项目事实与迭代事实 | 直接生成回复 |
| `project-runtime/` | 项目/Feature/迭代真实事实 | 主对话判断 |
| `packages/engine/chat` | Main Agent LLM 能力 | 项目实体写入 |
| `packages/engine/sub-agents/*` | 专业 Agent LLM 能力 | 系统路由 |
| `packages/protocol/chat` | 协议与结构定义 | 业务实现 |

## 七、第一版不建议怎么拆

### 1. 不要把所有事情都拆进 `agents/`

`agents/` 不是万能目录。  
路由、状态判断、项目事实同步，应该留在 orchestration 和 facts 层。

### 2. 不要让 `message-turn.ts` 继续膨胀

它只能是主入口，不能继续堆叠：

- 模式判断
- 阶段判断
- 节点路由
- 专业 Agent 调用
- 项目事实写回

### 3. 不要把 `project_facts` 和 `iteration_facts` 直接散落在 action executor 各处分支里

否则后面很快又会回到“哪里都能改状态”的混乱结构。

### 4. 不要让 `engine/sub-agents/*` 直接依赖 server runtime

这会破坏边界，后续很难测试和复用。

## 八、推荐演进顺序

### Phase 1

- 在 `packages/protocol` 加新增协议文件
- 在 `apps/server/src/modules/chat/orchestration/router` 补模式/阶段解析
- 在 `apps/server/src/modules/chat/facts` 补事实同步

### Phase 2

- 在 `packages/engine/src/sub-agents/` 建立 `product / engineering / feature`
- 在 `apps/server/src/modules/chat/agents/` 建服务端适配层

### Phase 3

- 把 `delegation-orchestrator` 接进 `message-turn.ts`
- 让 `pending-action-orchestrator` 退到兼容层角色

### Phase 4

- 扩展 `project-runtime/import-project`
- 扩展 `project-runtime/feature-iteration`
- 接通 `project-agent` 和导入项目主链路

## 总结

这版目录与模块职责拆分的核心，不是为了“多建几个目录”，而是为了把一念的编排系统明确拆成四层：

- 对话理解层
- 编排路由层
- 专业执行层
- 项目运行时层

只有这四层边界清楚，后续 Main Agent、Sub Agent、项目状态、Feature 迭代和导入项目能力，才不会再次混成一个大文件或一个万能模块。
