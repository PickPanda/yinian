# YINIAN 编排系统设计 V2

## 1. 设计目标

YINIAN V2 的目标非常明确：

### 入口 A：从想法到项目落地

```text
自然对话
→ 需求收敛
→ Blueprint / MVP
→ 技术与项目设计
→ 创建真实 Project
→ 拆分 Feature
→ 持续 Feature 迭代
→ 可运行 / 可发布
```

### 入口 B：直接导入已有项目

```text
导入 Repo
→ 项目扫描
→ 建立 Project Snapshot
→ 建立 Feature Backlog
→ 持续 Feature 迭代
→ 可运行 / 可发布
```

两条入口最终汇聚到同一个核心：

```text
Project
↓
Feature Backlog
↓
Feature Iteration
↓
Execution
↓
Verification
↓
Project Update
```

YINIAN 的核心不是一次性完成一场对话，而是围绕 Project 的长期状态持续推进。

---

## 2. V2 核心定位

YINIAN 是一个：

> **以 Project 为长期状态、以 Feature 为演进单元、由 Main Agent 持续理解用户意图，并通过短生命周期专业 Agent 与 Coding Runtime 自主推进软件项目的编排系统。**

它不应该成为：

- 一个越来越复杂的 Action Orchestrator
- 一个巨大 Prompt 驱动的超级 Agent
- 一个依赖超长 Chat History 才能持续工作的系统
- 一个把所有业务能力都包装成 request_action 的执行框架

而应该是：

```text
自然语言
   │
   ▼
Main Agent
   │
   ├─ Design Agent
   ├─ Project Agent
   └─ Feature Agent
          │
          ▼
   Thin Orchestrator
          │
          ▼
   Project Runtime
          │
          ├─ Project
          ├─ Feature
          └─ Execution
                 │
                 ▼
          Coding Runtime
                 │
                 ▼
              Verify
                 │
                 └────→ Project
```

---

## 3. V2 核心设计原则

### 3.1 User only talks to Main Agent

用户只面对 Main Agent。

用户不需要知道：

- Product Agent
- Feature Agent
- Project Agent
- Orchestrator
- Action
- Stage
- Context
- Tool

这些都是系统内部能力。

用户体验必须保持自然连续。

---

### 3.2 Project is the long-lived source of truth

Project 是项目生命周期中的长期事实源。

项目创建完成后，后续所有 Feature、Execution、Decision、Release 都围绕 Project 进行。

Blueprint / Recipe 属于 Project 的来源设计产物，而不是后续所有迭代都必须重复参与的核心运行状态。

---

### 3.3 Feature is the unit of product evolution

Feature 是产品持续演进的核心单位。

用户的新需求最终应被判断为：

```text
CREATE
UPDATE
DELETE
SPLIT
MERGE
CONTINUE
NO_CHANGE
```

然后进入统一 Feature Loop。

---

### 3.4 Agent decides, Runtime executes

Agent 负责判断。

Runtime 负责真实执行。

```text
Agent
  ↓
Proposal
  ↓
Orchestrator
  ↓
Runtime
```

Agent 不直接修改真实系统状态。

---

### 3.5 Orchestrator controls flow, not business meaning

Orchestrator 只负责：

- 路由
- Policy
- 权限
- 确认
- Interrupt
- Resume
- Context Budget
- 执行状态控制

不负责：

- 判断 Feature 应不应该拆
- 判断产品范围
- 判断架构设计
- 判断用户真正想做什么

这些属于 Domain Agent。

---

### 3.6 Context is task-scoped, not project-scoped

Agent Context 必须围绕当前任务构建。

不允许默认把整个 Project Context、历史对话、全部 Feature、全部代码一次性输入模型。

```text
Task Start
↓
Retrieve
↓
Build Working Set
↓
LLM
↓
Result
↓
Persist Facts
↓
Destroy Context
```

---

### 3.7 Conversation produces state; conversation is not state

对话的目标是产生：

- Project State
- Feature State
- Decision
- Artifact
- Execution Result

对话本身不是长期事实源。

历史 Chat 可以被压缩、丢弃或重新开始。

---

### 3.8 Continuous UX, Discontinuous Context

用户感觉始终是在和同一个 YINIAN 对话。

系统内部则允许不断创建和销毁独立 Context：

```text
Main Context
Feature Context #12
Coding Context #33
Review Context #34
```

这是长期控制 Token 和上下文污染的基础。

---

## 4. 总体结构

```text
                        USER
                          │
                          ▼
                    Main Agent
                          │
                 read Project State
                          │
             ┌────────────┴────────────┐
             │                         │
        没有 Project                已有 Project
             │                         │
      ┌──────┴──────┐                  │
      ▼             ▼                  ▼
  Idea Flow      Import Flow       Change Intent
      │             │                  │
      ▼             ▼                  ▼
 Design Agent   Project Agent      Feature Agent
      │             │                  │
      ▼             ▼                  ▼
 Project Spec   Project Snapshot   Feature Proposal
      │             │                  │
      └───────┬─────┘                  │
              ▼                        │
         Project Runtime ◀─────────────┘
              │
              ▼
        Feature Backlog
              │
              ▼
       Feature Execution
              │
              ▼
        Coding Runtime
              │
              ▼
       Review / Test
              │
              ▼
        Project Runtime
              │
              └────────→ 下一轮
```

---

## 5. 两个入口，一个核心循环

### 5.1 从 Idea 创建 Project

```text
Conversation
↓
Design Agent
↓
Idea Brief
↓
Blueprint
↓
Recipe / Project Spec
↓
Create Project
↓
Initial Feature Set
```

进入 Project 后：

```text
Project
↓
Feature Loop
```

---

### 5.2 从 Repo 导入 Project

```text
Repo
↓
Project Agent
↓
Repo Scan
↓
Project Snapshot
↓
Adopt Project
↓
Feature Backlog
```

进入 Project 后：

```text
Project
↓
Feature Loop
```

---

## 6. Blueprint / Recipe 的定位

Blueprint / Recipe 可以保留，但不再作为长期运行核心。

### Blueprint

负责表达：

```text
goal
targetUsers
coreProblems
mvp
nonGoals
```

可以理解为：

> Product Core / 产品蓝图

---

### Recipe

负责表达：

```text
stack
architecture
modules
constraints
initialFeatures
```

可以理解为：

> Project Spec / 项目落地方案

---

当 Project 创建完成后：

```text
Blueprint
Recipe
```

变成：

```text
Origin Artifacts
```

后续普通 Feature 迭代默认不重复加载。

只有发生产品方向或架构根本变化时才重新引用。

---

## 7. 核心数据模型

V2 尽量将长期核心数据模型控制在以下五类：

```text
Project
Feature
Execution
Decision
Artifact
```

---

### 7.1 Project

```ts
interface Project {
  id: string

  source: "created" | "imported"

  vision: string
  requirements: string[]
  constraints: string[]

  architecture: ProjectArchitecture
  repo: ProjectRepo

  status: ProjectStatus

  featureIds: string[]
}
```

---

### 7.2 Feature

```ts
interface Feature {
  id: string
  projectId: string

  goal: string
  requirements: string[]
  acceptanceCriteria: string[]

  status: FeatureStatus

  dependencies: string[]

  executionId?: string
}
```

---

### 7.3 Execution

```ts
interface Execution {
  id: string
  featureId: string

  status:
    | "ready"
    | "running"
    | "reviewing"
    | "testing"
    | "blocked"
    | "done"
    | "failed"

  result?: ExecutionResult
}
```

---

### 7.4 Decision

用于沉淀重要产品或架构决策。

```ts
interface Decision {
  id: string
  projectId: string

  scope: string
  decision: string
  reason?: string

  status: "active" | "superseded"
}
```

---

### 7.5 Artifact

Blueprint、Recipe、Plan、Review 等全部作为 Artifact 存在。

```ts
interface Artifact {
  id: string
  projectId: string

  type:
    | "blueprint"
    | "recipe"
    | "project_snapshot"
    | "plan"
    | "review"

  version: number
  content: unknown
}
```

---

## 8. Agent 设计

V2 第一阶段只保留三个 Domain Agent。

---

## 8.1 Main Agent

Main Agent 是用户唯一入口。

只负责三个核心问题：

```text
1. 用户现在想做什么？
2. 当前 Project 是什么状态？
3. 下一步应该调用哪个能力 / Agent？
```

Main Agent 负责：

- 理解用户自然语言
- 读取 Project Summary
- 判断当前是否已有 Project
- 判断当前属于 Idea / Import / Iteration
- 决定是否委托 Domain Agent
- 汇总结果并回复用户

Main Agent 不负责：

- Feature 粒度专业判断
- Feature CRUD 具体判断
- 架构详细设计
- Coding
- 直接修改 Project Runtime

Main Agent 必须保持轻量。

---

## 8.2 Design Agent

服务于：

```text
Idea → Project
```

负责：

- 需求收敛
- 用户与场景
- 产品目标
- MVP 边界
- Non-goals
- 架构方向
- Project Spec
- Initial Feature Set

Design Agent 内部可以按需调用：

- Roundtable capability
- Architecture capability
- Technology capability

这些能力第一版不必全部成为独立常驻 Agent。

---

## 8.3 Project Agent

服务于：

```text
Repo → Project
```

负责：

- Repo 扫描
- Repo Map
- Project Snapshot
- 当前架构识别
- 当前已有能力识别
- Feature Backlog 初始化
- Project Snapshot 更新

Project Agent 解决：

> AI 不需要每次重新理解整个项目。

---

## 8.4 Feature Agent

Feature Agent 是 V2 最核心的 Domain Agent。

负责：

```text
理解用户新需求
↓
读取相关 Project / Feature 状态
↓
Feature Search
↓
Feature Boundary 判断
↓
CRUD / SPLIT / MERGE 决策
↓
输出 Feature Proposal
```

Feature Agent 可以输出：

```text
CREATE
UPDATE
DELETE
SPLIT
MERGE
CONTINUE
NO_CHANGE
```

例如：

```json
{
  "operation": "update",
  "feature_id": "F-012",
  "reason": "Google OAuth 属于已有登录能力扩展",
  "changes": {
    "requirements_add": [
      "支持 Google OAuth"
    ]
  }
}
```

Feature Agent 不直接持久化。

---

## 9. Proposal 模型

Agent 只产生 Proposal。

```text
Agent
↓
Proposal
↓
Orchestrator
↓
Runtime
```

例如：

```ts
type FeatureProposal =
  | CreateFeatureProposal
  | UpdateFeatureProposal
  | DeleteFeatureProposal
  | SplitFeatureProposal
  | MergeFeatureProposal
  | ContinueFeatureProposal
  | NoChangeProposal
```

这样可以实现职责分离：

```text
Agent          What
Orchestrator   Can / When
Runtime        Do
```

---

## 10. Thin Orchestrator

Orchestrator 必须保持薄。

负责：

- 执行路由
- Policy
- 是否允许
- 是否需要确认
- Interrupt / Resume
- Pending Action
- Context Budget
- Runtime 调用
- Result 回写

不负责业务专业判断。

核心接口可以类似：

```ts
interface Orchestrator {
  execute(proposal: Proposal): Promise<ExecutionResult>
}
```

---

## 11. Action System 的重新定位

V2 不删除 Action System，但将其降级为：

> Execution Safety Mechanism

Action 不再是业务领域抽象。

业务能力应该直接表达为：

```text
readProject()
readFeatures()

createFeature()
updateFeature()
deleteFeature()
splitFeature()
mergeFeature()
```

而不是：

```text
request_action({
  kind: "UPDATE_FEATURE"
})
```

---

### 11.1 Policy

Proposal 进入 Runtime 前统一经过：

```ts
interface ActionPolicyResult {
  allow: boolean
  confirmationRequired: boolean
  reason?: string
}
```

例如普通更新：

```text
UPDATE_FEATURE
→ allow
→ no confirmation
→ execute
```

危险操作：

```text
DELETE_MULTIPLE_FEATURES
→ allow
→ confirmation required
→ PendingAction
```

---

### 11.2 Confirmation 是异常路径

默认：

```text
读取              自动
Feature 分析       自动
Create Feature     自动
Update Feature     自动
Coding             自动
Test               自动
Review             自动
普通可恢复 Fix      自动
```

需要确认：

```text
产品方向变化
核心架构变化
大规模删除
不可逆数据迁移
高影响操作
```

Confirmation 不应该成为日常交互主流程。

---

## 12. Project Runtime

Project Runtime 是唯一事实源。

负责：

```text
Project CRUD
Feature CRUD
Execution State
Decision Persistence
Artifact Persistence
Repo Metadata
```

Runtime 不关心：

- Chat
- Prompt
- Main Agent
- Feature Agent
- UI

Runtime 只暴露稳定能力。

例如：

```ts
interface FeatureRuntime {
  list(projectId: string): Promise<Feature[]>
  read(featureId: string): Promise<Feature>

  create(input: CreateFeatureInput): Promise<Feature>
  update(featureId: string, patch: FeaturePatch): Promise<Feature>
  delete(featureId: string): Promise<void>

  split(input: SplitFeatureInput): Promise<Feature[]>
  merge(input: MergeFeatureInput): Promise<Feature>
}
```

---

## 13. 从 0 到 1 的收敛机制

从 Idea 到 Project 不再依赖一个不断增长的超级 Prompt。

使用：

```text
Conversation
↓
Structured Artifact
↓
Freeze
```

阶段可以是：

```text
Idea Brief
↓
Blueprint
↓
Recipe / Project Spec
↓
Project
```

每一层都要求：

- 结构化
- 可版本化
- 可确认
- 可局部变更

---

### 13.1 Idea Brief

只保存：

```text
用户想做什么
为什么做
目标用户
核心问题
```

---

### 13.2 Blueprint

保存：

```text
Goal
Target Users
Core Problems
Value Proposition
MVP
Non-goals
```

---

### 13.3 Recipe / Project Spec

保存：

```text
Tech Stack
Architecture
Modules
Core Constraints
Initial Feature Set
```

---

### 13.4 Project

Project 创建后成为新的 Source of Truth。

后续普通 Feature 迭代不默认重复加载完整 Blueprint / Recipe。

---

## 14. Initial Feature Set

从 0 到 1 阶段禁止一次性设计完整生命周期 Feature。

只生成：

> 能完成当前 MVP 主闭环的 Feature。

例如：

```text
F001 登录
F002 创建项目
F003 Chat
F004 Feature 管理
F005 Coding Execution
```

不是一次生成几十个未来 Feature。

原则：

> Progressive Feature Discovery

Initial Feature Set 不等于 Lifetime Feature Set。

---

## 15. Feature Loop

所有 Project 最终进入统一 Feature Loop。

```text
User Request
↓
Main Agent
↓
Feature Agent
↓
Feature Proposal
↓
Orchestrator
↓
Feature Runtime
↓
Feature Contract
↓
Coding Runtime
↓
Verification
↓
Feature State Update
↓
Project State Update
↓
Next User Request
```

这个 Loop 是 YINIAN V2 的核心发动机。

---

## 16. Feature Contract

Coding Runtime 不直接拿用户原始自然语言开发。

Feature Agent 需要形成有限 Feature Contract。

```ts
interface FeatureContract {
  featureId: string

  goal: string
  requirements: string[]

  acceptanceCriteria: string[]

  constraints: string[]
  dependencies: string[]
}
```

Coding Runtime 只实现 Contract。

---

## 17. Coding Runtime

Coding 能力必须独立。

```ts
interface CodingRuntime {
  execute(task: CodingTask): Promise<CodingResult>
}
```

底层未来可以接：

- Codex
- Claude Code
- 自研 Coding Agent
- 其他 Coding Model

YINIAN 不应该绑定具体 Coding Provider。

---

### 17.1 Coding Task

```ts
interface CodingTask {
  projectId: string
  featureId: string

  goal: string
  acceptanceCriteria: string[]

  constraints: string[]

  contextScope: ContextScope
}
```

---

### 17.2 Coding Result

```ts
interface CodingResult {
  status: "success" | "failed" | "blocked"

  changedFiles: string[]

  tests: TestResult[]

  risks: string[]
  blockers: string[]
}
```

完成后 Coding Context 销毁。

---

## 18. Verification

Builder 不能自己决定“完成”。

至少需要：

```text
Coding
↓
Typecheck
↓
Tests
↓
Review
↓
Acceptance Check
```

高风险 Feature 可以增加：

```text
Architecture Review
Product Review
E2E
```

Verification 的结果写入 Execution。

---

## 19. Context Manager

Context Manager 是基础设施，不是 Agent。

负责：

- Context Retrieval
- Context Ranking
- Working Set
- Token Budget
- Context Compression
- Context Disposal

---

### 19.1 Main Agent Context

只包含：

```text
Project Snapshot
Current User Intent
Recent Conversation
Agent Capability Summary
Relevant Decisions
```

---

### 19.2 Feature Agent Context

只包含：

```text
Current User Intent
Relevant Features
Relevant Project Constraints
必要的 Product / Architecture Decision
```

---

### 19.3 Coding Context

只包含：

```text
Feature Contract
Relevant Code
Relevant Architecture Constraints
Tests
```

---

## 20. Token Budget

每个 Agent Run 必须有预算。

例如：

```ts
interface ContextBudget {
  maxContextPerCall: number
  maxTotalInputTokens: number
  maxAgentSteps: number
}
```

建议默认：

```text
Main Agent
低 Context

Feature Agent
中低 Context

Coding Runtime
按任务控制 Working Set

Review
独立短 Context
```

严禁一个 Session 无限增长。

---

## 21. Project 可视化与右侧沉淀区

右侧沉淀区不是“聊天摘要区”，而是：

> **Project State 的可视化投影。**

任何内容都不应因为 Main Agent 认为“值得记住”就直接进入右侧。

完整链路应该是：

```text
Conversation
↓
State Extraction / Agent Result
↓
State Promotion
↓
Project Runtime
↓
Project View Model
↓
Right Panel
```

也就是说：

> **右侧展示的是已经成为 Project 事实的内容，而不是对话中出现过的所有内容。**

### 21.1 哪些内容可以进入长期状态

聊天和 Agent 运行过程中产生的信息分为四类：

```text
1. Fact        事实
2. Decision    已确认决策
3. Artifact    已形成产物
4. Suggestion  临时想法 / 建议
```

其中前三类在满足条件后可以进入 Project Runtime。

Suggestion、Brainstorm、临时推断默认不进入长期状态。

### 21.2 State Promotion 规则

系统通过“来源 + 状态”判断一条信息是否可以晋升为 Project Fact。

| 来源 | 是否直接持久化 | 说明 |
| --- | --- | --- |
| 用户明确给出的事实 | YES | 例如项目名、目标平台、明确约束 |
| Runtime / Repo 检测到的真实事实 | YES | 例如真实技术栈、目录、Feature 状态 |
| 已执行完成的系统结果 | YES | 例如 Feature 创建成功、测试通过 |
| 用户确认的 Domain Agent 结论 | YES | 例如确认后的 MVP、架构方案 |
| Domain Agent Proposal | DRAFT | 先作为候选方案，不等于事实 |
| Main Agent 自己的推断 | NO | 只能用于对话和建议 |
| Brainstorm / 临时讨论 | NO | 不污染正式 Project State |

核心原则：

```text
Agent Result
≠
Project Fact

Agent Result
↓
Proposal / Confirmation / Execution
↓
Project Fact
```

### 21.3 Main Agent 不直接管理右侧面板

Main Agent 负责：

```text
理解用户
↓
产生回复
↓
提取 State Candidate
```

但 Main Agent 不负责：

- 决定右侧组件结构
- 直接生成完整 Project State
- 自由修改 Feature / Decision / Architecture
- 根据聊天内容随意覆盖长期状态

Main Agent 可以输出轻量 State Candidate，例如：

```json
{
  "facts": [
    {
      "type": "constraint",
      "key": "local_first",
      "value": true,
      "source": "user"
    }
  ]
}
```

之后统一经过：

```text
State Reducer
↓
Validate
↓
Merge
↓
Version
↓
Persist
```

最终才进入 Project Runtime。

### 21.4 右侧面板的五个核心区域

#### A. Project Core

回答：

> 这个项目到底是什么？

展示：

```text
项目目标
目标用户
核心问题
核心价值
MVP
Non-goals
```

主要来自用户明确输入、Design Agent 已确认结果，以及 Blueprint / Product Core。

#### B. Current Design

回答：

> 当前已经确定怎么做？

展示摘要：

```text
技术栈
架构方向
核心模块
关键约束
```

右侧只展示摘要，完整 Blueprint / Recipe / Architecture 作为 Artifact 按需展开。

原则：

> **Summary first, Artifact on demand.**

#### C. Features

项目落地以后，Features 是右侧最核心区域。

例如：

```text
✓ Login
◉ AI Chat
○ Project Management
○ Feature Management
○ Coding Runtime
```

Feature 状态必须直接来自 Project Runtime，而不是 Main Agent 自己判断。

#### D. Decisions & Constraints

用于保存未来 Agent 必须遵守、但没有必要每轮重新从聊天里理解的长期信息。

例如：

```text
Decisions

• 数据本地优先
• Feature 是产品能力，不是 Task
• Coding Runtime 与 Main Agent 解耦
```

以及：

```text
Constraints

• MVP 暂不支持团队协作
• 不允许 Agent 直接修改 Project Runtime
```

Decision 必须支持：

```text
active
superseded
```

新决策覆盖旧决策时，不删除历史，而是显式标记 superseded。

#### E. Current Focus

回答：

> 现在正在干什么？

例如：

```text
Current Focus

Feature
AI Chat

Goal
完成 Feature CRUD 自主判断

Status
Building

Blocker
DELETE 行为尚未确认
```

它来自真实 Feature / Execution State，完成后自动切换。

### 21.5 Candidate 与正式状态分离

用户在聊天中随口提出：

> 可以考虑以后做个社区。

不能立即生成正式 Feature。

可以暂存为：

```json
{
  "type": "feature_candidate",
  "title": "社区",
  "status": "candidate"
}
```

只有经过 Feature Agent 判断或用户明确要求落地后：

```text
Candidate
↓
Feature Analysis
↓
Feature Proposal
↓
Runtime Execute
↓
Feature
```

推荐状态：

```text
candidate
confirmed
active
superseded
```

这样可以避免 Brainstorm 污染真实 Backlog。

### 21.6 右侧内容随 Project 成熟度自然变化

右侧不是固定显示所有模块。

Idea 阶段：

```text
Project Core
Ideas
Open Questions
```

产品逐渐明确：

```text
Project Core
MVP
Product Decisions
```

进入项目设计：

```text
Project Core
Current Design
Features
```

Project 已创建：

```text
Features
Current Focus
Decisions
Execution
Release
```

这是 UI 的自然变化，不需要 Main Agent 向用户宣布“现在进入某 Stage”。

### 21.7 ProjectViewModel

右侧 UI 不应直接消费 Main Agent 输出，也不应直接绑定底层存储结构。

建议增加：

```ts
interface ProjectViewModel {
  overview: {
    name?: string
    goal?: string
    status: ProjectStatus
  }

  product: {
    targetUsers: string[]
    coreProblems: string[]
    mvp: string[]
    nonGoals: string[]
  }

  design: {
    techStack: string[]
    modules: string[]
    constraints: string[]
  }

  features: FeatureSummary[]

  currentFocus?: {
    featureId?: string
    goal: string
    status: string
  }

  decisions: DecisionSummary[]

  openQuestions: Question[]
}
```

整体链路：

```text
Project Runtime
↓
ProjectViewModel
↓
Right Panel
```

因此：

```text
Chat Agent
≠
Right Panel State Owner
```

### 21.8 Workspace 与 Project View

Workspace 只是 Project Runtime 的聚合 View。

```text
Workspace
│
├─ Project A
│   ├─ Overview
│   ├─ Features
│   ├─ Active Execution
│   ├─ Decisions
│   └─ Release
│
├─ Project B
│
└─ Project C
```

Project 页面：

```text
Project

Backlog
────────────────
Login           Done
Payment         Building
Dashboard       Ready
Notification    Backlog
```

Dashboard 不维护独立业务状态。

所有展示数据都来自：

```text
Project
Feature
Execution
Decision
Artifact
```

禁止为 Chat、Dashboard、Feature YAML、Iteration 分别维护互相竞争的事实状态。

### 21.9 右侧沉淀的系统边界

最终职责：

```text
                    Conversation
                         │
                         ▼
                     Main Agent
                         │
               ┌─────────┴─────────┐
               ▼                   ▼
          Domain Agents       State Candidates
               │                   │
               ▼                   ▼
           Proposals          State Reducer
               │                   │
               └─────────┬─────────┘
                         ▼
                  Project Runtime
                         │
                  ┌──────┴──────┐
                  ▼             ▼
             Agent Context   ProjectView
                                  │
                                  ▼
                             Right Panel
```

核心原则：

> **Main Agent 负责对话。**

> **Domain Agent 负责专业判断。**

> **State Reducer 负责状态晋升。**

> **Project Runtime 负责真实事实。**

> **ProjectView 负责把事实变成用户可理解的项目视图。**

---

## 22. 用户交互原则

YINIAN 要达到类似 Codex / Trae 的流畅体验。

用户可以直接说：

> 登录增加 Google 登录。

系统内部：

```text
Main Agent
↓
Feature Agent
↓
发现已有 Login Feature
↓
判断 UPDATE
↓
生成 Feature Contract
↓
Coding Runtime
↓
Test / Review
↓
Update Project
```

用户最终看到：

```text
Google 登录已经加入现有登录功能，并完成实现与测试。
```

只有真正需要用户判断时才打断。

---

## 23. 推荐目录

```text
apps/server/src/modules/
  chat/
    main-agent/
    context/

  orchestration/
    orchestrator.ts
    policy.ts
    pending-action.ts

  agents/
    design/
    project/
    feature/

  project-runtime/
    project/
    feature/
    execution/
    decision/
    artifact/

  coding-runtime/
    runtime.ts
    providers/
    verification/
```

协议层：

```text
packages/protocol/src/
  project/
  feature/
  execution/
  proposal/
  artifact/
```

---

## 24. V2 不做什么

第一阶段明确不做：

- 不引入完整 Graph Framework
- 不做自由式多 Agent 长回合聊天
- 不做巨大 Event Bus
- 不让每个能力都变成 Agent
- 不让所有业务操作都走 request_action
- 不让 Main Agent 承担所有专业判断
- 不一次拆完项目所有未来 Feature
- 不依赖 Chat History 作为项目长期记忆
- 不让 Coding Session 无限增长
- 不为了未来可能需要而提前增加抽象层

---

## 25. 从当前系统迁移到 V2

V2 不建议全量重写。

采用渐进式架构回正。

### Phase 1：确定边界

先固定：

```text
Main Agent
Feature Agent
Thin Orchestrator
Project Runtime
```

明确职责。

---

### Phase 2：用 Feature CRUD 验证新链路

当前：

```text
Main Agent
→ request_action
→ UPDATE_FEATURE
→ action executor
→ runtime
```

逐渐迁移为：

```text
Main Agent
→ Feature Agent
→ Feature Proposal
→ Orchestrator
→ Feature Runtime
```

先只验证：

```text
用户需求
→ Feature CREATE / UPDATE / DELETE 判断
→ Runtime 正确持久化
```

---

### Phase 3：接入 Feature Execution

```text
Feature Contract
→ Coding Runtime
→ Verification
→ Feature State
```

---

### Phase 4：接入 Repo Adoption

```text
Repo
→ Project Agent
→ Project Snapshot
→ Feature Backlog
```

---

### Phase 5：完善可视化项目管理

基于 Project Runtime 直接构建：

```text
Workspace
Project Overview
Feature Backlog
Execution
Decisions
Release
```

---

## 26. 最终 North Star

YINIAN V2 的系统骨架：

```text
              Natural Language
                     │
                     ▼
                 Main Agent
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
      Design Agent          Feature Agent
          │                     │
          └──────────┬──────────┘
                     ▼
             Thin Orchestrator
                     │
                     ▼
              Project Runtime
                     │
          ┌──────────┴──────────┐
          ▼                     ▼
       Project                Feature
                                 │
                                 ▼
                           Coding Runtime
                                 │
                                 ▼
                              Verify
                                 │
                                 └────→ Project
```

---

## 27. 核心总结

YINIAN V2 最重要的不是增加更多 Agent。

而是重新建立清晰边界：

```text
Main Agent
负责理解用户和决定下一步

Domain Agent
负责专业判断

Orchestrator
负责流程和安全

Project Runtime
负责真实事实

Coding Runtime
负责代码执行

Verification
负责证明结果
```

最终用户体验必须做到：

> **用户很 Vibe，系统非常工程化。**

系统内部做到：

> **Project 长期存在，Agent Context 随任务创建和销毁。**

最终形成：

```text
Idea → Project
Repo  → Project
        ↓
      Feature
        ↓
      Execute
        ↓
      Verify
        ↓
      Project
```

这就是 YINIAN 编排系统 V2 的核心。
