# Task 1.2 Schema 约束替代 Prompt 约束 — 审计与实施报告

> YINIAN V2.1 渐进式迁移 · Task 1.2
> 阶段一（已完成）：源码勘察与方案分析，结论 NEEDS REVIEW。
> 阶段二（本次）：仅实施唯一阻断项 **G1**（questions.critical <= 2 迁移为 Parser + Schema 约束），未触碰 G2 / D1–D5 / G3–G5。

## 1. Task 目标

审查 `ChatTurnResultSchema` 及相关子 Schema，确认凡是可以通过 Schema 确定性表达的数据合法性约束，都由 Schema 承担，而不是依赖 Prompt。

**职责边界（本次审计基线）：**

- Schema 只负责："这个输出是否合法？"
- Agent / Orchestrator 负责："当前应该输出什么 / 做什么？"
- 不应放进 Schema 的业务判断：Feature CRUD 判断、Agent 路由、Stage 推进、Action 是否执行、Project readiness、状态晋升逻辑。

## 2. 源码勘察结论

### 2.1 当前 ChatTurnResultSchema 结构

主 Schema 定义于 [packages/protocol/src/chat/chat-turn.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts#L404-L460)，由 8 个子 Schema 文件组合而成：

| 子 Schema | 文件 | 关键字段 |
| --- | --- | --- |
| `ChatStageSchema` / `ChatStageMetaSchema` | [stage.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/stage.ts) | stage（带 legacy preprocess）、readiness |
| `ChatProjectModeSchema` | [project-mode.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/project-mode.ts) | project_mode |
| `ChatConversationStageSchema` | [conversation-stage.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/conversation-stage.ts) | conversation_stage |
| `ChatStatePatchSchema` | [state-patch.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/state-patch.ts) | changed / confidence / patch |
| `ChatProjectFactsSchema` | [project-facts.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/project-facts.ts) | project_exists / project_source |
| `ChatIterationFactsSchema` | [iteration-facts.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/iteration-facts.ts) | active_feature / blockers |
| `ChatAgentResultListSchema` | [agent-result.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/agent-result.ts) | agent / status / artifacts |
| `ChatDelegationIntentListSchema` | [agent-delegation.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/agent-delegation.ts) | agent / input_scope |

`ChatTurnResultSchema` 顶层字段（[chat-turn.ts#L404-L460](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts#L404-L460)）：
`reply_md / stage / stage_meta / project_mode / conversation_stage / clarity / maturity / state_patch / project_facts / iteration_facts / agent_results / questions / next_action / interaction_mode / feature_intent_type / reasoning_summary / ui_hint / recommended_actions / pending_action_decision / delegation_intents / action_buttons`。

解析链路（[result-parser.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser.ts)）：LLM 原始输出 → `normalizeChatTurnResultPayload`（parser 归一化）→ `ChatTurnResultSchema.safeParse`。即 parser 在 Schema 校验前先做归一化。

### 2.2 已有 Schema 约束（已由 Schema 承担，状态良好）

| 检查项 | Schema 约束 | 结论 |
| --- | --- | --- |
| `interaction_mode` | `ChatInteractionModeSchema` = strict enum（discussion / advice_requested / action_requested） | ✅ 严格 enum |
| `feature_intent_type` | `ChatFeatureIntentTypeSchema` = strict enum（none / read / govern / execute） | ✅ 严格 enum |
| `next_action` | `ChatNextActionSchema` = strict enum（5 值） | ✅ 严格 enum |
| `pending_action_decision.decision` | `ChatPendingActionDecisionTypeSchema` = strict enum（none / confirm / cancel / revise / unclear） | ✅ 严格 enum |
| `delegation_intents.agent` | `ChatSubAgentKindSchema` = strict enum | ✅ 严格 enum |
| `delegation_intents.input_scope` | `ChatDelegationInputScopeSchema` = strict enum | ✅ 严格 enum |
| `agent_results.agent` | 复用 `ChatSubAgentKindSchema` | ✅ 严格 enum |
| `agent_results.status` | `ChatAgentExecutionStatusSchema` = strict enum（completed / blocked / skipped） | ✅ 严格 enum |
| `recommended_actions` | `.max(3)` | ✅ 有上限 |
| `recommended_actions.priority` | `ChatActionPrioritySchema` = strict enum（p0 / p1 / p2） | ✅ 严格 enum |
| `recommended_actions.kind` | `ChatActionKindSchema` = strict enum（15 值） | ✅ 严格 enum |
| `clarity` / `maturity` | `.min(0).max(100)` | ✅ 0-100 |
| `state_patch.confidence` | `.min(0).max(1).default(0.8)` | ✅ 0-1 |
| `state_patch.changed` | `z.boolean()`（必填，无 default） | ✅ 结构合法 |
| `state_patch.patch` | object，default `{}`，字段类型完整 | ✅ 结构合法 |
| `ui_hint.visible_sections` | `.max(6)` | ✅ 有上限 |
| `feature_prioritization.ranked_features` | `.max(5)` | ✅ 有上限 |
| `stage` | strict enum + legacy preprocess | ✅ 严格 enum |
| `conversation_stage` / `project_mode` / `project_source` / `project_execution_status` / `feature_priority_readiness` | 各自 strict enum | ✅ 严格 enum |
| `ui_hint.mode / primary_focus / section_id / emphasis / summary_variant` | 各自 strict enum | ✅ 严格 enum |

**结论：所有 enum 字段均已由 Schema 承担，Task 1.1 从 Prompt 删除 enum 列表是安全的——Schema 能接住。**

## 3. 发现的问题

### 3.1 缺失的确定性约束（Schema 没接住）

| 编号 | 问题 | 现状 | 严重度 |
| --- | --- | --- | --- |
| G1 | `questions.critical` 无 `.max(2)` | Prompt 第 37 行写 "critical 最多 2 个"，但 Schema 仅为 `z.array(z.string()).default([])`；parser `normalizeChatQuestions` 也不截断 critical。LLM 输出 3+ 个 critical 时**无任何层兜住**。 | **必须改（本次已实施 ✅）** |
| G2 | `delegation_intents` 无 `.max(3)` | Schema 为 `z.array(...).default([])`；上限仅由 parser `normalizeDelegationIntents` 的 `.slice(0,3)` 保证。Schema 无 backstop。 | 建议改 |
| G3 | `action_buttons` 无 `.max(3)` | Schema 为 `z.array(...).default([])`；上限仅由 `buildReasonedActionButtons` 的 `.slice(0,3)` 保证。该字段为系统派生（非 LLM 输出）。 | 暂不改 |
| G4 | `ChatFeatureSnapshotItemSchema.status` 为 `z.string()` | 已有 `FeatureStatusSchema`（draft/active/running/blocked/done/failed/pending/skipped）可复用，但快照字段未约束。注意：该 Schema 不属于 `ChatTurnResultSchema`，且由系统从已校验 Feature 记录填充。 | 暂不改 |
| G5 | `ChatAgentArtifactRefSchema.kind` 为 `z.string()` | 无对应 canonical enum。`ArtifactKindSchema`（common/artifact.ts）值集为 file/doc/json/intake/spec/plan/strategy/build/review/test/debug/blueprint/idea，**不含 recipe / feature**，无法直接复用。 | 暂不改（需设计） |

### 3.2 重复 / 漂移的 enum 定义

| 编号 | 问题 | 位置 | 严重度 |
| --- | --- | --- | --- |
| D1 | `flow_id` enum 重复定义 | Schema 侧 `BuiltinFlowIdSchema`（[flow.ts#L3](file:///Users/panda/Documents/Yinian/packages/protocol/src/flow/flow.ts#L3)）= development/design/research/content；parser 侧 `normalizeFeatureCandidate` 硬编码同样 4 个字面量（[result-parser-action-normalizers.ts#L59-L65](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts#L59-L65)）。当前值一致，但 parser 未复用 Schema，新增 flow 时 parser 不会跟进。 | 建议改 |
| D2 | `ChatStage` legacy 映射重复 | Schema preprocess 内 `LEGACY_CHAT_STAGE_MAP`（[stage.ts#L11-L17](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/stage.ts#L11-L17)）与 engine `LEGACY_STAGE_MAP`（[rules.ts#L17-L23](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/stage/rules.ts#L17-L23)）内容完全相同，两处维护。 | 建议改 |
| D3 | `next_action` legacy 别名 Schema/parser 不一致 | parser `normalizeChatNextAction` 接受 legacy 别名 `continue_exploration` / `continue_discussion` → continue_chat（[result-parser-action-normalizers.ts#L221-L223](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts#L221-L223)）；但 `ChatNextActionSchema` 的 preprocess 不识别这些别名。即 parser 支持值是 Schema 的超集，二者不一致。 | 建议改 |
| D4 | `recommended_actions.priority` parser 重复校验 | parser `normalizeRecommendedActions` 硬编码 "p0"/"p1"/"p2"（[result-parser-action-normalizers.ts#L89-L92](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts#L89-L92)），未复用 `ChatActionPrioritySchema`。 | 建议改 |
| D5 | Feature executor action 集合多处定义 | reasoner `isFeatureExecutorAction`（含 read_feature_list，[reasoner.ts#L187-L194](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/reasoner.ts#L187-L194)）、parser `isFeatureExecuteAction`（不含 read_feature_list，[result-parser.ts#L338-L344](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser.ts#L338-L344)）、action-executor `isExecutorAction`（8 种，[action-executor.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-executor.ts)）。三处定义语义不同但命名相近，易误读。 | 暂不改（语义本不同） |

### 3.3 Prompt 已删除约束是否被 Schema 接住

- Task 1.1 已从 `CHAT_BASE_PROMPT` 删除所有 enum 值列举。逐项核对：`interaction_mode / feature_intent_type / next_action / pending_action_decision.decision / delegation_intents.agent` 的 enum 约束**全部已由 Schema 承担**，删除安全。
- **唯一残留**：Prompt 第 37 行仍保留 "critical 最多 2 个" 这一确定性数量约束，而 Schema 未接住（见 G1）。这正是本次迁移要补的缺口。
- Prompt 中 "delegation_intents.agent 使用 Schema 允许的值" 是指向 Schema 的引用，非重复约束，保留合理。
- `prompt-capabilities.ts` 中 "decision 只能是 none / confirm / cancel / revise / unclear" 与 Schema 一致，未漂移；但严格说该 enum 列举可由 Schema 兜底，prompt 可进一步精简（属后续 Task，不在本次范围）。

## 4. 建议项

### 4.1 必须改（1 项）

| 编号 | 改动 | 影响文件 | 风险 |
| --- | --- | --- | --- |
| G1 | `questions.critical` 增加 `.max(2)` | [chat-turn.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts#L420-L427) | 低。parser 不截断 critical，加 max 后若 LLM 输出 >2 会触发 Schema 校验失败回退到 extractJson 二次解析；更稳妥的做法是同时让 `normalizeChatQuestions` 截断到 2（与 recommended_actions/delegation_intents 的 parser 模式一致），再由 Schema 兜底。注意 default 仍需保持 `[]`。 |

### 4.2 建议改（5 项）

| 编号 | 改动 | 影响文件 | 风险 |
| --- | --- | --- | --- |
| G2 | `ChatDelegationIntentListSchema` 增加 `.max(3)` | [agent-delegation.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/agent-delegation.ts#L35-L37) | 低。parser 已 slice(0,3)，Schema 加 max 仅作 backstop，不改变现有行为。 |
| D1 | parser `normalizeFeatureCandidate` 改为复用 `BuiltinFlowIdSchema.safeParse` | [result-parser-action-normalizers.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts#L59-L65) | 低。值集当前一致，复用后消除漂移风险。 |
| D2 | 统一 `ChatStage` legacy 映射为单一来源（建议以 protocol schema 的 `LEGACY_CHAT_STAGE_MAP` 为真源，engine 复用导出值） | [stage.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/stage.ts#L11-L17)、[rules.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/stage/rules.ts#L17-L23) | 中。需确认 engine 不再独立维护副本；改动跨 package，需跑 stage 相关测试。 |
| D3 | `next_action` legacy 别名收口：要么把别名映射下沉到 `ChatNextActionSchema` preprocess（与 stage 一致），要么从 parser 移除别名支持（若确认 LLM 不再产出旧值） | [chat-turn.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts#L122-L130)、[result-parser-action-normalizers.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts#L216-L226) | 中。需确认无线上 LLM 仍输出 `continue_exploration`/`continue_discussion`；建议保留下沉到 schema preprocess 的方案以保持兼容。 |
| D4 | parser `normalizeRecommendedActions` 改为复用 `ChatActionPrioritySchema.safeParse` | [result-parser-action-normalizers.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts#L89-L92) | 低。值集当前一致，纯去重。 |

### 4.3 暂时不改（4 项）

| 编号 | 原因 |
| --- | --- |
| G3 `action_buttons.max(3)` | 字段为系统派生（`buildReasonedActionButtons` 已 slice），非 LLM 输出；加 Schema max 价值低，且若后续策略调整可能产生反作用。 |
| G4 `ChatFeatureSnapshotItemSchema.status` | 不属于 `ChatTurnResultSchema`；由系统从已校验 Feature 记录填充，紧约束收益小。 |
| G5 `ChatAgentArtifactRefSchema.kind` | 无合适 canonical enum 可直接复用（`ArtifactKindSchema` 缺 recipe/feature），需先设计 agent artifact kind 域，超出本次范围。 |
| D5 Feature executor action 集合 | 三处语义本不同（含/不含 read、executor 全集），非简单重复；如要统一需先抽象 "Feature executor kind" 概念，属重构范围。 |

## 5. 实际修改文件（G1 实施）

共 4 个文件，全部限定在 G1 范围内，未触碰禁止清单中的任何项。

| 文件 | 修改内容 |
| --- | --- |
| [packages/protocol/src/chat/chat-turn.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts#L421) | `questions.critical` 由 `z.array(z.string()).default([])` 改为 `z.array(z.string()).max(2).default([])`。Schema 作为最终确定性 backstop。 |
| [packages/engine/src/chat/parser/result-parser-normalizers.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-normalizers.ts#L10-L26) | `normalizeChatQuestions` 增加兼容性归一化：`critical` 为数组时 `.slice(0, 2)` 只保留前 2 个；非数组时原样透传，交给 Schema 判定类型合法性。`optional` / `suggested_focus` 行为不变。 |
| [packages/engine/src/chat/prompt.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/prompt.ts#L37) | 删除回复原则中的 `critical 最多 2 个，` 子句。该行变为 `questions：optional 可多个，suggested_focus 只 1 个当前最值得讨论的问题`。未改动其他 Prompt 文本。 |
| [apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts) | 新增 5 个测试（复用既有文件，未新建测试文件）：parser 超量截断保留前 2 个、parser 恰好 2 个不变、parser 缺省空数组兼容；Schema backstop 直接判定 3 个非法、2 个合法。 |

解析链路保持不变：`LLM Output → Parser Normalize（截断兼容）→ ChatTurnResultSchema.safeParse（max(2) 终判）`。

## 6. 测试结果

- 目标测试文件：`bun test apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts` → **17 pass / 0 fail**（含新增 5 个）。
- 全仓回归：`bun test` → **81 pass / 0 fail，10 个测试文件，186 个断言**。原有 ChatTurnResult 行为（Feature read/dedupe 补全、intent 路由、reasoner 收口、orchestration 纵向集成、feature runtime mutation）全部保持兼容。

## 7. typecheck 结果

- `bunx tsc --noEmit -p packages/protocol/tsconfig.json` → **通过，0 error**。
- `bunx tsc --noEmit -p packages/engine/tsconfig.json` → **通过，0 error**。
- `bunx tsc --noEmit -p apps/server/tsconfig.json` → 存在 **39 个改动前已存在的基线 error**（全部测试文件 `Cannot find module 'bun:test'` 的环境类型配置问题，以及 `executor-message.ts` / `response.ts` / 既有 orchestration 测试中的历史类型问题）。
  - 已用 `git stash` 对比验证：改动前/后 tsc 错误清单 **逐字节相同（39 == 39，diff 无差异）**，本次改动 **0 新增类型错误**。
  - 仓库无 typecheck script，测试以 `bun:test` 运行时为准；该基线问题属既有环境配置，不在本次范围内，未做处理。
- `biome check` 因仓库 biome 配置含当前版本不识别的 `tailwindDirectives` 键而无法启动（改动前即如此），属既有环境问题；本次代码风格与同文件既有写法一致。

## 8. git diff review

`git diff --stat`（tracked）：

```
apps/server/.../parser-reasoner-baseline.test.ts   | 65 ++++++++  (新增 5 测试)
packages/engine/.../result-parser-normalizers.ts   |  3 +       (critical slice)
packages/engine/src/chat/prompt.ts                  | 见下方说明
packages/protocol/src/chat/chat-turn.ts             |  2 +-      (.max(2))
```

- 4 个业务文件全部是 G1 计划内文件，**无任何无关文件改动**；未新增/删除文件，未改目录结构，未改 Feature CRUD / Agent 路由 / Stage / Action Policy / Project Runtime / buildCapabilityPrompt。
- `prompt.ts` 在 `git diff`（相对 HEAD）中体量较大，原因是 **Task 1.1 的 Prompt 瘦身成果尚未提交**（会话开始时工作区即为瘦身后的 46 行版本）。其中本次 Task 1.2-G1 的实际增量仅为 1 行：删除 `critical 最多 2 个，` 子句；其余 130→46 行差异为 Task 1.1 已完成内容，本次未触碰。
- `bun.lock` 等锁文件无变更（git status 仅 4 个 tracked 修改 + `docs/orchestration/migration/` 未跟踪目录）。

## 9. 未处理遗留项

按任务约束，以下审计发现本次**明确不处理**，维持原状：

- 建议改（5 项，未动）：G2 delegation_intents max(3) backstop、D1 flow_id enum 复用、D2 ChatStage legacy map 去重、D3 next_action legacy alias 收口、D4 priority enum 复用。
- 暂不改（4 项，未动）：G3 action_buttons max(3)、G4 snapshot status 收紧、G5 agent artifact kind enum（缺可复用 canonical 集，需先设计）、D5 Feature executor action 集合统一。
- apps/server tsc 的 39 个历史基线 error 与 biome 配置错误均为既有环境问题，本次不处理。

## 10. 最终结论

**PASS**

验收标准逐条满足：

1. ✅ `questions.critical` Schema 明确 `.max(2)`。
2. ✅ 输入 3 个以上 critical 时 Parser 只保留前 2 个（有测试）。
3. ✅ Schema 作为最终 backstop，直接喂 3 个时 safeParse 失败（有测试）。
4. ✅ `CHAT_BASE_PROMPT` 不再包含 `critical 最多 2 个`（grep 全仓 prompt 无残留）。
5. ✅ 原有 ChatTurnResult 行为兼容（81 测试全绿）。
6. ✅ 对应测试通过（新增 5 个，全套 81 pass / 0 fail）。
7. ✅ typecheck：所改 protocol/engine 包 0 error；server 改动前后错误清单相同，0 新增。
8. ✅ git diff 仅含 4 个计划内文件；prompt.ts 大体积差异为 Task 1.1 未提交成果，本次实际增量 1 行。

未扩大到任何禁止范围；G1 已闭环，critical <= 2 不再依赖 Prompt 保证。
