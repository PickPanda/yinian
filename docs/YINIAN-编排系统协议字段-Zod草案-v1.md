# YINIAN 编排系统协议字段 Zod 草案 v1

## 背景

`YINIAN-编排系统设计草图-v1.md` 已经明确了一个方向：

- Main Agent 持续对外
- Orchestrator 按状态路由
- Domain Agents 负责专业执行
- Project Runtime 沉淀真实项目事实

下一步要解决的问题不是“先加几个字段”，而是：

> 哪些状态应该继续留在现有 ChatTurnResult 里，哪些状态应该被显式补充出来，才能支撑主/子 Agent 编排。

这份文档给出第一版协议字段草案，目标是：

- 尽量复用现有 `packages/protocol/src/chat/chat-turn.ts`
- 保持与当前 `next_action / recommended_actions / pending_action` 链路兼容
- 为 `project_mode / conversation_stage / delegation_intents / project_facts / iteration_facts` 预留稳定边界

## 设计原则

### 1. 不推翻现有 ChatTurnResult

第一版不重写 chat 协议，只做增量补充。

### 2. 一层字段只表达一层语义

- `next_action` 表达当前动作建议
- `project_mode` 表达当前项目主场
- `conversation_stage` 表达当前对话所处阶段
- `project_facts` 表达真实项目事实
- `iteration_facts` 表达真实迭代事实
- `delegation_intents` 表达 Main Agent 的委托意图

### 3. 让错误状态尽量无法表达

通过枚举、对象结构和默认值，减少“半结构化自由文本状态”。

### 4. 状态先于 prompt

后续流程路由需要靠显式状态，而不是靠 prompt 口头描述。

## 与现有协议的关系

当前 `packages/protocol/src/chat/chat-turn.ts` 已经包含：

- `stage`
- `stage_meta`
- `next_action`
- `recommended_actions`
- `pending_action_decision`
- `project_assessment`
- `project_execution_assessment`
- `feature_prioritization`

这些字段仍然保留。

第一版建议新增的字段是：

- `project_mode`
- `conversation_stage`
- `project_facts`
- `iteration_facts`
- `delegation_intents`
- `agent_results`

## 推荐新增文件

建议在 `packages/protocol/src/chat/` 下新增：

```text
agent-delegation.ts
project-facts.ts
iteration-facts.ts
conversation-stage.ts
project-mode.ts
agent-result.ts
```

然后由 `chat-turn.ts` 汇总导出。

## 一、项目主场协议

### `project_mode`

作用：

- 表达当前对话主要处于哪个项目主场
- 让编排层优先判断“当前是孵化、迭代还是接管”

Zod 草案：

```ts
import { z } from "zod";

export const CHAT_PROJECT_MODE_VALUES = [
  "incubation",
  "iteration",
  "adoption",
] as const;

export const ChatProjectModeSchema = z.enum(CHAT_PROJECT_MODE_VALUES);
export type ChatProjectMode = z.infer<typeof ChatProjectModeSchema>;
```

语义说明：

- `incubation`：围绕项目方向、Blueprint、MVP、项目创建推进
- `iteration`：围绕真实项目的 Feature 迭代推进
- `adoption`：围绕导入已有项目、建立项目摘要并接管迭代推进

## 二、对话阶段协议

### `conversation_stage`

作用：

- 表达当前项目主场内的细分推进阶段
- 给 router 一个更精确的下一跳依据

Zod 草案：

```ts
import { z } from "zod";

export const CHAT_CONVERSATION_STAGE_VALUES = [
  "direction_exploration",
  "roundtable_discussion",
  "blueprint_design",
  "project_design",
  "project_ready",
  "import_assessment",
  "project_scan",
  "feature_structuring",
  "feature_iteration",
  "release_preparation",
] as const;

export const ChatConversationStageSchema = z.enum(
  CHAT_CONVERSATION_STAGE_VALUES
);
export type ChatConversationStage = z.infer<
  typeof ChatConversationStageSchema
>;
```

语义边界：

- `project_mode` 负责“主场”
- `conversation_stage` 负责“当前这场里的阶段”

不建议再让一个旧的 `stage` 同时承载这两层语义。

## 三、项目事实协议

### `project_facts`

作用：

- 表达真实项目是否存在
- 表达项目来自新建还是导入
- 表达 Blueprint / Recipe / Project 的真实关联

Zod 草案：

```ts
import { z } from "zod";

export const ChatProjectSourceSchema = z.enum(["new", "imported"]);

export const ChatProjectFactsSchema = z.object({
  project_exists: z.boolean().default(false),
  project_source: ChatProjectSourceSchema.optional(),
  project_id: z.string().optional(),
  project_root: z.string().optional(),
  blueprint_id: z.string().optional(),
  recipe_id: z.string().optional(),
});

export type ChatProjectFacts = z.infer<typeof ChatProjectFactsSchema>;
```

字段说明：

- `project_exists`
  表达真实项目是否存在，不能再只靠回复内容猜
- `project_source`
  区分是系统创建的新项目，还是导入已有项目
- `project_root`
  后续 Project Agent / Feature Agent 读项目需要依赖它

## 四、迭代事实协议

### `iteration_facts`

作用：

- 表达当前项目迭代状态
- 承接 Feature 迭代的长期事实

Zod 草案：

```ts
import { z } from "zod";

export const ChatReleaseReadinessSchema = z.enum([
  "unknown",
  "not_ready",
  "forming",
  "near_ready",
  "ready",
  "blocked",
]);

export const ChatIterationFactsSchema = z.object({
  active_feature_id: z.string().optional(),
  active_feature_stage: z.string().optional(),
  top_blockers: z.array(z.string()).default([]),
  next_iteration_focus: z.string().optional(),
  release_readiness: ChatReleaseReadinessSchema.default("unknown"),
});

export type ChatIterationFacts = z.infer<typeof ChatIterationFactsSchema>;
```

字段说明：

- `active_feature_id`
  当前主推进的 Feature
- `active_feature_stage`
  当前 Feature 所处迭代阶段
- `top_blockers`
  项目级阻塞，不应只存在于自然语言回复
- `release_readiness`
  给 Main Agent 一个稳定的上线推进判断基线

## 五、主 Agent 委托协议

### `delegation_intents`

作用：

- 表达 Main Agent 想调用哪个专业 Agent
- 让编排层用结构化方式放行，而不是解析自然语言

### 子 Agent 类型

```ts
import { z } from "zod";

export const CHAT_SUB_AGENT_KIND_VALUES = [
  "product",
  "roundtable",
  "architecture",
  "engineering",
  "feature",
  "project",
] as const;

export const ChatSubAgentKindSchema = z.enum(CHAT_SUB_AGENT_KIND_VALUES);
export type ChatSubAgentKind = z.infer<typeof ChatSubAgentKindSchema>;
```

### 输入范围

```ts
import { z } from "zod";

export const CHAT_DELEGATION_INPUT_SCOPE_VALUES = [
  "current_turn",
  "session_state",
  "artifacts",
  "project_runtime",
] as const;

export const ChatDelegationInputScopeSchema = z.enum(
  CHAT_DELEGATION_INPUT_SCOPE_VALUES
);
export type ChatDelegationInputScope = z.infer<
  typeof ChatDelegationInputScopeSchema
>;
```

### 委托对象

```ts
import { z } from "zod";
import { ChatSubAgentKindSchema } from "./agent-delegation";
import { ChatDelegationInputScopeSchema } from "./agent-delegation";

export const ChatDelegationIntentSchema = z.object({
  agent: ChatSubAgentKindSchema,
  goal: z.string(),
  reason: z.string(),
  input_scope: ChatDelegationInputScopeSchema,
  expected_outputs: z.array(z.string()).default([]),
  confirm_required: z.boolean().default(false),
  payload: z.record(z.string(), z.unknown()).default({}),
});

export const ChatDelegationIntentListSchema = z.array(
  ChatDelegationIntentSchema
).default([]);

export type ChatDelegationIntent = z.infer<typeof ChatDelegationIntentSchema>;
```

字段说明：

- `agent`
  调谁
- `goal`
  这次让它完成什么
- `reason`
  为什么此时要调它
- `input_scope`
  它可依赖哪一层上下文
- `expected_outputs`
  编排层期待它返回什么结构
- `confirm_required`
  是否必须先让用户确认

## 六、子 Agent 回传结果协议

### `agent_results`

作用：

- 记录本轮专业节点执行结果
- 让 Main Agent 可以基于结构化返回继续对话

Zod 草案：

```ts
import { z } from "zod";
import { ChatStatePatchSchema } from "./state-patch";
import { ChatSubAgentKindSchema } from "./agent-delegation";

export const ChatAgentArtifactRefSchema = z.object({
  kind: z.string(),
  id: z.string(),
});

export const ChatAgentExecutionStatusSchema = z.enum([
  "completed",
  "blocked",
  "skipped",
]);

export const ChatAgentResultSchema = z.object({
  agent: ChatSubAgentKindSchema,
  goal: z.string(),
  status: ChatAgentExecutionStatusSchema,
  summary: z.string(),
  outputs: z.record(z.string(), z.unknown()).default({}),
  state_patch: ChatStatePatchSchema.optional(),
  artifacts: z.array(ChatAgentArtifactRefSchema).default([]),
});

export const ChatAgentResultListSchema = z.array(
  ChatAgentResultSchema
).default([]);
```

字段说明：

- `status`
  让 orchestrator 能区分是完成、阻塞还是跳过
- `outputs`
  专业节点产出的结构化结果
- `state_patch`
  允许专业节点回写对话状态
- `artifacts`
  允许显式关联 Blueprint / Recipe / Project / Feature 等产物

## 七、与现有 action 体系的关系

这些新增字段不是替代现有：

- `next_action`
- `recommended_actions`
- `pending_action_decision`

而是给它们补上更清楚的编排语义。

建议关系如下：

- `next_action`
  回答“这次做什么”
- `recommended_actions`
  回答“有哪些可推进动作”
- `delegation_intents`
  回答“需要谁来做”
- `agent_results`
  回答“谁做了什么，结果如何”

## 八、推荐在 ChatTurnResult 中的新增位置

建议把新增字段放在 `ChatTurnResultSchema` 的高层，而不是塞进 `meta`。

示意：

```ts
export const ChatTurnResultSchema = z.object({
  reply_md: z.string(),
  state_patch: ChatStatePatchSchema,
  questions: ChatQuestionsSchema,
  stage: ChatStageSchema,
  stage_meta: ChatStageMetaSchema,
  next_action: ChatNextActionSchema,
  interaction_mode: ChatInteractionModeSchema,
  reasoning_summary: z.string().optional(),
  recommended_actions: z.array(ChatRecommendedActionCandidateSchema).default([]),
  pending_action_decision: ChatPendingActionDecisionSchema.default({
    decision: "none",
    payload_patch: {},
  }),

  project_mode: ChatProjectModeSchema.optional(),
  conversation_stage: ChatConversationStageSchema.optional(),
  project_facts: ChatProjectFactsSchema.optional(),
  iteration_facts: ChatIterationFactsSchema.optional(),
  delegation_intents: ChatDelegationIntentListSchema,
  agent_results: ChatAgentResultListSchema,
});
```

第一版如果想更保守，也可以先只加：

- `project_mode`
- `conversation_stage`
- `project_facts`
- `delegation_intents`

而把 `iteration_facts` 和 `agent_results` 放到第二阶段。

## 九、第一版推荐最小落地组合

如果要控制复杂度，我建议先上这一组最小字段：

### 必须先上

- `project_mode`
- `conversation_stage`
- `project_facts`
- `delegation_intents`

### 第二批再上

- `iteration_facts`
- `agent_results`

原因：

- 前四个字段先解决“怎么编排”
- 后两个字段再解决“怎么长期跟踪”

## 十、字段设计上的几个硬约束

### 1. `project_mode` 不要从回复文本反推

它必须是显式枚举值。

### 2. `project_facts.project_exists` 要优先于主观判断

不要让 Main Agent 只凭语气把未创建项目说成已存在项目。

### 3. `delegation_intents` 不要变成自由文本任务列表

必须有：

- `agent`
- `goal`
- `input_scope`

否则编排层无法稳定消费。

### 4. `iteration_facts.active_feature_stage` 不要直接复用任意字符串

后续建议对齐 Feature 真实阶段枚举，而不是永久开放字符串。

## 总结

这版 Zod 草案的核心，是在现有 chat 协议之上补出一层真正的编排状态：

- 用 `project_mode` 表达主场
- 用 `conversation_stage` 表达当前推进阶段
- 用 `project_facts` 表达真实项目事实
- 用 `iteration_facts` 表达项目迭代事实
- 用 `delegation_intents` 表达 Main Agent 的专业委托
- 用 `agent_results` 表达子 Agent 的结构化回传

这样后续的 Main Agent / Orchestrator / Domain Agent 才能围绕稳定边界继续演进，而不是把流程继续堆在 prompt 和 action 分支里。
