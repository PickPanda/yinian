# 当前编排运行时基线（Current Runtime Baseline）

> 内部文档。记录“用户一句话 → Feature Runtime 一次 mutation”的完整调用链现状。
> 仅描述当前代码实际行为，不包含改造建议。禁止据此修改代码。

## 1. 文档目的与范围

回答验收问题：

> 用户一句话，最终如何变成 Feature Runtime 的一次 mutation？

为回答该问题，本文记录以下组件的职责、输入输出、依赖方向与衔接关系：

- `buildChatPrompt`
- `CHAT_BASE_PROMPT`
- `buildStagePrompt`
- `buildCapabilityPrompt`
- `parser`（`parseChatTurnResult`）
- `reasoner`（`buildChatReasonerOutput`）
- `action-policy`（`applyChatActionPolicy`）
- `action-executor`（`executeChatAction`）
- `feature-action-executor`
- `project-runtime/feature`

## 2. 一句话结论

用户输入经 HTTP `/chat/message` 进入 → `handleChatMessage` 落盘用户消息 → `runPreparedChatMessage` → `executeStandardChatTurn`：
先由 `buildChatPrompt` 拼装 system prompt（`CHAT_BASE_PROMPT` + `buildStagePrompt` + `buildCapabilityPrompt`）与 user prompt；
`runChatTurn` 调 LLM 后由 `parseChatTurnResult` 解析为 `ChatTurnResult`；
`buildChatReasonerOutput` 整形出 `recommended_actions`；
`applyChatActionPolicy` 对动作做事实校验与阻塞判断；
`selectAutoRequestedAction` / `handlePendingActionDecision` / `handleAutoRequestedAction` 决定是否立即执行；
若进入执行路径，`executeChatAction` 按 kind 分派到 `feature-action-executor`，再调用 `project-runtime/feature` 的 `commitFeatureCandidates` / `readProjectFeatureList` / `dedupeProjectFeatures` / `updateProjectFeature` 完成对真实项目工作区 `features/` 的 mutation。

## 3. 调用链总览

```
HTTP POST /chat/message
  └─ handleChatMessage                      apps/server/src/modules/chat/message-turn.ts
       ├─ prepareChatTurnContext            chat/turn/context.ts
       ├─ appendChatMessage (user)         @workflow/workspace
       └─ runPreparedChatMessage           chat/turn/runner.ts
            ├─ [若 @mention persona] handlePersonaMentions  (短路返回)
            └─ executeStandardChatTurn    chat/turn/main-flow.ts
                 ├─ executeChatLlmPhase    chat/turn/llm-phase.ts
                 │    ├─ resolveConversationStage (engine)        → promptStage
                 │    ├─ buildChatPrompt   chat/prompt/build-chat-prompt.ts
                 │    │    ├─ buildChatPromptContext              → 上下文事实
                 │    │    ├─ resolvePromptCapabilities           → 选中能力
                 │    │    ├─ CHAT_BASE_PROMPT                    engine/chat/prompt.ts
                 │    │    ├─ buildStagePrompt                    chat/prompt/prompt-stage.ts
                 │    │    ├─ buildCapabilityPrompt × N           chat/prompt/prompt-capabilities.ts
                 │    │    └─ buildContextPrompt (inline)        → user prompt
                 │    ├─ runChatTurn        engine/chat/agent.ts
                 │    │    ├─ runLLM (strong_reasoning, json, 0.4)
                 │    │    ├─ parseChatTurnResult  engine/chat/parser/result-parser.ts   ← parser
                 │    │    └─ applyStageStrategyToResult          engine/chat/stage/strategy.ts
                 │    ├─ buildChatReasonerOutput  chat/reasoner.ts                       ← reasoner
                 │    ├─ mergeChatStatePatch / syncPendingActionState / syncProjectRuntimeState
                 │    ├─ resolveStageMeta                                    → effectiveStageMeta
                 │    └─ guardUnverifiedProjectReply                         → guardedResult
                 ├─ executeDelegationPhase  chat/turn/delegation-phase.ts   (专业 Agent 委托，非本文重点)
                 └─ finalizeChatTurnResponse chat/turn/response.ts
                      ├─ applyChatActionPolicy  chat/actions/action-policy.ts             ← action-policy
                      │    └─ resolveChatActionFacts  chat/actions/action-facts.ts
                      ├─ selectAutoRequestedAction    chat/actions/pending-action-orchestrator.ts
                      ├─ handlePendingActionDecision  (若存在 pending_action)
                      │    └─ planRequestedAction → persistAndBuildPlannedActionResponse
                      ├─ handleAutoRequestedAction  (若选中自动动作)
                      │    └─ planRequestedAction → persistAndBuildPlannedActionResponse
                      │         └─ executePlannedAction
                      │              └─ executeChatAction  chat/actions/action-executor.ts  ← action-executor
                      │                   ├─ CREATE_FEATURE   → feature-action-executor.executeCreateFeatureAction
                      │                   ├─ READ_FEATURE_LIST → feature-action-executor.executeReadFeatureListAction
                      │                   ├─ DEDUPE_FEATURE   → feature-action-executor.executeDedupeFeatureAction
                      │                   └─ UPDATE_FEATURE   → feature-action-executor.executeUpdateFeatureAction
                      │                        ├─ commitFeatureCandidates  project-runtime/feature/commit.ts
                      │                        ├─ readProjectFeatureList    project-runtime/feature/operations.ts
                      │                        ├─ dedupeProjectFeatures     project-runtime/feature/operations.ts
                      │                        └─ updateProjectFeature     project-runtime/feature/operations.ts
                      │                             └─ storage.ts: saveRuntimeFeature / removeRuntimeFeature / loadRuntimeFeatureRecords
                      └─ (否则) composeGroundedReply → persistChatProgress → appendAssistantTurnMessage
```

## 4. 分层职责

### 4.1 入口与 Turn 编排

- [routes/chat.ts](file:///Users/panda/Documents/Yinian/apps/server/src/routes/chat.ts) — `POST /chat/message` 校验 `input`，拒绝 `requestedAction`（已不支持显式动作入参，只接受自然语言）。
- [chat/message-turn.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/message-turn.ts) — `handleChatMessage`：`prepareChatTurnContext` 准备 session/state，`appendChatMessage` 落盘用户消息，调 `runPreparedChatMessage`。
- [chat/turn/runner.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/runner.ts) — `runPreparedChatMessage`：若存在 `@mention` persona 走 `handlePersonaMentions` 短路；否则进入 `executeStandardChatTurn`。捕获 `ChatTurnExecutionError` 转为 `RetryableChatError`。
- [chat/turn/main-flow.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/main-flow.ts) — `executeStandardChatTurn`：串起 LLM 阶段 → 委托阶段 → 响应收口阶段。

### 4.2 Prompt 构造层

#### buildChatPrompt

[chat/prompt/build-chat-prompt.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/build-chat-prompt.ts)

- 输入：`workflowRoot / input / stage / session / currentState / uiEnabled`。
- 步骤：
  1. `buildChatPromptContext`（[build-chat-prompt-context.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/build-chat-prompt-context.ts)）汇总：`recentMessages`、`summarizedState`、`recalledContext`（检索补充）、`artifactSummary`（blueprint/recipe/project 是否真实存在）、`inputProfile`（含 `isWeak`）、`hasPendingAction`、`hasFeatureCandidates`、`previousStage`、`systemStageFacts`。
  2. `resolvePromptCapabilities` 决定本轮注入哪些能力 prompt。
- 输出：`{ system, user, debug }`。
  - `system` = `CHAT_BASE_PROMPT` + `buildStagePrompt()` + 逐个 `buildCapabilityPrompt(capability)`，以 `\n\n` 拼接，空段过滤。
  - `user` = `buildContextPrompt(context)`，内联拼装：用户当前输入、检索补充上下文、最近对话摘要、结构化状态摘要、产物事实、系统状态摘要、上一轮阶段连续性参考。
  - `debug`：`stage / input_profile / selected_capabilities / suppressed_capabilities` 等。

#### CHAT_BASE_PROMPT

[packages/engine/src/chat/prompt.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/prompt.ts)（同时 `export const CHAT_PROMPT = CHAT_BASE_PROMPT`）

- 定义“YINIAN Chat Agent”身份与职责：理解、建议、委托、整合。
- 规定每轮只输出严格符合 `ChatTurnResultSchema` 的 JSON。
- 字段语义约束（节选）：
  - `next_action` 只能取 `continue_chat / suggest_skill_review / generate_blueprint / create_project / create_feature`。
  - `feature_intent_type` 只能取 `none / read / govern / execute`：`read`/`execute` 走系统能力，`govern` 才委托 Feature Agent。
  - `recommended_actions.kind` 必须是系统允许的 `ChatActionKind`。
  - `pending_action_decision` 仅在用户回应已存在的待确认动作时使用。
- **关键：CRUD 意图判断完全由 LLM 基于此 prompt + 工具 schema 推断；系统层无独立意图路由。**

#### buildStagePrompt

[chat/prompt/prompt-stage.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-stage.ts)

- 阶段判断规则与定义（`explore / blueprint / tech_alignment / project_ready / project_created`）。
- 强调基于本轮输入独立判断 stage，不机械沿用上一轮；产物不存在时不允许跳到后续阶段。
- 不接收参数，返回静态规则文本。

#### buildCapabilityPrompt

[chat/prompt/prompt-capabilities.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-capabilities.ts)

- `ChatPromptCapability` 当前只有一个：`pending_action_decision`。
- `resolvePromptCapabilities`：当 `hasPendingAction` 时选中，否则抑制。
- `buildCapabilityPrompt` 返回 `pending_action_decision` 能力的使用规则：`decision ∈ none / confirm / cancel / revise / unclear`，`revise` 须写入 `payload_patch` 与 `state_patch.patch`。

### 4.3 LLM 调用与解析层

#### runChatTurn（含 parser 调用点）

[packages/engine/src/chat/agent.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/agent.ts)

- `resolveConversationStage` 确定 `currentStage`。
- 若调用方未传 prompt，回退到 `CHAT_BASE_PROMPT` + 内联 `buildChatUserPrompt`（server 侧 `executeChatLlmPhase` 已传 `buildChatPrompt` 产物，故走外层拼装的 prompt）。
- `runLLM({ profile: "strong_reasoning", responseFormat: "json", temperature: 0.4 })` 经 `buildMessages` 调模型。
- 调 `parseChatTurnResult(content, { input, session, current_state })`。
- `applyStageStrategyToResult` 将 stage 策略叠加到结果上。
- 返回 `{ result, llm_source, stage_debug }`。

#### parser：parseChatTurnResult

[packages/engine/src/chat/parser/result-parser.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser.ts)

两段式解析 + 归一化：

1. `safeParseJson(content)` → `normalizeChatTurnResultPayload` → `ChatTurnResultSchema.safeParse`。
2. 若失败，`extractJsonObject(content)` 抽取 JSON 片段，再走一次归一化与校验。
3. 仍失败则返回首个解析错误。

归一化关键动作（`normalizeChatTurnResultPayload` / `buildNormalizedPayload`）：

- `normalizeChatNextAction`、`normalizeChatStage`、`normalizeChatQuestions`、`normalizeChatInteractionMode`。
- `enrichStatePatchFromInput`（[state-enrichment.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/state-enrichment.ts)）从输入文本补充 `state_patch.patch`。
- `resolveConversationStage` 重新确定 `stage`（不是直接信任 LLM 输出）。
- `normalizeDelegationIntents`、`normalizeRecommendedActions`、`normalizePendingActionDecision`、`normalizeFeatureCandidate`。
- `resolveChatFeatureIntentType`：若 LLM 输出 `none`，则依据 `delegation_intents` / `next_action` / `recommended_actions` 反推 `govern / execute / read`。
- `ensureFeatureIntentRecommendedActionsFromInput`：基于输入文本模式补齐动作——
  - `read` 意图：若用户问“还有没有重复/检查重复”，注入 `read_feature_list`（`read_mode=duplicates_only`）。
  - `execute` 意图：若文本命中 `去重|删除重复|删掉重复|清理重复|重复项`，注入 `dedupe_feature`。
  - `looksLikeFeatureDedupeRequest` / `looksLikeFeatureDuplicateCheckRequest` 为关键词正则。

### 4.4 推理整形层（reasoner）

[chat/reasoner.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/reasoner.ts) — `buildChatReasonerOutput`

- 输入：`ChatTurnResult` 的 `interaction_mode / feature_intent_type / reasoning_summary / recommended_actions / next_action`。
- 输出：`ChatReasonerOutput`。
- `ensureExecutableRecommendedActions`：
  - `resolveExecutableNextAction`：仅 `generate_blueprint / create_project / create_feature` 视为可执行 next_action。
  - `filterRecommendedActionsByFeatureIntentType`：按 `feature_intent_type` 过滤掉与意图不一致的 Feature 动作。
  - `ensureFeatureIntentRecommendedActions`：`read` 意图下若缺少 `read_feature_list` 则合成一个。
  - 当 `interaction_mode=action_requested` 且 `next_action` 是可执行动作时，合成对应动作并置于列表首位（受 `shouldAllowSyntheticAction` 约束：`create_feature` 仅在 `feature_intent_type=execute` 时合成）。

### 4.5 动作策略层（action-policy）

[chat/actions/action-policy.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-policy.ts)

`applyChatActionPolicy`：对 reasoner 输出的前 3 个 `recommended_actions` 逐个 `guardAction`，再 `rankRecommendedActions` 排序。

`guardAction` 做三件事：

1. **事实收集** `resolveChatActionFacts`（[action-facts.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-facts.ts)）：`hasBlueprint / hasRecipe / hasProject / featureCount / featureCandidates`。
2. **阻塞判断** `getBlockedBy` 查 `BLOCKED_BY_RULES` 表：
   - `GENERATE_RECIPE / REVISE_BLUEPRINT / OPEN_BLUEPRINT` → 需 Blueprint 产物。
   - `REVISE_RECIPE / OPEN_RECIPE` → 需 Recipe 产物。
   - `CREATE_PROJECT` → `requireCreateProjectReadiness`（项目不存在 + `project_ready` + Blueprint + Recipe）。
   - `OPEN_PROJECT` → `requireProject`。
   - `CREATE_FEATURE` → `requireFeatureCommitReadiness`（需项目 + 需 feature_candidates）。
   - `READ_FEATURE_LIST` → `requireFeatureProjectReadiness`（需项目）。
   - `DEDUPE_FEATURE` → `requireFeatureListReadiness`（需项目 + featureCount > 0）。
   - `UPDATE_FEATURE` → `requireFeatureUpdateReadiness`（需项目 + featureCount > 0 + `feature_id` 或 `feature_name`）。
3. **payload 补全** `buildActionPayload`：补 `stage / stage_label / focus_topic / expected_outcome / pending_signals / readiness / project_* / skill_ids / blueprint_id / recipe_id / feature_candidates(_source)` 等。
   - `resolvePayloadFeatureCandidates`：仅 `CREATE_FEATURE` 走候选来源决策——`allowCreateFeaturePayloadOverride`（来自 `pending_action` 且已 confirmed）时允许 `EXPLICIT_CONFIRMATION` 覆盖，否则用 `FEATURE_AGENT` 权威候选。

`guardExplicitChatAction`：对外部显式传入的 action 走同一 `guardAction`，`allowCreateFeaturePayloadOverride = (source === "pending_action" && confirmed)`。

`requiresConfirmation`：当前仅 `CREATE_PROJECT` 强制确认。

### 4.6 待确认/自动动作编排层

[chat/actions/pending-action-orchestrator.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/pending-action-orchestrator.ts)

`planRequestedAction`：动作计划状态机，返回 `BLOCKED / PENDING / EXECUTE`：

- `guardExplicitChatAction` 守卫动作。
- `!enabled` → `BLOCKED`。
- `confirmRequired && !confirmed` → `PENDING`，`setPendingAction` 写入 `pending_action`。
- 否则 → `EXECUTE`，`clearPendingAction`。

`selectAutoRequestedAction`（在 [response.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/response.ts) `finalizeChatTurnResponse` 中调用）：

- 有 `pending_action` → 不选自动动作。
- `feature_intent_type=read` → 选首个 enabled 的 `READ_FEATURE_LIST`。
- `interaction_mode=action_requested` → 选首个 enabled 的 executor 动作（`isExecutorAction`）。

`handlePendingActionDecision`：依据 `pending_action_decision.decision`：

- `cancel` → `clearPendingAction`。
- `revise` → `patchPendingAction`。
- `confirm` → `planRequestedAction(source=pending_action, confirmed=true)` → `persistAndBuildPlannedActionResponse`。
- 其他 → 保持现状。

`handleAutoRequestedAction`：`planRequestedAction(source=reasoner, confirmed=true)` → `persistAndBuildPlannedActionResponse`。

`persistAndBuildPlannedActionResponse`：

- `persistProgress` 落盘。
- 若 `EXECUTE` → `executePlannedAction` → `executeChatAction` → `syncSessionRelatedFromExecution`（同步 `related.blueprint_id/recipe_id/project_id`）。
- 若 `PENDING/BLOCKED` → `appendPlannedActionMessage` 写一条待确认/阻塞回复。

### 4.7 动作执行层（action-executor）

[chat/actions/action-executor.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-executor.ts) — `executeChatAction`

按 `action.kind` switch 分派：

| kind | 执行函数 |
| --- | --- |
| `GENERATE_BLUEPRINT` | `generateBlueprint` |
| `GENERATE_RECIPE` | `generateProjectRecipeDraft` |
| `RUN_ROUNDTABLE` | `createRoundtableDiscussion` |
| `CREATE_PROJECT` | `materializeConfirmedProject` |
| `CREATE_FEATURE` | `feature-action-executor.executeCreateFeatureAction` |
| `READ_FEATURE_LIST` | `feature-action-executor.executeReadFeatureListAction` |
| `DEDUPE_FEATURE` | `feature-action-executor.executeDedupeFeatureAction` |
| `UPDATE_FEATURE` | `feature-action-executor.executeUpdateFeatureAction` |
| 其他 | 返回 `null`（`executePlannedAction` 会抛 `Unsupported requested action`） |

`isExecutorAction`：上述 8 种之外的 kind 不视为可自动执行。

### 4.8 Feature 动作执行层（feature-action-executor）

[chat/actions/feature-action-executor.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/feature-action-executor.ts)

四个函数统一形态：调用 `project-runtime/feature` 的 mutation → `saveChatState` 回写 `feature_snapshot` → `appendExecutorAssistantMessage` 写一条 assistant 消息（携带 `CHAT_MESSAGE_EVENT_TYPES` 与 `llmSource=chat-executor/<kind>`）。

- `executeCreateFeatureAction`：校验 `feature_candidates` 来源必须是 `FEATURE_AGENT` 或 `EXPLICIT_CONFIRMATION`，否则抛错；调 `commitFeatureCandidates`；事件 `FEATURES_COMMITTED`。
- `executeReadFeatureListAction`：调 `readProjectFeatureList`；事件 `FEATURES_READ`。
- `executeDedupeFeatureAction`：调 `dedupeProjectFeatures`，再 `readProjectFeatureList` 取去重后列表；事件 `FEATURES_DEDUPED`。
- `executeUpdateFeatureAction`：调 `updateProjectFeature`；事件 `FEATURE_UPDATED`。

### 4.9 Feature Runtime mutation 层（project-runtime/feature）

[index.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/index.ts) 对外暴露：

- 候选读取：`readFeatureCandidates` / `readAuthoritativeFeatureCandidatesFromState`（[candidates.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/candidates.ts)）。
- 提交：`commitFeatureCandidates`、`buildFeatureSnapshotFromState`（[commit.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/commit.ts)）。
- 读写：`readProjectFeatureList` / `dedupeProjectFeatures` / `updateProjectFeature`（[operations.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/operations.ts)）。
- mutation：`createProjectFeatures` / `deleteProjectFeature` / `splitProjectFeature`（[mutation-operations.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/mutation-operations.ts)）。

底层存储在 [storage.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/storage.ts)：`loadRuntimeFeatureRecords` / `saveRuntimeFeature` / `removeRuntimeFeature` / `buildFeatureSnapshot`。

关键 mutation 实现要点：

- `commitFeatureCandidates`（CREATE 路径）：`resolveProjectRuntimeTarget` → `ensureDir(<projectWorkflowRoot>/features)` → 加载已有 Feature → 逐个候选 `slugifyFeatureId(title)`，id 命中则合并保存（`existingCount++`），否则新建保存（`createdCount++`）→ `buildFeatureSnapshot`。即 CREATE 实际是 upsert。
- `readProjectFeatureList`（READ 路径）：加载 → `toFeatureListItem` → 按重要性排序 → 附 `highlights` 与 `duplicate_groups` → 快照。
- `dedupeProjectFeatures`（DEDUPE 路径）：`groupDuplicateRecords` 分组 → 组内按 `compareRecordForDeduping` 排序 → 保留首位，其余 `removeRuntimeFeature` → 重新加载出快照。
- `updateProjectFeature`（UPDATE 路径）：`resolveFeatureRecord` 定位 → `buildFeaturePatch` → `FeatureSchema.parse(merged)` → `saveRuntimeFeature` → 快照 + `changed_fields`。
- `requireProjectRuntimeTarget`：所有 Feature 操作前置要求真实 `projectWorkflowRoot`，否则抛“当前会话还没有真实项目工作区”。

## 5. Feature CRUD 能力矩阵（当前暴露情况）

| 操作 | project-runtime 能力 | action-executor 分派 | ChatActionKind | 当前可达性 |
| --- | --- | --- | --- | --- |
| Create / Upsert | `commitFeatureCandidates` / `createProjectFeatures` | `CREATE_FEATURE` | `create_feature` | 可达 |
| Read | `readProjectFeatureList` | `READ_FEATURE_LIST` | `read_feature_list` | 可达 |
| Update | `updateProjectFeature` | `UPDATE_FEATURE` | `update_feature` | 可达 |
| Dedupe | `dedupeProjectFeatures` | `DEDUPE_FEATURE` | `dedupe_feature` | 可达 |
| **Delete** | `deleteProjectFeature`（已实现） | **未分派** | **无 `delete_feature`** | **不可达（死代码）** |
| **Split** | `splitProjectFeature`（已实现） | **未分派** | **无 `split_feature`** | **不可达（死代码）** |

`ChatActionKind` 全集见 [packages/protocol/src/chat/chat-turn.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts)：`continue_chat / suggest_skill_review / generate_blueprint / revise_blueprint / generate_recipe / revise_recipe / run_roundtable / create_project / create_feature / read_feature_list / dedupe_feature / update_feature / open_project / open_blueprint / open_recipe`。其中无 `delete_feature` 与 `split_feature`。

`ChatNextAction` 允许值更窄：`continue_chat / suggest_skill_review / generate_blueprint / create_project / create_feature`。

## 6. 端到端示例：用户一句话 → Feature Runtime mutation

以用户输入“帮我把重复的 Feature 去重”为例：

1. `POST /chat/message` → `handleChatMessage` 落盘用户消息。
2. `executeChatLlmPhase`：
   - `buildChatPromptContext` 汇总状态与产物事实。
   - `buildChatPrompt` 拼装 system（`CHAT_BASE_PROMPT` + `buildStagePrompt` + 若有 pending_action 则 `buildCapabilityPrompt(pending_action_decision)`）与 user prompt。
   - `runChatTurn` 调 LLM，返回 JSON。
   - `parseChatTurnResult` 归一化：即便 LLM 未显式给出 `dedupe_feature`，`ensureFeatureIntentRecommendedActionsFromInput` 命中 `去重|删除重复|...` 正则，会注入 `DEDUPE_FEATURE` 候选动作；`resolveChatFeatureIntentType` 反推为 `execute`。
   - `buildChatReasonerOutput` 整形：`feature_intent_type=execute`，`recommended_actions` 含 `dedupe_feature`。
3. `finalizeChatTurnResponse`：
   - `applyChatActionPolicy` 守卫 `dedupe_feature`：`requireFeatureListReadiness` 需项目存在且 `featureCount > 0`，满足则 `enabled=true`。
   - `selectAutoRequestedAction`：`feature_intent_type=execute`（非 read），`interaction_mode=action_requested` 时选中首个 enabled executor 动作 = `dedupe_feature`。
   - `handleAutoRequestedAction` → `planRequestedAction(source=reasoner, confirmed=true)`：`dedupe_feature` 不在 `ACTIONS_REQUIRING_CONFIRMATION`，状态 = `EXECUTE`。
   - `persistAndBuildPlannedActionResponse` → `executePlannedAction` → `executeChatAction(kind=DEDUPE_FEATURE)` → `executeDedupeFeatureAction`。
4. `executeDedupeFeatureAction`：
   - `dedupeProjectFeatures` → `requireProjectRuntimeTarget` → `loadRuntimeFeatureRecords` → `groupDuplicateRecords` → 组内排序保留主记录，其余 `removeRuntimeFeature`（真实删除 `<projectWorkflowRoot>/features/<id>.json`）→ `buildFeatureSnapshot`。
   - `readProjectFeatureList` 取去重后列表。
   - `saveChatState` 回写 `feature_snapshot`。
   - `appendExecutorAssistantMessage` 写 `FEATURES_DEDUPED` 消息。
5. `syncSessionRelatedFromExecution` 同步 `related`，返回 detail response 给前端。

即：用户一句话 → 经 prompt + LLM + parser + reasoner + action-policy + orchestrator + executor + feature runtime，最终落到 `features/` 目录文件的删除与快照回写。

## 7. 已知缺口与风险（仅记录现状）

- **Delete 不可达**：`deleteProjectFeature` 已实现但未在 `executeChatAction` 分派，`ChatActionKind` 也无对应值。用户说“删除某个 Feature”只能被路由到 `update`/`dedupe` 或落空，存在被误判为 create/update 的风险。
- **Split 不可达**：同上，`splitProjectFeature` 为死代码。
- **CRUD 意图无系统层路由**：完全依赖 LLM 据 `CHAT_BASE_PROMPT` + parser 关键词正则推断。parser 侧仅对 `去重`/`重复` 类正则做硬编码补齐，对“删除”等意图无对应补齐规则。
- **CREATE 实为 upsert**：`commitFeatureCandidates` 对同 id Feature 做合并保存，并非纯新建。
- **`CREATE_FEATURE` 候选来源受信白名单**：仅 `FEATURE_AGENT` 与 `EXPLICIT_CONFIRMATION` 视为可信，其它来源直接抛错。

## 8. 文件索引

### 入口与编排
- [apps/server/src/routes/chat.ts](file:///Users/panda/Documents/Yinian/apps/server/src/routes/chat.ts)
- [apps/server/src/modules/chat/message-turn.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/message-turn.ts)
- [apps/server/src/modules/chat/turn/runner.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/runner.ts)
- [apps/server/src/modules/chat/turn/main-flow.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/main-flow.ts)
- [apps/server/src/modules/chat/turn/llm-phase.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/llm-phase.ts)
- [apps/server/src/modules/chat/turn/response.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/turn/response.ts)

### Prompt
- [apps/server/src/modules/chat/prompt/build-chat-prompt.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/build-chat-prompt.ts)
- [apps/server/src/modules/chat/prompt/build-chat-prompt-context.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/build-chat-prompt-context.ts)
- [apps/server/src/modules/chat/prompt/prompt-stage.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-stage.ts)
- [apps/server/src/modules/chat/prompt/prompt-capabilities.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/prompt/prompt-capabilities.ts)
- [packages/engine/src/chat/prompt.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/prompt.ts)

### LLM / Parser / Reasoner
- [packages/engine/src/chat/agent.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/agent.ts)
- [packages/engine/src/chat/parser/result-parser.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser.ts)
- [packages/engine/src/chat/parser/result-parser-action-normalizers.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-action-normalizers.ts)
- [packages/engine/src/chat/parser/state-enrichment.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/state-enrichment.ts)
- [apps/server/src/modules/chat/reasoner.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/reasoner.ts)

### Actions
- [apps/server/src/modules/chat/actions/action-policy.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-policy.ts)
- [apps/server/src/modules/chat/actions/action-facts.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-facts.ts)
- [apps/server/src/modules/chat/actions/action-ranking.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-ranking.ts)
- [apps/server/src/modules/chat/actions/action-types.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-types.ts)
- [apps/server/src/modules/chat/actions/pending-action-orchestrator.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/pending-action-orchestrator.ts)
- [apps/server/src/modules/chat/actions/confirmation.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/confirmation.ts)
- [apps/server/src/modules/chat/actions/action-executor.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/action-executor.ts)
- [apps/server/src/modules/chat/actions/feature-action-executor.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/feature-action-executor.ts)
- [apps/server/src/modules/chat/actions/executor-message.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/actions/executor-message.ts)

### Feature Runtime
- [apps/server/src/modules/project-runtime/feature/index.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/index.ts)
- [apps/server/src/modules/project-runtime/feature/commit.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/commit.ts)
- [apps/server/src/modules/project-runtime/feature/operations.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/operations.ts)
- [apps/server/src/modules/project-runtime/feature/mutation-operations.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/mutation-operations.ts)
- [apps/server/src/modules/project-runtime/feature/storage.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/storage.ts)
- [apps/server/src/modules/project-runtime/feature/operation-helpers.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/operation-helpers.ts)
- [apps/server/src/modules/project-runtime/feature/candidates.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/feature/candidates.ts)
- [apps/server/src/modules/project-runtime/core/resolve-project-target.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/project-runtime/core/resolve-project-target.ts)

### Protocol
- [packages/protocol/src/chat/chat-turn.ts](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts)
