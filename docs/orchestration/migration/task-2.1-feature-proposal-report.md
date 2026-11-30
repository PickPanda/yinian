# Task 2.1 — Define FeatureProposal Protocol

> YINIAN V2.1 · Phase 2.1
> 范围：仅定义 `FeatureProposal` canonical protocol。
> 不实现 Feature Agent / Proposal Adapter / Action mapping / Runtime execution。

## 1. Goal

定义 Phase 2 后续 Feature Agent 使用的统一输出协议 `FeatureProposal`。

核心原则：

```text
Agent produces Proposal
not direct state mutation
```

Feature Agent 对某个 Feature 变化请求做专业判断，输出 Proposal，而不是直接修改 Project Runtime。

本 Task 只建立协议层，不实现后续链路。

---

## 2. Existing Protocol Inspection

### 2.1 protocol 当前组织方式

`packages/protocol/src/` 按领域分目录：

```text
blueprint/  chat/  common/  feature/  flow/  idea/  project/  skill/
```

每个领域目录下：

- 领域文件（schema + 类型）
- `index.ts` barrel 重导出
- 测试以 `*.test.ts` 形式与源码同目录（参考 `packages/engine/src/chat/grounded-reply.test.ts`）

顶层 `packages/protocol/src/index.ts` 聚合所有领域 barrel。

### 2.2 实现风格

protocol 全量采用 **Zod Schema + `z.infer` TypeScript type** 风格，例如：

- [feature.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/feature/feature.ts) — `FeatureSchema` / `type Feature = z.infer<...>`
- [policy.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/feature/policy.ts) — `FlowModeSchema` / `type FlowMode = z.infer<...>`
- [status.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/feature/status.ts) — `FeatureStatusSchema` / `type FeatureStatus = z.infer<...>`

因此 Task 2.1 的 `FeatureProposal` 也采用 Zod Schema 形式以保持一致（`existing protocol package convention > 个人偏好`）。

### 2.3 是否已有类似 Proposal

代码侧搜索 `FeatureProposal | FeatureChangeProposal | FeatureCandidateProposal | DomainProposal | FeatureOperation` 仅命中 `docs/` 下的设计文档与 task 文档，**protocol 包内无任何同名协议代码**。无重复定义风险，无需迁移。

---

## 3. Final Protocol

[feature-proposal.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/proposal/feature-proposal.ts)：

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

export const FeatureProposalSchema = z.object({
  operation: FeatureOperationSchema,
  target_feature_id: z.string().optional(),
  reason: z.string(),
  confidence: z.number(),
  changes: z.unknown().optional(),
  candidate: z.unknown().optional(),
  requires_clarification: z.boolean().optional(),
});

export type FeatureOperation = z.infer<typeof FeatureOperationSchema>;
export type FeatureProposal = z.infer<typeof FeatureProposalSchema>;
```

### 字段语义

| 字段 | 必填 | 类型 | 用途 |
| --- | --- | --- | --- |
| `operation` | ✅ | `FeatureOperation` | Feature 边界变化动作（7 选 1） |
| `target_feature_id` | ❌ | `string` | 指向已有 Feature |
| `reason` | ✅ | `string` | 判断理由 |
| `confidence` | ✅ | `number` | Agent 置信度（无 min/max 约束） |
| `changes` | ❌ | `unknown` | update / continue 携带变化信息 |
| `candidate` | ❌ | `unknown` | create / split / merge 携带候选 Feature |
| `requires_clarification` | ❌ | `boolean` | 是否需要用户补充信息 |

### Canonical 原则

本协议：

- 独立于具体 LLM Provider
- 独立于 Main Agent
- 独立于 Feature Agent 实现
- 独立于 Action Executor
- 独立于 Project Runtime persistence
- 可被未来 Adapter 消费

不包含 `ChatActionKind / recommended_actions / next_action / pending_action / runtime mutation` 等旧链路字段。

---

## 4. Files Changed

| 文件 | 类型 | 说明 |
| --- | --- | --- |
| [packages/protocol/src/proposal/feature-proposal.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/proposal/feature-proposal.ts) | 新增 | canonical `FeatureOperation` + `FeatureProposal` (Zod + type) |
| [packages/protocol/src/proposal/index.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/proposal/index.ts) | 新增 | proposal barrel |
| [packages/protocol/src/proposal/feature-proposal.test.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/proposal/feature-proposal.test.ts) | 新增 | 7 组 protocol 单测（共 10 条 case） |
| [packages/protocol/src/index.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/index.ts) | 修改 | 新增 `export * from "./proposal"`（最小 barrel 扩展） |
| [packages/protocol/package.json](file:///Users/panda/Documents/Yinian/packages/protocol/package.json) | 修改 | 新增 `devDependencies: { "@types/bun": "^1.4.2" }`，用于 protocol test typecheck（对齐 engine 包惯例） |

未触碰：

- Feature Agent / Proposal Adapter / Action Executor / Project Runtime
- Main Agent Prompt / CHAT_BASE_PROMPT / Feature intent 判断
- ChatTurnResult / StatePatch / Reasoner / Action Policy
- 现有 protocol 各领域文件

---

## 5. Tests

### 5.1 protocol tests

```text
packages/protocol $ bun test src/proposal/feature-proposal.test.ts

10 pass
0 fail
18 expect() calls
Ran 10 tests across 1 file.
```

覆盖：

- Test 1 — create proposal 合法（保留 `candidate` 未知结构）
- Test 2 — update proposal 合法（保留 `changes` 未知结构）
- Test 3 — no_change 最小结构合法（optional 字段未出现）
- Test 4 — 非法 operation `rename` reject
- Test 5 — `reason` 缺失 reject
- Test 6 — `confidence` 缺失 reject
- Test 7 — unknown payload 保持开放：
  - `changes` 接受任意结构（含嵌套 / 数组 / 布尔）
  - `candidate` 接受任意结构
  - `changes` 与 `candidate` 可同时省略
- 额外：`FeatureOperationSchema.options` 恰好返回 7 个 canonical operation

### 5.2 full bun test

```text
repo $ bun test

96 pass
0 fail
217 expect() calls
Ran 96 tests across 11 files.
```

全仓 0 失败，无回归。

---

## 6. Typecheck

```text
packages/protocol $ bunx tsc --noEmit -p tsconfig.json
EXIT: 0
```

**0 new typecheck errors**。

说明：

- protocol tsconfig `include: ["src"]` 会扫到 `*.test.ts`，因此需要 `@types/bun` 才能让 `bun:test` import 通过类型检查。
- engine 包此前已用同款方案（`devDependencies: { "@types/bun": "^1.4.2" }` + `/// <reference types="bun" />`）。protocol 对齐此惯例，非新增设计。
- `apps/server` 若有历史 typecheck 错误（不在本 Task 检查范围内），未顺手修。

---

## 7. Scope Review

```text
Feature Agent:          NOT IMPLEMENTED
Proposal Adapter:       NOT IMPLEMENTED
Action Integration:     NOT IMPLEMENTED
Runtime Mutation:       NOT IMPLEMENTED
```

本 Task 仅定义 `FeatureProposal` canonical protocol，未实现任何后续执行链路。

未做的事项（节选自 Task 文档第八节）：

- 未实现 Feature Agent / 未新增 `runFeatureAgent`
- 未修改 Main Agent Prompt / CHAT_BASE_PROMPT / Feature intent 判断
- 未修改 ChatTurnResult / StatePatch / Reasoner / Action Policy / Action Executor
- 未修改 Project Runtime / 未实现 Proposal Adapter / 未把 Proposal 转换成 ChatAction
- 未实现 create / update / delete / split / merge 的执行行为
- 未修 Delete / Split 可达性
- 未增加新的 Stage / Agent routing / clarification workflow / Feature Contract
- 未增加 version / source / timestamp / trace_id / agent_id 等 metadata 字段
- 未重构 protocol 包
- 未对 `changes` / `candidate` 提前做强类型约束

---

## 8. Git Diff Review

本 Task 实际触及的文件：

```text
M packages/protocol/package.json                     (+3 行)
M packages/protocol/src/index.ts                     (+1 行)
?? packages/protocol/src/proposal/                   (3 个新文件)
```

仓库其余 modified 文件（`.env` / `bun.lock` / `apps/server/**` / `packages/engine/**` / `packages/protocol/src/chat/chat-turn.ts` 等）均为 Phase 1 / Pre-Phase-2 既有改动，与本 Task 无关，未顺手修。

无无关修改。

---

## 9. Final Result

```text
Task 2.1 Result: PASS

FeatureProposal Protocol Ready: YES

Can Enter Task 2.2: YES

Recommended Next Step:
Task 2.2 — Feature Agent Analysis Only
```

本 Task 只定义 FeatureProposal Protocol，未实施 Task 2.2。
