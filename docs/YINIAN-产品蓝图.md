# YINIAN 产品蓝图

## 1. 产品定义

YINIAN 必须被定义为 `AI Native Workspace`。

它不要成为：

- AI Coding 工具
- Prompt 管理器
- Workflow 画布
- Agent 市场

它必须解决的问题是：

- 让一个想法进入可执行状态
- 让一个项目被持续推进而不是一次完成
- 让 AI 从回答问题进化为长期协作伙伴
- 让对话、状态、执行、记忆形成闭环

一句话定义：

> YINIAN 是一个由对话驱动、由状态承载、由 Feature 推进、由 Memory 持续进化的 AI 工作空间。

## 2. 产品北极星

YINIAN 的北极星不是“生成了多少内容”，而是“推进了多少真实工作”。

核心衡量必须围绕：

- 一个想法是否被转成 Blueprint
- 一个 Blueprint 是否被落成 Project
- 一个 Project 是否持续产生 Feature
- 一个 Feature 是否持续跨 Stage 推进
- 一次执行是否产生可复用 Artifact
- 一轮对话是否让 Workspace 变得更聪明

## 3. 核心闭环

YINIAN 的核心闭环必须稳定：

```text
Chat
-> State
-> Blueprint
-> Project
-> Feature
-> Workflow
-> Run
-> Artifact
-> Memory
-> Chat
```

这个闭环定义产品，而不是某个单点 Agent。

其中：

- `Chat` 是入口
- `State` 是理解结果
- `Blueprint` 是方向结构化
- `Project` 是长期容器
- `Feature` 是最小执行单元
- `Workflow` 是推进路径
- `Run` 是一次执行记录
- `Artifact` 是执行产物
- `Memory` 是长期演进能力

## 4. 核心对象

产品模型必须围绕 4 个核心对象展开：

### Workspace

负责长期上下文：

- Chat
- Memory
- Project Registry
- Skills

### Project

负责持续推进一个产品或主题：

- 保存目标、上下文与执行范围
- 组织多个 Feature
- 绑定一个 Workflow 策略

### Feature

Feature 必须被定义为最小执行单元，而不是“研发需求”。

它可以代表：

- 产品能力
- 技术改造
- 设计任务
- 调研事项
- 运维工作
- 文档建设

### Run

Run 是一次 Agent 执行的可追踪记录，用于连接：

- Instruction
- Stage
- Artifact
- Timeline

## 5. 产品主界面

V1 以前的产品界面必须优先服务“推进”，不要优先服务“配置”。

主界面建议固定为 4 层：

### 1. Chat Layer

用户通过自然语言表达目标、问题、变更和决策。

### 2. State Layer

系统持续沉淀并展示：

- Goal
- Constraints
- Decisions
- Risks
- Context

### 3. Execution Layer

系统围绕 Project / Feature / Stage / Run 展示当前推进状态。

### 4. Memory Layer

系统沉淀可复用知识、经验和摘要，让未来对话更短、更准、更主动。

## 6. 关键能力

YINIAN 不应该先追求“更多 Agent”，而应该先做强 6 个稳定能力：

### 1. Chat Engine

- 理解用户输入
- 输出 reply + structured state
- 持续更新状态而不是重复聊天

### 2. Blueprint Engine

- 从对话中提炼目标、边界、路线
- 生成产品蓝图和项目方向
- 作为 Project / Feature 的上游输入

### 3. Project Runtime

- 初始化项目执行空间
- 维护项目上下文
- 建立 Project 与 Feature 的关系

### 4. Feature Runtime

- 管理 Feature 生命周期
- 管理 Stage / Run / Timeline / Artifact
- 支持持续推进与回溯

### 5. Review / Planner

- 拆解任务
- 发现风险
- 给出下一步建议
- 形成可执行计划

### 6. Memory System

- 总结对话
- 压缩上下文
- 沉淀知识
- 支持 Recall
- 允许遗忘与重组

## 7. 执行阶段

Feature 的标准推进路径建议固定为：

```text
Intake -> Spec -> Plan -> Strategy -> Build -> Review -> Test -> Debug -> Done
```

规则必须明确：

- 阶段要少，但语义要稳定
- 每个阶段都要允许多次 Run
- 每次 Run 都要留下 Artifact
- Timeline 必须记录关键决策和状态变化
- AI 可以建议切换阶段，人保留最终决策权

## 8. 架构约束

为了保证产品可持续进化，架构边界不能被打破：

- Engine 只负责推理，不负责 IO
- Runtime 只负责状态，不负责 AI
- Resources 负责原子读写
- Queries 负责聚合读取
- Actions 负责业务修改
- Protocol 是唯一数据契约

这不是实现细节，而是产品稳定性的基础。

## 9. 版本路线

### V0.2

目标：先跑通 `Chat -> State`。

### V0.3

目标：跑通 `Chat -> Blueprint -> Project -> Feature`。

### V0.4

目标：让 Feature 进入可执行 Workflow。

### V0.5

目标：让 Memory 成为真正的长期能力，而不是聊天记录。

### V0.6

目标：引入多角色协作，但 Skill 必须服务推进，不要变成展示型 Agent 集市。

### V1.0

目标：形成完整 AI Workspace 闭环。

## 10. 持续进化机制

YINIAN 的产品演进必须遵守以下机制：

- 每次对话都要更新状态
- 每次推进都要留下 Artifact
- 每次复盘都要沉淀 Memory
- 每次 Memory 生效都要缩短未来协作成本
- 每次新增能力都要挂接到核心闭环，而不是成为孤立功能

持续进化的判断标准不是功能数量，而是：

- 更少重复输入
- 更强状态理解
- 更稳执行闭环
- 更高知识复用
- 更强项目连续性

## 11. 最终形态

YINIAN 最终必须成长为：

- AI Workspace
- AI Project OS
- AI Execution System

它服务的不是一次任务完成，而是一个项目、一个团队、一个知识系统的持续进化。
