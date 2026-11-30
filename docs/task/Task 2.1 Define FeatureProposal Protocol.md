你正在继续实施 YINIAN 编排系统 V2.1。

当前状态：

* Phase 0 ✅
* Phase 1 ✅
* Pre-Phase-2 Protocol Robustness Fix ✅
* 现在进入 Phase 2

本次执行：

# Task 2.1 — Define FeatureProposal Protocol

## 一、目标

定义 Phase 2 后续 Feature Agent 使用的统一输出协议：

```text
FeatureProposal
```

它用于表达：

```text
Feature Agent
↓
对某个 Feature 变化请求做专业判断
↓
输出 Proposal
```

而不是直接修改 Project Runtime。

核心原则：

```text
Agent produces Proposal
not direct state mutation
```

本 Task 只建立这个协议。

不要实现 Feature Agent。
不要接 Action。
不要执行 Runtime mutation。

---

# 二、架构位置

V2.1 后续目标链路：

```text
Main Agent
↓
Feature Agent
↓
FeatureProposal
↓
Proposal Adapter
↓
Existing Action Pipeline
↓
Project Runtime
```

当前只实现：

```text
FeatureProposal
```

不实现后面的：

```text
Feature Agent
Proposal Adapter
Action mapping
Runtime execution
```

---

# 三、建议文件

优先：

```text
packages/protocol/src/proposal/feature-proposal.ts
```

如果当前 `packages/protocol` 已有明确目录/导出规范：

按现有结构做最小适配。

不要为了这个 Task 大规模调整 protocol 目录。

---

# 四、第一版协议

第一版保持最小。

目标结构：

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

# 五、字段语义

## operation

```ts
FeatureOperation
```

仅允许：

```text
create
update
delete
split
merge
continue
no_change
```

语义：

```text
create
创建新的 Feature

update
修改已有 Feature

delete
删除已有 Feature

split
把一个 Feature 拆分成多个 Feature

merge
合并多个 Feature

continue
继续当前 Feature，不改变 Feature 边界

no_change
无需产生 Feature 变化
```

本 Task 只定义 operation。

不要实现这些 operation 的执行行为。

---

## target_feature_id

```ts
target_feature_id?: string
```

用于指向已有 Feature。

第一版保持 optional。

不要在本 Task 做：

```text
operation=update 时必须 target_feature_id
operation=delete 时必须 target_feature_id
```

这类 operation-specific 复杂校验。

后续 Feature Agent / Proposal Adapter 阶段再逐步收紧。

---

## reason

```ts
reason: string
```

Feature Agent 为什么做出这个判断。

第一版为必填。

不要增加复杂 reason schema。

---

## confidence

```ts
confidence: number
```

表达 Agent 对 Proposal 判断的置信度。

保持 number。

除非当前项目已经有明确统一 confidence 规范，否则：

不要自行增加：

```text
min(0)
max(1)
percentage
enum
```

不要在本 Task 发明新的全局置信度标准。

---

## changes

```ts
changes?: unknown
```

用于 update / continue 等操作携带变化信息。

第一版故意保持：

```text
unknown
```

不要提前设计复杂：

```text
FeatureChangeSchema
FeaturePatch
JSON Patch
field-level discriminated union
```

---

## candidate

```ts
candidate?: unknown
```

用于 create / split / merge 等操作携带候选 Feature 数据。

第一版保持：

```text
unknown
```

不要提前绑定当前 Project Runtime Feature model。

这是为了避免：

```text
Domain Proposal Protocol
```

过早耦合：

```text
Runtime persistence model
```

---

## requires_clarification

```ts
requires_clarification?: boolean
```

表达当前判断是否还需要用户补充信息。

这里只定义字段。

不要同时设计：

```text
clarification_questions
blocking_reason
clarification_type
```

第一版不需要。

---

# 六、实现形式

先检查 `packages/protocol` 当前约定。

如果该包主要采用：

```text
Zod Schema
+
infer TypeScript type
```

则优先保持现有风格。

例如可以是：

```ts
export const FeatureOperationSchema = z.enum([
  "create",
  "update",
  "delete",
  "split",
  "merge",
  "continue",
  "no_change",
]);

export type FeatureOperation =
  z.infer<typeof FeatureOperationSchema>;

export const FeatureProposalSchema = z.object({
  operation: FeatureOperationSchema,
  target_feature_id: z.string().optional(),
  reason: z.string(),
  confidence: z.number(),
  changes: z.unknown().optional(),
  candidate: z.unknown().optional(),
  requires_clarification: z.boolean().optional(),
});

export type FeatureProposal =
  z.infer<typeof FeatureProposalSchema>;
```

如果当前 protocol 层对此类协议明确使用 interface/type：

也可以保持 interface。

优先级：

```text
现有 protocol package convention
>
个人偏好
```

但最终对外必须同时具备稳定 TypeScript 类型。

---

# 七、Canonical Protocol 原则

这个文件定义的是：

```text
FeatureProposal canonical protocol
```

所以它应该：

* 独立于具体 LLM Provider
* 独立于 Main Agent
* 独立于 Feature Agent 实现
* 独立于 Action Executor
* 独立于 Project Runtime persistence
* 可以被未来 Adapter 消费

不要出现：

```text
ChatActionKind
recommended_actions
next_action
pending_action
runtime mutation
```

这类旧链路字段。

---

# 八、不要做的事情

本 Task 禁止：

* 实现 Feature Agent
* 新增 `runFeatureAgent`
* 修改 Main Agent Prompt
* 修改 CHAT_BASE_PROMPT
* 修改 Feature intent 判断
* 修改 ChatTurnResult
* 修改 StatePatch
* 修改 Reasoner
* 修改 Action Policy
* 修改 Action Executor
* 修改 Project Runtime
* 实现 Proposal Adapter
* 把 Proposal 转换成 ChatAction
* 实现 create/update/delete/split/merge
* 修 Delete / Split 可达性
* 增加新的 Stage
* 增加 Agent routing
* 增加 clarification workflow
* 增加 Feature Contract
* 增加大量 Proposal metadata
* 增加 version / source / timestamp / trace_id / agent_id 等字段
* 重构 protocol 包

特别注意：

不要看到：

```text
changes?: unknown
candidate?: unknown
```

就顺手设计完整强类型。

第一版就是故意保持简单。

---

# 九、需要确认的导出

FeatureProposal 必须能被后续 server / agent 层正常 import。

例如：

```ts
import {
  FeatureProposal,
  FeatureProposalSchema,
  FeatureOperation,
} from "@yinian/protocol";
```

具体 import path 按当前 package 实际导出方式。

如果需要：

```text
packages/protocol/src/index.ts
```

或现有 barrel export 增加最小导出即可。

不要重构所有 exports。

---

# 十、测试要求

至少增加 FeatureProposal Protocol 单测。

如果 protocol 包已有 test 目录：

复用现有位置。

建议覆盖：

## Test 1 — create proposal 合法

```ts
{
  operation: "create",
  reason: "用户明确要求增加登录能力",
  confidence: 0.9,
  candidate: {
    name: "登录"
  }
}
```

应通过。

---

## Test 2 — update proposal 合法

```ts
{
  operation: "update",
  target_feature_id: "feature-login",
  reason: "用户希望登录方式改为验证码",
  confidence: 0.8,
  changes: {
    login_method: "otp"
  }
}
```

应通过。

---

## Test 3 — no_change 最小结构合法

```ts
{
  operation: "no_change",
  reason: "用户只是在查看当前功能",
  confidence: 0.95
}
```

应通过。

---

## Test 4 — 非法 operation reject

```ts
{
  operation: "rename"
}
```

应失败。

---

## Test 5 — reason 缺失 reject

应失败。

---

## Test 6 — confidence 缺失 reject

应失败。

---

## Test 7 — unknown payload 保持开放

验证：

```text
changes
candidate
```

可以接受当前未知结构。

不要因为测试需要给它们提前做强类型约束。

---

# 十一、Typecheck / Regression

执行：

```text
packages/protocol typecheck
```

以及现有：

```text
bun test
```

要求：

```text
0 new failures
0 new typecheck errors
```

如果 `apps/server` 仍有历史错误：

只确认没有因本 Task 新增错误。

不要顺手修。

---

# 十二、修改范围

预期修改尽量控制在：

```text
packages/protocol/src/proposal/feature-proposal.ts
packages/protocol/src/index.ts 或已有 proposal barrel
protocol test file
```

预计：

```text
2~3 个文件
```

如实际 package 结构需要略有不同可以调整，但不要超过合理最小范围。

---

# 十三、验收标准

只有全部满足才 PASS：

1. 存在 canonical `FeatureOperation`
2. operation 恰好包含：

```text
create
update
delete
split
merge
continue
no_change
```

3. 存在 canonical `FeatureProposal`
4. 必填字段只有：

```text
operation
reason
confidence
```

5. 以下字段为 optional：

```text
target_feature_id
changes
candidate
requires_clarification
```

6. `changes` / `candidate` 保持开放，不提前强类型化
7. 不包含 Action / Runtime / Stage 字段
8. 不实现 Feature Agent
9. 不实现 Proposal Adapter
10. 不修改 Main Agent
11. protocol 可正常 import
12. 单测通过
13. 全仓测试无回归
14. 0 new typecheck errors
15. git diff 无无关修改

---

# 十四、如果发现现有代码里已有类似 Proposal

如果搜索发现：

```text
FeatureProposal
FeatureChangeProposal
FeatureCandidateProposal
DomainProposal
```

不要直接新建重复协议。

先判断：

```text
是否已经是 V2.1 需要的 canonical FeatureProposal
```

如果只是旧实验代码或不同语义：

不要强行复用。

如果存在明显冲突：

停止并报告：

```text
NEEDS_REVIEW
```

不要自行做大规模迁移。

---

# 十五、最终输出报告

生成：

```text
docs/orchestration/migration/task-2.1-feature-proposal-report.md
```

至少包含：

## 1. Goal

Task 2.1 目标。

## 2. Existing Protocol Inspection

说明：

* protocol 当前组织方式
* 是否已有类似 Proposal
* 为什么采用 Schema / interface 当前实现方式

## 3. Final Protocol

列出最终：

```text
FeatureOperation
FeatureProposal
```

字段。

## 4. Files Changed

逐文件说明。

## 5. Tests

列出：

```text
protocol tests
full bun test
```

结果。

## 6. Typecheck

说明：

```text
0 new errors
```

## 7. Scope Review

明确：

```text
Feature Agent: NOT IMPLEMENTED
Proposal Adapter: NOT IMPLEMENTED
Action Integration: NOT IMPLEMENTED
Runtime Mutation: NOT IMPLEMENTED
```

## 8. Git Diff Review

确认无无关修改。

## 9. Final Result

最终输出：

```text
Task 2.1 Result: PASS | FAIL | NEEDS_REVIEW

FeatureProposal Protocol Ready: YES | NO

Can Enter Task 2.2: YES | NO

Recommended Next Step:
Task 2.2 — Feature Agent Analysis Only
```

本 Task 只定义 FeatureProposal Protocol。

不要实施 Task 2.2。
