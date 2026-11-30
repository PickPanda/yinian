# YINIAN 编排系统 V2.1 实施计划

> 目标：在**不推翻现有可用能力**的前提下，将当前以 Main LLM + Action Pipeline 为中心的实现，逐步演进为：
>
> **Main Agent → Domain Agent → Proposal → Thin Orchestrator → Project Runtime**
>
> 并最终打通两条完整主链：
>
> 1. **从想法 → Project → Feature → 持续迭代**
> 2. **导入 Repo → Project → Feature → 持续迭代**
>
> 本计划强调：**一步一步实施、每一步可验证、禁止一次性大重构。**

---

# 0. 当前基线

当前真实调用链：

```text
用户输入
  ↓
buildChatPrompt
  apps/server/.../prompt/build-chat-prompt.ts

  system =
      CHAT_BASE_PROMPT
    + buildStagePrompt()
    + buildCapabilityPrompt()

  ↓
主 LLM 输出 ChatTurnResult JSON

  ↓
result-parser
packages/engine/src/chat/parser/result-parser.ts

  → normalizeRecommendedActions
  → normalizeChatActionKind

  ↓
buildChatReasonerOutput
apps/server/.../chat/reasoner.ts

  → filterRecommendedActionsByFeatureIntentType
  → ensureFeatureIntentRecommendedActions

  ↓
applyChatActionPolicy
apps/server/.../chat/actions/action-policy.ts

  → guardAction
  → getBlockedBy
  → rankRecommendedActions

  ↓
executeChatAction
apps/server/.../chat/actions/action-executor.ts

  switch(action.kind)

  ↓
feature-action-executor.ts

  ↓
project-runtime/feature/*

  → commitFeatureCandidates
  → readProjectFeatureList
  → dedupeProjectFeatures
  → updateProjectFeature
```

当前系统已经具备：

- Main Chat
- Blueprint / Recipe
- Project 创建
- Feature 创建 / 查询 / 更新 / 去重
- Action Policy
- Action Executor
- Project Runtime
- Pending Action 的部分能力

本次实施目标不是重写这些，而是逐步把职责重新放回正确位置。

---

# 1. V2.1 最终目标架构

```text
                       User
                        │
                        ▼
                   Main Agent
                        │
              read Project State
                        │
          ┌─────────────┴─────────────┐
          │                           │
      无 Project                  已有 Project
          │                           │
    ┌─────┴─────┐                     │
    ▼           ▼                     ▼
 Idea Flow   Import Flow          Change Intent
    │           │                     │
    ▼           ▼                     ▼
Design Agent Project Agent        Feature Agent
    │           │                     │
    ▼           ▼                     ▼
Project Spec Project Snapshot   Feature Proposal
    │           │                     │
    └──────┬────┘                     │
           ▼                          │
      Project Runtime ◀───────────────┘
           │
           ▼
     Feature Backlog
           │
           ▼
     Feature Contract
           │
           ▼
      Coding Runtime
           │
           ▼
      Review / Test
           │
           ▼
      Project Runtime
```

核心职责：

```text
Main Agent       = 理解用户 + 决定下一步
Domain Agent     = 专业判断
Orchestrator     = Can / When
Project Runtime  = Do / Persist
Coding Runtime   = 写代码
Verification     = 证明完成
```

---

# 2. 实施原则

## 2.1 禁止一次性重构

任何一次 Codex / Trae 任务都只能解决一个明确目标。

禁止：

```text
“按照 V2.1 重构整个编排系统”
```

推荐：

```text
“本次只引入 FeatureProposal 类型，不改变现有运行路径。”
```

---

## 2.2 旧链路先保留

以下模块第一阶段都不应大规模重写：

```text
result-parser.ts
action-executor.ts
feature-action-executor.ts
project-runtime/feature/*
```

它们作为 Legacy Runtime 继续工作。

V2.1 通过 Adapter 接入。

---

## 2.3 每个阶段必须独立验收

每个 Phase 结束后必须：

```text
typecheck
tests
lint（如果项目已有）
相关 integration test
git diff review
```

未通过，不进入下一 Phase。

---

## 2.4 每个 Codex Session 只做一个 Task

建议：

```text
1 Task
3~8 个主要文件
30~120 分钟
完成后结束 Session
```

不要长期连续在同一个 Session 中开发。

---

# 3. 总体实施路线

```text
Phase 0  Baseline 冻结与测试
    ↓
Phase 1  Main Agent 瘦身
    ↓
Phase 2  FeatureProposal + Feature Agent（只分析）
    ↓
Phase 3  Proposal → Existing Action Adapter
    ↓
Phase 4  Feature CRUD 自主闭环
    ↓
Phase 5  State Reducer + 右侧沉淀
    ↓
Phase 6  Design Agent
    ↓
Phase 7  Idea → Project → Initial Features
    ↓
Phase 8  Project Agent / Repo Import
    ↓
Phase 9  Feature Contract
    ↓
Phase 10 Coding Runtime
    ↓
Phase 11 Context Manager / Token Budget
    ↓
Phase 12 Workspace / Project 可视化收口
```

---

# 4. Phase 0 — 冻结当前 Baseline

## 目标

在任何 V2 改动之前，先确认当前系统哪些能力是正常的。

避免后续：

```text
改 A
↓
B 坏了
↓
直到几天后才发现
```

---

## Task 0.1：整理当前调用链

输出一份内部文档：

```text
docs/orchestration/current-runtime-baseline.md
```

至少记录：

- buildChatPrompt
- CHAT_BASE_PROMPT
- buildStagePrompt
- buildCapabilityPrompt
- parser
- reasoner
- action-policy
- action-executor
- feature-action-executor
- project-runtime/feature

禁止修改代码。

### 验收

文档能够回答：

```text
用户一句话
最终如何变成 Feature Runtime 的一次 mutation？
```

---

## Task 0.2：补主链 Integration Tests

覆盖至少：

### Chat

```text
普通聊天 → 不产生 Action
```

### Project

```text
满足创建条件 → Create Project
```

### Feature

```text
Create Feature
Read Feature List
Update Feature
Dedupe Feature
```

### Pending Action

```text
需要确认
确认
取消
```

### 验收

所有 Baseline Test 通过。

---

# 5. Phase 1 — Main Agent 瘦身

## 目标

把 Main Agent 从：

```text
超级判断器 + 路由器 + Feature 规则解释器
```

变成：

```text
理解用户
决定是否委托
整合结果
沉淀明确事实
```

---

## Task 1.1：重构 CHAT_BASE_PROMPT

文件：

```text
packages/engine/src/chat/prompt.ts
```

保留：

```text
Main Agent 身份
自然回复规则
state_patch 基础规则
delegation 规则
questions 规则
中文输出
JSON 输出
```

逐步删除：

```text
feature_intent_type 的详细 CRUD 路由
read / govern / execute 的长规则
next_action 大量枚举解释
pending_action_decision 详细规则
stage 的大量业务判断
Feature CRUD 具体判断
重复出现的“不要替代专业 Agent”
```

---

## Task 1.2：Schema 约束替代 Prompt 约束

所有：

```text
只能是 xxx / yyy / zzz
```

如果 JSON Schema 已可表达，则从 Prompt 删除。

例如：

```text
agent enum
next_action enum
interaction_mode enum
feature_intent_type enum
```

第一阶段**不删除字段本身**，只删除重复 Prompt 解释。

---

## Task 1.3：精简 buildCapabilityPrompt

当前：

```text
buildCapabilityPrompt()
```

逐步改为：

```text
只描述当前上下文允许使用的能力
```

而不是描述整个系统规则。

示例：

### 无 Project

```text
Available capabilities:
- design
- create_project
```

### 有 Project

```text
Available capabilities:
- read_project
- feature
```

---

## Phase 1 验收

准备 20 条自然语言测试：

```text
我想做一个记账 App
你觉得适合什么人
第一版不做社交
我想增加登录
看看现在有哪些功能
把登录改成验证码
```

验证：

- 回复自然
- 不强制阶段推进
- 不乱创建 Feature
- 不自行生成完整专业方案
- 现有 Action 链不坏
- Prompt Token 明显下降

---

# 6. Phase 2 — FeatureProposal

## 目标

第一次真正把：

```text
专业判断
```

从 Main Agent 搬出去。

---

## Task 2.1：定义 FeatureProposal Protocol

建议文件：

```text
packages/protocol/src/proposal/feature-proposal.ts
```

第一版保持最小：

```ts
export type FeatureOperation =
  | "create"
  | "update"
  | "delete"
  | "split"
  | "merge"
  | "continue"
  | "no_change"

export interface FeatureProposal {
  operation: FeatureOperation

  target_feature_id?: string

  reason: string
  confidence: number

  changes?: unknown
  candidate?: unknown

  requires_clarification?: boolean
}
```

不要提前加入大量字段。

---

## Task 2.2：增加 Feature Agent

建议目录：

```text
apps/server/src/modules/agents/feature/
```

核心接口：

```ts
runFeatureAgent(input): Promise<FeatureProposal>
```

Feature Agent 输入只允许：

```text
当前用户请求
Project Summary
相关 Feature
必要约束
```

不要给：

```text
完整 Chat History
完整 Repo
完整 Blueprint / Recipe
```

---

## Task 2.3：Feature Agent 自己读取相关 Feature

允许调用：

```text
readProjectFeatureList
readFeature
```

Feature Agent 负责：

```text
Feature Search
Feature Boundary 判断
CRUD 判断
Split / Merge 判断
```

---

## Task 2.4：第一阶段只分析，不执行

运行方式：

```text
User
↓
Main Agent
↓
Feature Agent
↓
FeatureProposal
↓
Main Agent 回复
```

暂时不进入 Runtime。

---

# 7. Phase 2 Eval — Feature 判断准确性

## 建立 Feature Eval Dataset

建议：

```text
tests/evals/feature-agent-cases.json
```

至少 30～50 个案例。

示例：

| 用户输入 | 预期 |
|---|---|
| 增加邮箱验证码登录 | CREATE 或根据已有 Login 判断 UPDATE |
| 登录改成验证码，不要密码 | UPDATE |
| 登录功能做到哪了 | READ / 不产生 mutation |
| 微信登录不要了 | DELETE |
| 登录按钮改成蓝色 | UPDATE |
| 支付增加退款 | UPDATE 或 CREATE 子 Feature，必须给出理由 |
| 刚才那个社区先不要做 | DELETE / NO_CHANGE |
| 看看有哪些重复功能 | 分析，不直接 mutation |

## 指标

目标：

```text
CRUD Intent Accuracy >= 90%
Feature Resolution >= 90%
Wrong Delete = 0
Duplicate Feature Rate < 5%
```

没有达到，不进入 Phase 3。

---

# 8. Phase 3 — Proposal → Existing Action Adapter

## 目标

不重写现有 Action Executor。

通过 Adapter 让 V2 新判断链复用旧执行能力。

---

## Task 3.1：新增 Proposal Adapter

建议：

```text
apps/server/src/modules/orchestration/proposal-adapter.ts
```

负责：

```text
FeatureProposal
↓
Legacy Chat Action
```

例如：

```text
create → CREATE_FEATURE
update → UPDATE_FEATURE
delete → DELETE_FEATURE（如果当前支持）
dedupe → DEDUPE_FEATURE
```

---

## Task 3.2：保持 action-executor 不变

继续复用：

```text
executeChatAction()
feature-action-executor.ts
project-runtime/feature/*
```

第一阶段禁止重写 switch。

---

## Task 3.3：复用现有 Action Policy

当前：

```text
applyChatActionPolicy
guardAction
getBlockedBy
```

先继续使用。

但新语义明确为：

> Policy 负责判断 Can / Confirm，不负责判断 What。

---

## Phase 3 目标链路

```text
User
↓
Main Agent
↓
Feature Agent
↓
FeatureProposal
↓
Proposal Adapter
↓
Action Policy
↓
Existing Action Executor
↓
Project Runtime
```

---

# 9. Phase 4 — Feature CRUD 自主闭环

## 目标

打通 V2 第一条真正稳定的核心能力：

```text
自然语言
→ Feature 分析
→ 正确 CRUD
→ Project Runtime
```

---

## Task 4.1：Read 不进入 Mutation Pipeline

READ 应直接：

```text
Main / Feature Agent
↓
Project Runtime Query
↓
Result
```

不要继续通过重 Mutation Action Pipeline。

---

## Task 4.2：Create / Update / Delete 统一走 FeatureProposal

禁止 Main Agent 直接输出：

```text
CREATE_FEATURE
UPDATE_FEATURE
DELETE_FEATURE
```

必须先：

```text
Feature Agent
↓
Proposal
```

---

## Task 4.3：低风险动作默认自动执行

推荐：

```text
Create ordinary Feature → auto
Update ordinary Feature → auto
Read → auto
```

高风险：

```text
Delete core Feature
Batch mutation
High-impact change
```

进入 confirmation。

---

## Task 4.4：Pending Action 降级

Pending Action 只作为：

```text
Execution Safety Mechanism
```

不再作为所有业务动作必经入口。

---

## M1 验收

达到：

```text
用户自然语言
↓
Feature Agent
↓
正确 CREATE / UPDATE / DELETE / NO_CHANGE
↓
Runtime
↓
Feature State 正确
```

这是第一个大 Milestone：

# M1 — Natural Language → Feature CRUD

---

# 10. Phase 5 — State Reducer

## 目标

Main Agent 不再直接维护长期 Project State。

---

## Task 5.1：定义 StateCandidate

建议：

```text
packages/protocol/src/state/state-candidate.ts
```

例如：

```ts
interface StateCandidate {
  source:
    | "user"
    | "runtime"
    | "agent"
    | "execution"

  type:
    | "fact"
    | "decision"
    | "artifact"
    | "candidate"

  key: string
  value: unknown
}
```

---

## Task 5.2：实现 State Promotion Policy

建议：

```text
apps/server/src/modules/project-runtime/state/promotion-policy.ts
```

规则：

```text
用户明确事实              → persist
Runtime真实事实            → persist
执行完成结果               → persist
用户确认的 Agent 结论      → persist
Agent Proposal             → draft
Main Agent 临时推断        → reject
Brainstorm                 → reject
```

---

## Task 5.3：实现 State Reducer

建议：

```text
apps/server/src/modules/project-runtime/state/reducer.ts
```

职责：

```text
Validate
Merge
Version
Persist
```

---

## Task 5.4：state_patch 逐渐退化为 StateCandidate

不要立即删除旧字段。

增加兼容转换：

```text
legacy state_patch
↓
StateCandidate[]
↓
State Reducer
```

---

# 11. Phase 6 — ProjectViewModel 与右侧沉淀

## 目标

右侧不再依赖 Chat Agent 的临时输出。

---

## Task 6.1：实现 ProjectViewModel

建议：

```text
apps/server/src/modules/project-runtime/view/project-view.ts
```

```ts
interface ProjectViewModel {
  overview: {
    name?: string
    goal?: string
    status: string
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

---

## Task 6.2：右侧只消费 ProjectViewModel

链路：

```text
Project Runtime
↓
ProjectViewModel
↓
Right Panel
```

禁止：

```text
Chat Response
→ 直接更新 Right Panel
```

---

## Task 6.3：右侧五个区域

第一版：

```text
Project Core
Current Design
Features
Decisions & Constraints
Current Focus
```

---

## Task 6.4：Candidate 与正式状态分离

用户随口说：

```text
以后可以做社区
```

只能先：

```text
feature_candidate
```

不能直接进入 Feature Backlog。

---

# 12. Phase 7 — Design Agent

## 目标

重新稳定：

```text
Idea → Project
```

---

## Task 7.1：增加 Design Agent

建议：

```text
apps/server/src/modules/agents/design/
```

职责：

```text
需求收敛
目标用户
核心问题
MVP
Non-goals
架构方向
Project Spec
```

第一阶段不要拆：

```text
Product Agent
Architecture Agent
Roundtable Agent
Engineering Agent
```

全部作为 Design Agent 内部 capability。

---

## Task 7.2：Idea Brief

聊天初期只沉淀：

```text
用户想做什么
为什么做
目标用户
核心问题
```

---

## Task 7.3：Blueprint

Blueprint 只负责：

```text
Goal
Target Users
Core Problems
Value
MVP
Non-goals
```

---

## Task 7.4：Recipe / Project Spec

Recipe 只负责：

```text
Stack
Architecture
Modules
Constraints
Initial Feature Candidates
```

---

## Task 7.5：Project 创建后建立 Context Boundary

必须形成：

```text
Idea Conversation
↓
Blueprint
↓
Recipe
↓
CREATE PROJECT
=====================
   Context Boundary
=====================
Project
↓
Feature Loop
```

Project 创建后，普通迭代不得默认重新加载完整 Idea Chat。

---

# 13. Phase 8 — Initial Feature Set

## 目标

Initial Feature 不再由 Design Agent 直接写入 Runtime。

---

## Task 8.1：Design Agent 只输出 Feature Candidates

例如：

```text
Login
Project Creation
Chat
Feature Management
Coding Execution
```

---

## Task 8.2：Feature Agent 统一处理 Initial Features

```text
Initial Candidates
↓
Feature Agent
↓
Boundary / Size / Dedupe
↓
FeatureProposal[]
↓
Runtime
```

这样所有正式 Feature 从第一天起走统一机制。

---

## Task 8.3：禁止一次性拆全部未来 Feature

原则：

```text
Initial Feature Set
≠
Lifetime Feature Set
```

只生成完成 MVP 主闭环必须的 Feature。

---

## M2 验收

完整跑通：

```text
自然聊天
↓
Idea Brief
↓
Blueprint
↓
Recipe
↓
Create Project
↓
Feature Agent
↓
Initial Features
↓
Right Panel
```

这是第二个大 Milestone：

# M2 — Idea → Project → Feature

---

# 14. Phase 9 — Project Agent / Repo Import

## 目标

打通第二条入口：

```text
Repo → Project → Feature
```

---

## Task 9.1：增加 Project Agent

建议：

```text
apps/server/src/modules/agents/project/
```

职责：

```text
Repo Scan
Repo Map
Project Snapshot
Architecture Summary
Existing Capability Detection
```

---

## Task 9.2：Project Snapshot

只保存当前稳定项目画像：

```text
Tech Stack
Modules
Repo Structure
Core Constraints
Detected Capabilities
```

不要保存大量源码。

---

## Task 9.3：已有功能转 Feature Candidates

```text
Repo Scan
↓
Capability Detection
↓
Feature Candidates
↓
Feature Agent
↓
Feature Backlog
```

---

## M3 验收

```text
Import Repo
↓
Project Agent
↓
Project Snapshot
↓
Feature Agent
↓
Feature Backlog
↓
Right Panel
```

第三个 Milestone：

# M3 — Repo → Project → Feature

---

# 15. Phase 10 — Feature Contract

## 目标

Coding Agent 不直接拿用户原始需求写代码。

---

## Task 10.1：定义 FeatureContract

```text
packages/protocol/src/feature/feature-contract.ts
```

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

---

## Task 10.2：Feature Agent / Planner 生成 Contract

Contract 必须可验证。

不能只有：

```text
“支持 Google 登录”
```

应该包含：

```text
目标
行为
验收
约束
依赖
```

---

# 16. Phase 11 — Coding Runtime

## 目标

将具体 Coding 从 Main Agent / Feature Agent 中解耦。

---

## Task 11.1：定义 CodingRuntime

```ts
interface CodingRuntime {
  execute(task: CodingTask): Promise<CodingResult>
}
```

---

## Task 11.2：CodingTask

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

## Task 11.3：CodingResult

```ts
interface CodingResult {
  status: "success" | "failed" | "blocked"

  changedFiles: string[]
  tests: TestResult[]

  risks: string[]
  blockers: string[]
}
```

---

## Task 11.4：第一版只接一个 Provider

例如：

```text
Codex
```

不要一开始做：

```text
Codex + Claude Code + Trae + 自研
```

先把抽象接口定好。

---

# 17. Phase 12 — Verification

## 目标

Builder 不能自己宣布完成。

---

## 默认验证链

```text
Coding
↓
Typecheck
↓
Tests
↓
Diff Review
↓
Acceptance Check
```

---

## 高风险 Feature

增加：

```text
Architecture Review
Product Review
E2E
```

---

## M4 验收

```text
Feature
↓
Feature Contract
↓
Coding Runtime
↓
Verification
↓
Done
↓
Project Update
```

第四个 Milestone：

# M4 — Feature → Code → Verify → Done

---

# 18. Phase 13 — Context Manager

## 目标

解决长期 Vibe Coding Token 不可控问题。

---

## Task 13.1：建立 ContextManager

它不是 Agent。

负责：

```text
Retrieve
Rank
Build Working Set
Budget
Compress
Dispose
```

---

## Main Agent Context

只允许：

```text
Project Snapshot
Current User Intent
Recent Conversation
Relevant Decisions
Available Agent Capabilities
```

---

## Feature Agent Context

只允许：

```text
Current Request
Relevant Features
Relevant Constraints
必要 Project Summary
```

---

## Coding Context

只允许：

```text
Feature Contract
Relevant Code
Relevant Tests
Relevant Architecture Constraints
```

---

## Task 13.2：Token Budget

建议：

```ts
interface ContextBudget {
  maxContextPerCall: number
  maxTotalInputTokens: number
  maxAgentSteps: number
}
```

第一版可配置，不必固定死。

---

## Task 13.3：Context Disposal

每个 Task 完成：

```text
Persist Result
↓
Persist Decision
↓
Persist Execution
↓
Destroy Task Context
```

不要把 Coding 历史持续塞回 Main Session。

---

# 19. 最终主链

## 0→1

```text
User
↓
Main Agent
↓
Design Agent
↓
Blueprint
↓
Recipe / Project Spec
↓
Project Runtime
↓
Feature Agent
↓
Feature Backlog
↓
Feature Contract
↓
Coding Runtime
↓
Verify
↓
Project
```

---

## 导入项目

```text
Repo
↓
Project Agent
↓
Project Snapshot
↓
Project Runtime
↓
Feature Agent
↓
Feature Backlog
↓
Feature Contract
↓
Coding Runtime
↓
Verify
↓
Project
```

---

# 20. 最终 UI 链

```text
Conversation
↓
Main Agent / Domain Agents
↓
State Candidates / Proposals
↓
State Reducer / Orchestrator
↓
Project Runtime
↓
ProjectViewModel
↓
Right Panel / Workspace
```

---

# 21. 推荐实际开发顺序

严格按以下顺序执行：

```text
01. Baseline 文档
02. Baseline Integration Tests
03. Main Prompt 瘦身
04. buildCapabilityPrompt 简化
05. FeatureProposal Protocol
06. Feature Agent 只分析
07. Feature Agent Eval
08. Proposal Adapter
09. 接旧 Action Executor
10. Feature CRUD 自动闭环
11. StateCandidate
12. State Promotion Policy
13. State Reducer
14. ProjectViewModel
15. 右侧面板切换数据源
16. Design Agent
17. Idea Brief
18. Blueprint
19. Recipe / Project Spec
20. Create Project Context Boundary
21. Initial Feature Candidates
22. Initial Features 统一走 Feature Agent
23. 0→1 E2E
24. Project Agent
25. Repo Scan
26. Project Snapshot
27. Repo → Feature Backlog E2E
28. Feature Contract
29. Coding Runtime
30. Verification
31. Context Manager
32. Token Budget
33. Workspace 最终收口
```

不要跳着做。

---

# 22. 每一步给 Codex 的统一任务模板

以后每一个 Task 都可以使用以下模板：

```text
你正在对 YINIAN 编排系统进行 V2.1 渐进式迁移。

本次只完成一个明确任务，不做额外重构。

【目标】
<本次唯一目标>

【当前实现】
<相关当前调用链 / 文件>

【期望结果】
<完成后必须成立的行为>

【允许修改范围】
- file A
- file B
- file C

【禁止修改】
- 无关模块
- Blueprint / Recipe 现有逻辑（除非本任务明确要求）
- Project Runtime 无关能力
- 大规模目录重构
- 未经要求新增抽象层

【实施原则】
- 优先最小修改
- 保持现有行为兼容
- 如果发现必须扩大范围，先停止并说明原因
- 不要顺便优化无关代码
- 不要重新设计整个编排系统

【验收标准】
1. ...
2. ...
3. ...
4. typecheck 通过
5. 相关 tests 通过

先分析现状并输出：
1. 当前真实调用链
2. 根因 / 缺口
3. 计划修改文件
4. 最小实现方案

先不要修改代码。
```

确认方案后再发送：

```text
方案确认。

按上述范围实施。
不要扩大修改范围。

完成后：
1. 运行相关 tests
2. 运行 typecheck
3. 检查 git diff
4. 逐条对应验收标准
5. 报告是否存在未解决风险

如果实现过程中发现需要修改禁止范围，停止并说明，不要自行扩大重构。
```

---

# 23. Codex Session 使用规则

为了控制 Token：

## 一个 Session 只完成一个 Task

完成后：

```text
commit
↓
结束 Session
```

下一个 Task 开新 Session。

---

## 不要每次要求重新理解整个 YINIAN

禁止：

```text
“先完整理解整个项目”
```

推荐：

```text
“只搜索和本任务直接相关的代码和依赖。”
```

---

## 文件预算

建议：

```text
主要文件 <= 8
```

如果超过：

```text
先说明原因
```

---

## 工具调用预算

如果出现：

```text
反复 grep
反复读取大量文件
开始探索无关模块
```

停止当前 Session。

---

# 24. 架构红线

以后任何代码修改都必须遵守：

## Main Agent

不能重新成为 God Agent。

---

## Domain Agent

只做专业判断，优先输出 Proposal。

---

## Orchestrator

不能重新承载业务语义。

---

## Action

不能重新成为所有业务能力的统一抽象。

---

## Project Runtime

必须是长期事实源。

---

## Chat History

不能成为项目长期状态。

---

## Right Panel

不能成为第二套状态系统。

---

## Feature

必须是产品演进单元，不是普通 Task。

---

## Coding Runtime

必须是短生命周期 Context。

---

# 25. 暂时不做

V2.1 第一阶段明确不做：

```text
完整 LangGraph
大型 Event Bus
开放式多 Agent 自由聊天
六七个常驻 Agent
一次性重写 Action 系统
一次性重写 Project Runtime
知识图谱
复杂向量 RAG
多 Coding Provider
自动 Release 全链路
高度复杂权限系统
```

先把四个 Milestone 跑通。

---

# 26. 四个真正的里程碑

## M1

```text
Natural Language
→ Feature Agent
→ Feature CRUD
→ Project Runtime
```

---

## M2

```text
Idea
→ Blueprint
→ Recipe
→ Project
→ Initial Features
```

---

## M3

```text
Repo
→ Project Snapshot
→ Feature Backlog
```

---

## M4

```text
Feature
→ Contract
→ Coding
→ Verify
→ Done
```

当 M1~M4 全部稳定，一念的核心骨架才算真正成立。

---

# 27. 最终判断标准

V2.1 成功不是：

```text
新增了多少 Agent
新增了多少状态
新增了多少文件
```

而是下面这些是否成立：

### 用户体验

用户只需要自然语言表达：

```text
“我想做一个……”
“这个功能改一下……”
“这个不要了……”
“把这个项目导进来继续做……”
```

不需要理解系统内部编排。

---

### 系统稳定性

```text
专业判断有明确 Owner
真实事实只有一个来源
Feature 不重复、不漂移
项目状态可追踪
重要决策不会靠 Prompt 记忆
```

---

### Coding 质量

```text
Feature Contract 明确
Coding Context 有限
Result 可验证
Builder 不能自己宣布完成
```

---

### Token 成本

项目越来越大时：

```text
Project Size ↑↑↑

单次 Task Context
不应同比例增长
```

成本主要跟：

```text
当前 Task Complexity
```

相关，而不是跟：

```text
整个 Project 历史长度
```

相关。

---

# 28. North Star

最终 YINIAN 应该表现为：

```text
用户很 Vibe
↓
系统很严谨

Conversation 连续
↓
Context 不连续

Project 长期存在
↓
Agent 短期工作

自然语言提出变化
↓
Feature 成为变化单位

Agent 负责判断
↓
Runtime 负责事实

Coding Agent 负责实现
↓
Verification 负责证明
```

最终一句话：

> **YINIAN 不是一个巨大 Prompt 驱动的 Coding Agent，而是一个以 Project 为长期状态、以 Feature 为演进单位、通过短生命周期专业 Agent 和 Coding Runtime 持续推进复杂软件落地的 AI 开发编排系统。**
