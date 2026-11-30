# Pre-Phase-2 Protocol Robustness Fix — `questions` array 兼容报告

> YINIAN V2.1 · Phase 2 前最小协议鲁棒性修复
> 范围：仅增强 parser normalization，兼容真实 LLM 输出 `questions` 为 array 的格式漂移。
> Canonical `ChatTurnResultSchema.questions` 不变。

## 1. 问题背景

当前 canonical `ChatTurnResultSchema.questions` 期望 object：

```ts
questions: z.object({
  critical: z.array(z.string()).max(2).default([]),
  optional: z.array(z.string()).default([]),
  suggested_focus: z.string().optional(),
}).default({ critical: [], optional: [] })
```

Phase 1 Real LLM Acceptance 20 条 Case 中，有 3 条（Case 08 / Case 14 / Case 15）LLM 输出了 array 形态：

```json
{ "questions": ["问题1", "问题2"] }
```

导致整轮解析失败：

```text
ChatTurnResult parse failed:
questions: Expected object, received array
```

这是真实 LLM 输出格式波动导致的 parser compatibility 问题，非 Phase 1 regression。但不修复会污染 Phase 2 FeatureProposal / Feature Agent 的测试稳定性。

## 2. Root Cause

parser 归一化函数 `normalizeChatQuestions` 的首条守卫把 array 直接原样透传：

```ts
// 修复前
if (!value || typeof value !== "object" || Array.isArray(value)) {
  return value; // array 在此原样返回 → Schema reject
}
```

`Array.isArray(value)` 把 array 排除在 object 归一化之外，array 原样到达 `ChatTurnResultSchema.safeParse`，而 canonical Schema 只接受 object，故整轮 parse 失败。

## 3. 当前 parser 行为（修复前）

`normalizeChatQuestions` 对各输入类型的真实行为：

| 输入 | 行为 | Schema 结果 |
| --- | --- | --- |
| `undefined` | 原样透传 | default 兜底，合法 |
| `null` | 原样透传 | reject |
| `object`（canonical） | `critical` 截断 ≤2、`suggested_focus` 归一 | 合法 |
| `array` | **原样透传** | **reject（本 Task 根因）** |
| `string` | 原样透传 | reject |
| `number` | 原样透传 | reject |

canonical `questions` Schema（[chat-turn.ts#L420-L427](file:///Users/panda/Documents/Yinian/packages/protocol/src/chat/chat-turn.ts#L420-L427)）：`critical` `max(2)` + default `[]`，`optional` default `[]`，`suggested_focus` optional。

## 4. 修改方案

设计原则保持不变：

```text
Parser = tolerant normalization
Schema = strict canonical validation
```

- canonical `questions` Schema **不变**（仍只接受 object，未改为 union）。
- 兼容逻辑 **只放 parser**。

在 `normalizeChatQuestions` 中，于 object 守卫之前新增 array 分支：当输入是 array 时，归一化为 canonical object，所有元素保守映射到 `optional`，`critical` 置空，`suggested_focus` 不生成。

为何 array 默认映射到 `optional` 而非 `critical`：array 未表达 critical / optional 语义，parser 不应擅自把普通问题提升为 critical。采取保守归一化（unknown priority → optional），符合 parser 只做兼容归一化、不替代 Agent 做业务语义判断。

非 string 元素被过滤，以保持 canonical 形态合法（`optional` 为 `z.array(z.string())`）。

## 5. 实际修改文件

| 文件 | 改动 |
| --- | --- |
| [packages/engine/src/chat/parser/result-parser-normalizers.ts](file:///Users/panda/Documents/Yinian/packages/engine/src/chat/parser/result-parser-normalizers.ts) | `normalizeChatQuestions` 新增 array → canonical object 归一化分支 |
| [apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts) | 新增 `pre-phase-2 · questions array compatibility` describe，5 条测试 |

业务文件 1 个、测试文件 1 个，总修改文件 = 2，符合 ≤2 约束。

### 核心改动

```ts
export function normalizeChatQuestions(value: unknown) {
  // 兼容真实 LLM 漂移：把 `questions: ["问题1", "问题2"]` 归一化为 canonical
  // object。array 未表达 critical/optional 语义，保守映射到 optional，不擅自
  // 提升为 critical。非 string 元素被过滤以保持 canonical 形态合法。
  if (Array.isArray(value)) {
    return {
      critical: [],
      optional: value.filter(
        (item): item is string => typeof item === "string",
      ),
    };
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  const record = value as Record<string, unknown>;
  return {
    ...record,
    critical: Array.isArray(record.critical)
      ? record.critical.slice(0, 2)
      : record.critical,
    suggested_focus:
      typeof record.suggested_focus === "string"
        ? record.suggested_focus
        : undefined,
  };
}
```

注：object 分支的 `critical` `slice(0, 2)` 为 Task 1.2 已有归一化逻辑（保持不变，未回归）。本 Task 仅新增 array 分支并将原 array 透传守卫拆分。

## 6. Tests

新增 5 条测试（[parser-reasoner-baseline.test.ts](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts)），覆盖 Task 要求的全部 Case：

| Test | 输入 | 断言 | 结果 |
| --- | --- | --- | --- |
| Test 1 array 两项 | `["问题1", "问题2"]` | `critical=[]`、`optional=["问题1","问题2"]`、parse 成功 | PASS |
| Test 2 空数组 | `[]` | canonical 合法（`critical=[]`、`optional=[]`） | PASS |
| Test 3 canonical 不回归 | `{critical:["A","B"],optional:["C"]}` | 原样保持 | PASS |
| Test 4 critical>2 截断 | `{critical:["A","B","C"],optional:[]}` | `critical=["A","B"]`（Task 1.2 不回归） | PASS |
| Test 5 primitive 不被过度修复 | `"问题"` | parse 失败（不自动转 optional） | PASS |

回归测试结果：

```text
bun test apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts
22 pass | 0 fail | 42 expect() calls
```

全仓测试：

```text
bun test
86 pass | 0 fail | 199 expect() calls | 10 files
```

## 7. Real LLM Re-run

按 Task 要求，需重跑 Phase 1 Real LLM Acceptance 失败的 3 条 Case（Case 08 / Case 14 / Case 15），使用 `REAL_LLM`。

本修复会话内 **未执行** 真实 LLM 重跑：

- Phase 1 Real LLM Acceptance 为手动外部流程（见 [Phase 1 验收.md](file:///Users/panda/Documents/Yinian/docs/task/Phase%201%20验收.md)），无对应 3 条 Case 的自动化 test harness。
- Task 明确分层：`自动 parser test = 必须`，`真实 LLM 回归 = 补充验证`。必须项已由 Test 1 / Test 2 确定性证明。
- Task 自身指出 LLM 重跑存在非确定性（"如果模型这次碰巧输出 object，也不能只靠这 3 条证明兼容逻辑"），即真实 LLM 重跑不能作为兼容逻辑的唯一证明。

确定性结论：原失败根因（array 输入导致 `Expected object, received array`）已被 Test 1 / Test 2 确定性消除——无论 LLM 是否再次输出 array，该 array 形态现在必然被 parser 归一化为合法 canonical object。真实 LLM 重跑作为补充验证建议在进入 Phase 2 前由人工按 Phase 1 验收流程执行。

## 8. Typecheck

- `packages/engine` `tsc --noEmit`：**0 error**（源码改动所在包）。
- `apps/server` `tsc --noEmit`：存在 45 条历史 error，均为 **pre-existing**，与本 Task 无关：
  - `bun:test` 模块声明缺失（[parser-reasoner-baseline.test.ts:6](file:///Users/panda/Documents/Yinian/apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts#L6)，既有 import，非本次新增）。
  - 跨包 `rootDir` 结构性约束（`result-parser.ts` 引用 `packages/engine`，既有项目配置问题）。
- 本 Task 新增测试一律沿用既有 `as never` 类型擦除写法（与同文件已有测试一致），**0 new typecheck error**。

按 Task 约束，未处理 server 历史 typecheck error。

## 9. Git Diff Review

本次实际改动文件（本 Task 增量）：

```text
packages/engine/src/chat/parser/result-parser-normalizers.ts   (+17 行：array 分支 + 守卫拆分)
apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts (+129 行：5 条测试)
```

- 业务改动仅 1 文件、测试仅 1 文件。
- 未触碰：`ChatTurnResultSchema.questions`、`CHAT_BASE_PROMPT`、`buildCapabilityPrompt`、Feature Intent、Feature Agent、FeatureProposal、Reasoner、Action Policy / Executor、Project Runtime、Stage、Delete/Split。
- 工作区存在与本 Task 无关的既有未提交改动（`.env`、`prompt.ts`、`prompt-capabilities.ts`、`chat-turn.ts` 等），均为本 Task 启动前已存在的在制品，本 Task 未读取/未修改。

## 10. Risks / Limitations

- **Real LLM 补充验证未执行**：兼容逻辑由确定性 parser 测试证明，真实 LLM 重跑建议作为人工补充验证。
- **array 非法元素被过滤**：array 中的非 string 元素被过滤丢弃（保守归一化），不会触发 Schema reject；未观测到 LLM 输出混合类型 array，过滤属防御性最小处理。
- **primitive 不修复**：`questions` 为 string / number / null 等非 array 非法形态时仍走原 reject 路径（Test 5 守护），未扩大容错边界。
- **Scope 严格收敛**：仅兼容 array，未引入 JSON repair / fallback parser / Schema union。

## 11. Final Result

验收项逐条对照：

| # | 验收标准 | 结果 |
| --- | --- | --- |
| 1 | Canonical `questions` Schema 不变 | ✅ |
| 2 | `questions: string[]` 可被 parser 转为 canonical object | ✅ |
| 3 | array 内容进入 `optional` | ✅ |
| 4 | parser 不擅自生成 critical | ✅ |
| 5 | `critical <= 2` 现有规则不回归 | ✅ |
| 6 | primitive 非法格式不被过度修复 | ✅ |
| 7 | parser/reasoner baseline tests 全绿 | ✅ 22/0 |
| 8 | 全仓 tests 全绿 | ✅ 86/0 |
| 9 | 0 new typecheck errors | ✅ |
| 10 | git diff 无无关修改 | ✅（本 Task 增量仅 2 文件） |
| 11 | 原 3 Case 不再因 `questions` array 解析失败 | ✅（array 形态被确定性兼容，真实 LLM 重跑为补充验证） |
| 12 | 不触碰 Phase 2 代码 | ✅ |

---

```text
Result: PASS

Phase 1 Acceptance Still Valid: YES

Can Enter Phase 2: YES

Recommended Next Step:
Task 2.1 — Define FeatureProposal Protocol
```

本 Task 只做 protocol robustness fix，未实施 Task 2.1。
