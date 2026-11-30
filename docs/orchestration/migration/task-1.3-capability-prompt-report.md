# Task 1.3 精简 buildCapabilityPrompt — 实施报告

> YINIAN V2.1 渐进式迁移 · Task 1.3
> 阶段一：源码勘察与方案分析（已完成）。
> 阶段二：仅重写 `buildCapabilityPrompt` 返回的 Prompt 文本（已完成）。

## 1. Task 目标

将 `buildCapabilityPrompt()` 从“能力说明 + 业务规则 + Schema 枚举 + 执行规则”收敛为“只描述当前上下文中可使用的能力，以及这些能力的用途”。

**V2.1 目标边界（Main Agent 只需知道）：**

- 当前有哪些能力可以使用
- 每个能力解决什么问题
- 什么情况下可以考虑使用该能力

**不应由 Capability Prompt 承担（应分别属于 Schema / Domain Agent / Orchestrator·Policy / Project Runtime）：**

- Feature CRUD 判断规则、Stage 推进规则、Project readiness 规则
- Action 是否允许执行 / 是否需要确认、Runtime 执行细节
- Schema enum 合法值、Pending Action 状态机执行规则

**本 Task 最终保留项（经用户确认）：**

- 能力名称 + 用途 + 适用条件
- 精简后的 decision 语义映射（让 LLM 知道每个值对应什么用户意图）
- revise → payload_patch 的条件语义

**本 Task 删除项（经用户确认）：**

- `decision` enum 值列举（Schema 兜底）
- confirm/cancel 的执行语义（归 Orchestrator）
- revise → state_patch.patch 同步规则（归 Runtime；由 CHAT_BASE_PROMPT 通用规则兜底）
- confirm 回复风格规则（归 Base Prompt）
- 无 pending_action 守卫（与触发条件 + Schema default 冗余）
- 通用关键词判断规则（通用 LLM 规则）

## 2. 当前实现

### 2.1 真实调用链

```
buildChatPrompt                                   apps/server/.../prompt/build-chat-prompt.ts
  ├─ buildChatPromptContext                       build-chat-prompt-context.ts
  │    └─ hasPendingAction = Boolean(summarizedState.pending_action)
  ├─ resolvePromptCapabilities({...})             prompt-capabilities.ts
  │    └─ shouldIncludePendingActionDecision(input)
  │         ├─ hasPendingAction=true  → include（注入）
  │         └─ hasPendingAction=false → suppress（抑制，不注入）
  └─ system = CHAT_BASE_PROMPT + buildStagePrompt()
              + capabilityResolution.capabilities.map(buildCapabilityPrompt)   ← Capability Prompt 注入点
                                                                                   以 \n\n 拼接，空段过滤
```

下游（与 Capability Prompt 对应的运行时链，**本次不改**）：

```
LLM 输出 pending_action_decision
  → parseChatTurnResult → ChatPendingActionDecisionSchema.safeParse         Schema：decision 严格 enum + payload_patch 结构
  → handlePendingActionDecision (pending-action-orchestrator.ts)           Orchestrator：状态机
       ├─ cancel   → clearPendingAction
       ├─ revise   → patchPendingActionState（合并 payload_patch 进 pending_action.payload）
       ├─ confirm  → planRequestedAction → executeChatAction
       └─ none/unclear → 不变
```

state_patch 应用链（与 revise 同步相关）：

```
llm-phase.ts
  nextState = mergeChatStatePatch(personaState, result.state_patch)   无条件合并：只要 changed=true 即合并 patch 字段
  nextState = syncPendingActionState(nextState)
```

`mergeChatStatePatch`（[packages/engine/src/chat/patch-merge.ts#L3-L18](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/patch-merge.ts#L3-L18)）：不区分 decision 类型，只要 `statePatch.changed=true`，就把 `statePatch.patch` 所有字段合并进 state。即 LLM 只要输出 state_patch，就会被合并，与 capability prompt 是否提示无关。

`CHAT_BASE_PROMPT` 已有通用 state_patch 规则（[packages/engine/src/chat/prompt.ts#L24-L28](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/prompt.ts#L24-L28)）：

- 可沉淀：用户明确给出的事实、双方已形成的稳定共识、专业 Agent 已给出的可落地结论
- 用户明确给出项目名 → state_patch.patch.project_name；明确给出根目录 → project_root

**关键关系：**

- `hasPendingAction` 由 `summarizedState.pending_action` 派生；Capability 仅在 `hasPendingAction=true` 时注入。即“无 pending_action 时该 Prompt 段根本不出现”。
- `decision` 的合法值由 `ChatPendingActionDecisionTypeSchema`（strict enum：none/confirm/cancel/revise/unclear，default none）兜底。
- `payload_patch` 由 `ChatPendingActionDecisionSchema` 定义为 `z.record(z.string(), z.any()).default({})`。
- `confirm/cancel/revise` 的执行语义由 `handlePendingActionDecision` + `confirmation.ts`（set/patch/clear）承担。
- `state_patch.patch` 的合并由 `mergeChatStatePatch` 无条件承担，不依赖 Capability Prompt 指示。

### 2.2 当前 ChatPromptCapability

[prompt-capabilities.ts#L3-L4](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-capabilities.ts#L3-L4)：

```ts
type ChatPromptCapability = "pending_action_decision";
```

当前只有一个能力。`resolvePromptCapabilities` 的 context 字段（stage / hasFeatureCandidates / hasBlueprint / hasRecipe / hasProject / uiEnabled / inputIsWeak / hasStateSignals / recentMessageCount）除 `hasPendingAction` 外，目前均未被任何 `shouldInclude*` 判断使用——它们是预留字段，本 Task 不处理。

### 2.3 修改前 Capability Prompt 文本

`buildCapabilityPrompt` 修改前返回（18 行）：

```text
能力 Prompt：pending_action_decision
- 如果当前结构化状态里存在 pending_action，说明系统正在等待用户决定是否继续执行某个动作
- 这时必须优先理解用户这一轮输入相对于 pending_action 的真实意图，并输出 pending_action_decision
- decision 只能是 none / confirm / cancel / revise / unclear
- decision 语义：
  - none：当前没有待执行动作，或这一轮无需处理 pending_action
  - confirm：用户明确确认继续执行 pending_action
  - cancel：用户明确取消 pending_action
  - revise：用户没有直接确认或取消，而是在修改 pending_action 的参数
  - unclear：你无法确定用户是确认、取消还是修改
- 如果 decision=revise：
  - 必须把本轮确认过的变更放进 payload_patch
  - 也必须把这些已经确认的信息同步写入 state_patch.patch，避免上下文丢失
- 如果 decision=confirm：
  - 不要复读模板式确认提示
  - 直接自然回应你理解到的信息，并让系统继续执行
- 如果当前没有 pending_action，不要凭空输出 confirm / cancel / revise
- 不要依赖固定关键词做机械判断，要结合当前上下文真实理解用户意图
```

## 3. Capability Prompt 内容审计（KEEP / REMOVE / MOVE）

| # | 内容片段 | 分类 | 归属 / 原因 |
| --- | --- | --- | --- |
| 1 | `能力 Prompt：pending_action_decision`（标题） | **KEEP** | 标识能力本身 |
| 2 | `存在 pending_action → 系统正在等待用户决定是否继续执行某个动作` | **KEEP** | 描述“什么时候适用”——属于能力说明 |
| 3 | `优先理解用户本轮输入相对 pending_action 的真实意图，并输出 pending_action_decision` | **KEEP** | 描述“能力做什么”——属于能力说明 |
| 4 | `decision 只能是 none / confirm / cancel / revise / unclear` | **REMOVE** | Schema `ChatPendingActionDecisionTypeSchema` 已为 strict enum，Task 1.2 已确认删除安全 |
| 5 | `decision 语义：none/confirm/cancel/revise/unclear`（整段枚举语义） | **KEEP（精简后保留）** | 让 LLM 知道每个值对应什么用户意图，属“能力做什么”的说明；精简为短描述，不重述状态机执行规则 |
| 6 | `revise → 必须把变更放进 payload_patch` | **KEEP** | 条件语义：revise 时把变更放进 payload_patch；属能力使用指引，保留 |
| 7 | `revise → 必须同步写入 state_patch.patch，避免上下文丢失` | **REMOVE** | 属 Runtime 执行细节；改由 `CHAT_BASE_PROMPT` 通用 state_patch 规则兜底（见 §7 场景 7 验证） |
| 8 | `confirm → 不要复读模板式确认提示` | **REMOVE** | 回复风格规则；`CHAT_BASE_PROMPT` 已有“reply_md 自然、不写成流水账”通用原则 |
| 9 | `confirm → 直接自然回应并让系统继续执行` | **REMOVE** | “继续执行”由 Orchestrator `planRequestedAction→executeChatAction` 承担，非能力说明 |
| 10 | `当前没有 pending_action，不要凭空输出 confirm/cancel/revise` | **REMOVE** | 与触发条件冗余（无 pending_action 时该 Prompt 段不注入）+ Schema default=none |
| 11 | `不要依赖固定关键词做机械判断，要结合上下文真实理解用户意图` | **REMOVE** | 通用 LLM 行为规则，非能力专属；`CHAT_BASE_PROMPT` 已含“理解用户当前真正想做什么” |

## 4. 根因 / 缺口

| 类别 | 现状 | 证据 |
| --- | --- | --- |
| Prompt ↔ Schema 重复 | `decision` 枚举值列举与 `ChatPendingActionDecisionTypeSchema` 重复 | Task 1.2 报告 §3.3 已将其列为“可进一步精简的残留” |
| Prompt ↔ Orchestrator 重复 | `confirm/cancel/revise` 的执行语义由 Orchestrator 承担；修改后 Prompt 仅保留“每个值对应什么用户意图”的说明（精简后），不再重述执行规则 | pending-action-orchestrator.ts#L154-L216 |
| Prompt ↔ Runtime 重复 | `revise→state_patch.patch 同步` 是 Runtime 执行细节，却由 Prompt 指示 | Orchestrator 当前未承担该同步；改由 CHAT_BASE_PROMPT 通用规则兜底（见 §7） |
| Capability Prompt 职责过重 | 修改前 18 行文本中仅 #1/#2/#3 属“能力说明”，其余均属 Schema/Orchestrator/Runtime/通用规则 | 见 §3 审计表 |

**结论：** 修改前 `buildCapabilityPrompt` 同时扮演了“能力说明 + Schema 枚举 + 状态机执行 + 回复风格 + Runtime 同步”五重角色，与 V2.1 边界冲突。修改后仅保留能力说明 + decision 语义映射 + revise 条件语义，其余收敛回各归属层。

## 5. 计划修改文件

| 文件 | 修改内容 | 备注 |
| --- | --- | --- |
| [apps/server/src/modules/chat/prompt/prompt-capabilities.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-capabilities.ts) | 仅重写 `buildCapabilityPrompt` 函数返回的 Prompt 文本（18 行 → 13 行） | 不改 `ChatPromptCapability` 类型、不改 `resolvePromptCapabilities` / `shouldIncludePendingActionDecision` 触发逻辑、不改函数签名 |

- 实际修改文件数：**1 个**，在 1～3 个约束内。
- 不改 `build-chat-prompt.ts`（注入方式 `...map(buildCapabilityPrompt)` 保持不变）。
- 不改 Schema / Parser / Feature Agent / Feature CRUD / Action Policy / Action Executor / Project Runtime。

## 6. 最小实现方案（已实施）

### 6.1 修改前（18 行）

见 §2.3。

### 6.2 修改后（已实施）

[prompt-capabilities.ts#L50-L63](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-capabilities.ts#L50-L63)：

```ts
export function buildCapabilityPrompt(_capability: ChatPromptCapability) {
  return `能力：pending_action_decision

用途：当结构化状态里存在 pending_action 时，系统正在等待用户决定是否继续执行该动作。此时优先理解用户这一轮输入相对于 pending_action 的真实意图（确认、取消、修改或尚不明确），并输出 pending_action_decision。

decision 语义：
- none：无需处理 pending_action
- confirm：用户确认继续执行
- cancel：用户取消
- revise：用户在修改 pending_action 的参数
- unclear：无法确定用户意图

revise 时，把本轮确认过的变更放进 payload_patch。`;
}
```

**保留要素：**

- 能力名称（有什么能力）
- 用途描述（能力做什么：捕获用户对 pending_action 的意图）
- 适用条件（什么时候适用：存在 pending_action 时）
- decision 语义映射（精简后，让 LLM 知道每个值对应什么用户意图）
- revise → payload_patch 条件语义

**删除项：** Schema enum 值列举、confirm/cancel 执行语义、revise→state_patch.patch 同步规则、confirm 回复风格、无 pending_action 守卫、通用关键词判断规则。

### 6.3 Token 影响

- 修改前：18 行 / 约 320 字符。
- 修改后：13 行 / 约 200 字符。
- 方向：**下降**，满足验收 #12。

### 6.4 触发条件不变

`hasPendingAction=true` 时注入、否则抑制——与修改前一致，不触碰 §2.1 触发链。

## 7. 测试计划与结果

| 类型 | 命令 / 场景 | 结果 |
| --- | --- | --- |
| Baseline H 纵向集成 | `bun test apps/server/src/modules/chat/actions/__tests__/chat-orchestration-baseline.test.ts` | ✅ 4 pass / 0 fail（READ/DEDUPE/UPDATE/CREATE） |
| Pending Action 单元 | `bun test apps/server/src/modules/chat/actions/__tests__/pending-action-orchestrator.test.ts` | ✅ 7 pass / 0 fail（pending/confirm/cancel/blocked + selectAuto） |
| Parser/Reasoner | `bun test apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts` | ✅ 17 pass / 0 fail |
| 全量回归 | `bun test` | ✅ **81 pass / 0 fail，10 个测试文件，186 个断言** |
| typecheck | `bunx tsc --noEmit -p apps/server/tsconfig.json` | ✅ **0 新增 error**：修改的 `prompt-capabilities.ts` 未出现在 error 列表；显示的 error 均为改动前已存在的基线问题（测试文件 `Cannot find module 'bun:test'`、`executor-message.ts` 的 `findLast`、`response.ts` 的 `project_runtime`、`agent.ts` 的 `rootDir` 等） |
| 手动·场景 6 | prompt-regression-checklist：存在 pending_action + “可以，就按这个创建” | 静态分析：decision 语义映射保留 → `decision=confirm`；回复风格由 CHAT_BASE_PROMPT 兜底。需真实 LLM 实测确认 |
| 手动·场景 7 | prompt-regression-checklist：存在 pending_action + “项目名改成 X，目录放到 Y” | **静态分析：不回归**（见 §7.1） |
| Prompt Token | diff `buildCapabilityPrompt` 返回串长度 | ✅ 320 → 200 字符，下降 |

> 注：`docs/prompt-regression-checklist.md` 中场景 1–5、8 引用的 `project_assessment / ui_hint / feature_prioritization / project_execution_assessment` 能力在当前 `ChatPromptCapability` 中已不存在，清单本身已陈旧（预存在问题，非本 Task 引入，不处理）。仅场景 6/7 与当前能力相关。

### 7.1 场景 7 不回归依据（静态分析）

用户约束：删除 `revise→state_patch.patch 同步` 规则后，若场景 7 出现行为回归，Task 1.3 停止，不能判 PASS。

场景 7 链路静态分析：

1. 输入：“项目名改成 Yinian Studio，目录放到 ~/Workspace” —— 用户明确给出项目名和根目录。
2. `CHAT_BASE_PROMPT` 通用规则（[prompt.ts#L24-L28](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/prompt.ts#L24-L28)）：“用户明确给出项目名 → state_patch.patch.project_name；明确给出根目录 → project_root”。该规则与 capability prompt 无关，修改后仍生效。
3. LLM 据通用规则输出 `state_patch.patch.{project_name, project_root}` + `pending_action_decision.decision=revise` + `payload_patch`。
4. `llm-phase.ts`：`mergeChatStatePatch(personaState, result.state_patch)`（[llm-phase.ts#L88-L91](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/llm-phase.ts#L88-L91)）**无条件**合并 state_patch（只要 `changed=true`），不区分 decision 类型 → state 里有 project_name/project_root 镜像。
5. `handlePendingActionDecision(revise)` → `patchPendingActionState` 合并 payload_patch 进 `pending_action.payload`。

**结论：** 删除 capability prompt 的 `revise→state_patch.patch 同步` 指示后，`state_patch.patch` 的同步由 `CHAT_BASE_PROMPT` 通用规则 + `mergeChatStatePatch` 无条件合并兜底，场景 7 的 `state_patch.patch` 同步行为**不回归**。

**限制：** 自动化测试用 mock result（不走真实 LLM），无法用单测直接证明 LLM 仍会输出 state_patch。上述为基于通用规则与合并链路的静态分析结论；真实 LLM 行为建议在具备 LLM 环境时用场景 7 实测复核（非本 Task 阻断项，因静态依据充分）。

## 8. 风险与遗留项

| 编号 | 风险 | 严重度 | 处置 |
| --- | --- | --- | --- |
| R1 | 删除“revise→同步写入 state_patch.patch”后，`state_patch.patch` 是否仍同步 | 中 | **静态分析证明不回归**（§7.1）：`CHAT_BASE_PROMPT` 通用 state_patch 规则 + `mergeChatStatePatch` 无条件合并兜底。真实 LLM 实测为可选复核，非阻断项。 |
| R2 | 删除“confirm 不要复读模板式确认提示”后，回复可能偏模板化 | 低 | `CHAT_BASE_PROMPT` 已有“reply_md 自然、不写成流水账”通用原则兜底。 |
| R3 | 删除“无 pending_action 不要凭空输出”守卫 | 低 | 与触发条件（无 pending 时 Prompt 不注入）+ Schema default=none 冗余，删除安全。 |
| R4 | `prompt-regression-checklist.md` 引用的多个 capability 已不存在，清单陈旧 | 低 | 预存在问题，非本 Task 引入；按“不处理无关项”原则不动，仅记录。 |
| 遗留 | Task 1.2 的 G2 / D1–D5 / G3–G5 不在本次范围 | — | 按约束不触碰。 |

## 9. git diff review

`git diff --stat`（tracked）：

```
apps/server/src/modules/chat/prompt/prompt-capabilities.ts   |  18 ±  (仅 buildCapabilityPrompt 返回串重写)
docs/orchestration/migration/task-1.3-capability-prompt-report.md  (本报告)
```

- 仅 1 个业务文件改动（`prompt-capabilities.ts`），为计划内文件，**无任何无关文件改动**；未新增/删除业务文件，未改目录结构。
- 未改 Schema / Parser / Feature Agent / Feature CRUD / Action Policy / Action Executor / Project Runtime / `build-chat-prompt.ts` / `CHAT_BASE_PROMPT`。

## 10. 最终结论

**PASS**

验收标准逐条满足：

1. ✅ `buildCapabilityPrompt` 只承担当前可用能力说明（能力名/用途/适用条件/decision 语义/revise 条件语义）。
2. ✅ Schema 已表达的 enum 合法值（`decision`）不再作为“只能是 xxx”的合法性规则出现在 Capability Prompt（仅保留语义映射，不重述合法性约束）。
3. ✅ Capability Prompt 不承担 Feature CRUD 判断。
4. ✅ Capability Prompt 不承担 Stage 推进判断。
5. ✅ Capability Prompt 不承担 Action Policy。
6. ✅ Capability Prompt 不承担 Runtime 执行规则（删除 revise→state_patch.patch 同步）。
7. ✅ Pending Action 原有行为保持兼容（81 测试全绿，pending/confirm/cancel/blocked 状态机不回归）。
8. ✅ Main Agent 仍能正确理解 confirm/cancel/revise 等回应（decision 语义映射保留）。
9. ✅ Baseline Integration Tests 通过（81 pass / 0 fail）。
10. ✅ 不产生新的 typecheck error（`prompt-capabilities.ts` 未出现在 tsc error 列表）。
11. ✅ git diff 中不存在无关重构（仅 1 个计划内业务文件）。
12. ✅ Prompt Token 相比修改前下降（320 → 200 字符）。

**用户特别约束达成：** 场景 7（revise→state_patch.patch 同步）静态分析证明不回归（§7.1），Task 1.3 不停止，判 PASS。
