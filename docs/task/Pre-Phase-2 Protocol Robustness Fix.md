你正在对 YINIAN V2.1 做一个进入 Phase 2 前的最小协议鲁棒性修复。

当前状态：

* Phase 0 ✅
* Phase 1 Engineering Acceptance ✅
* Phase 1 Real LLM Acceptance ✅
* Phase 1 Final Acceptance ✅
* Phase 2 尚未开始

真实 LLM 验收中发现一个非 Phase 1 回归、但会影响后续 Phase 2 测试稳定性的协议兼容问题：

# Task：兼容 LLM `questions` array 输出，避免 ChatTurnResult 整轮 parse failure

## 一、问题背景

当前 canonical `ChatTurnResultSchema.questions` 期望：

```ts
questions: {
  critical: string[]
  optional: string[]
  suggested_focus?: string
}
```

但真实 LLM 在 Phase 1 Real LLM Acceptance 中，20 条 Case 有 3 条输出了类似：

```json
{
  "questions": [
    "问题1",
    "问题2"
  ]
}
```

导致：

```text
ChatTurnResult parse failed:
questions: Expected object, received array
```

这三个 Case 分别出现在：

* Case 08
* Case 14
* Case 15

这是一个真实 LLM 输出格式波动导致的 parser compatibility 问题。

不是 Phase 1 regression。

但如果不修，会污染 Phase 2 FeatureProposal / Feature Agent 的测试结果。

---

# 二、Task 目标

保持 canonical Schema 不变。

增强 parser normalization：

```text
LLM raw output
↓
normalizeChatQuestions
↓
canonical questions object
↓
ChatTurnResultSchema.safeParse
```

当 LLM 输出：

```json
{
  "questions": [
    "问题1",
    "问题2"
  ]
}
```

parser 应兼容转换为 canonical form。

推荐目标：

```json
{
  "questions": {
    "critical": [],
    "optional": [
      "问题1",
      "问题2"
    ]
  }
}
```

如果当前 `questions` canonical 结构中存在其他必需/default 字段，则按现有 Schema 默认行为保持兼容。

---

# 三、核心设计原则

必须保持：

```text
Parser = tolerant normalization
Schema = strict canonical validation
```

不要因为真实 LLM 有格式波动，就把 Schema 改成：

```ts
object | array
```

canonical protocol 仍然只允许 object。

兼容逻辑只放 parser。

---

# 四、为什么 array 默认映射到 optional

默认建议：

```text
questions: string[]
→ questions.optional
```

而不是：

```text
→ questions.critical
```

原因：

LLM 只输出 array 时没有表达 critical / optional 的语义。

不能由 parser 擅自把普通问题提升为 critical。

因此采取更保守的 canonical normalization：

```text
unknown priority
→ optional
```

这符合：

* parser 只做兼容归一化
* 不替代 Agent 做业务语义判断
* 不人为提升问题优先级

---

# 五、需要先检查当前实现

重点检查：

```text
packages/engine/src/chat/parser/result-parser-normalizers.ts
```

尤其：

```text
normalizeChatQuestions
```

确认当前函数对以下输入的真实行为：

```text
undefined
null
object
array
string
number
```

同时确认：

```text
ChatTurnResultSchema.questions
```

当前 canonical schema/default。

---

# 六、目标兼容行为

至少支持以下场景。

## Case A：Canonical object

输入：

```json
{
  "critical": ["必须确认的问题"],
  "optional": ["可选问题"],
  "suggested_focus": "当前重点"
}
```

输出：

```text
保持现有行为不变
```

不能破坏 Task 1.2 已实现的：

```text
critical <= 2
```

归一化行为。

---

## Case B：Array

输入：

```json
[
  "问题1",
  "问题2"
]
```

输出：

```json
{
  "critical": [],
  "optional": [
    "问题1",
    "问题2"
  ]
}
```

---

## Case C：空 Array

输入：

```json
[]
```

输出：

```json
{
  "critical": [],
  "optional": []
}
```

或与当前 canonical default 完全等价的结果。

---

## Case D：非合法 primitive

例如：

```json
"请问你的预算？"
```

或：

```json
123
```

不要擅自做过多兼容。

原则：

```text
只兼容真实观测到的合理 LLM 漂移
```

如果当前 parser 的既有策略是：

```text
原样透传 → Schema reject
```

则保持。

不要把本 Task 扩大成万能容错 parser。

---

# 七、不要做的事情

本 Task 禁止：

* 修改 `ChatTurnResultSchema.questions` 为 union
* 修改 `questions` canonical protocol
* 修改 CHAT_BASE_PROMPT
* 修改 buildCapabilityPrompt
* 修改 Feature Intent
* 修改 Feature Agent
* 新增 FeatureProposal
* 修改 Reasoner
* 修改 Action Policy
* 修改 Action Executor
* 修改 Project Runtime
* 修改 Stage
* 处理 Delete / Split
* 处理 server 历史 typecheck error
* 处理 Task 1.2 其他遗留 G2 / D1-D5
* 增加通用 LLM repair framework
* 引入 JSON repair library
* 新增复杂 fallback parser

只解决：

```text
questions array → canonical questions object
```

---

# 八、建议修改范围

预计主要修改：

```text
packages/engine/src/chat/parser/result-parser-normalizers.ts
```

测试优先复用：

```text
apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts
```

如当前 parser 有更直接的单元测试文件，也可使用，但不要为了这个 Task 新建复杂测试体系。

主要业务修改文件原则上：

```text
1 个
```

测试文件：

```text
1 个
```

总修改文件尽量 <= 2。

---

# 九、测试要求

至少增加以下测试。

## Test 1：array 两项

输入：

```json
questions: ["问题1", "问题2"]
```

断言：

```json
questions: {
  critical: [],
  optional: ["问题1", "问题2"]
}
```

并且整个：

```text
parseChatTurnResult
```

成功。

---

## Test 2：array 空数组

输入：

```json
questions: []
```

断言 canonical output 合法。

---

## Test 3：canonical object 不回归

输入：

```json
{
  "critical": ["A", "B"],
  "optional": ["C"]
}
```

输出保持：

```json
{
  "critical": ["A", "B"],
  "optional": ["C"]
}
```

---

## Test 4：critical > 2 仍按 Task 1.2 行为截断

输入：

```json
{
  "critical": ["A", "B", "C"],
  "optional": []
}
```

输出：

```json
{
  "critical": ["A", "B"],
  "optional": []
}
```

确保本次修改没有破坏 Task 1.2。

---

## Test 5：primitive 不被过度修复

例如：

```json
questions: "问题"
```

按当前既有策略：

* 如果原来 Schema reject，则继续 reject
* 不要自动转成 optional

重点证明：

```text
只兼容 array
不扩大容错边界
```

---

# 十、回归测试

实施后执行：

```text
bun test apps/server/src/modules/chat/__tests__/parser-reasoner-baseline.test.ts
```

然后：

```text
bun test
```

要求：

```text
0 fail
```

并确认没有新的 typecheck error。

---

# 十一、真实 LLM 回归

代码通过后，重新跑 Phase 1 Real LLM Acceptance 中失败的 3 个 Case：

```text
Case 08
技术栈暂时用 React

Case 14
把登录改成验证码

Case 15
登录再支持 Google
```

必须使用：

```text
REAL_LLM
```

不得使用 Mock 替代。

重点验证：

```text
不再因 questions array 导致 ChatTurnResult parse failed
```

如果模型这次碰巧输出 object，也不能只靠这 3 条证明兼容逻辑。

所以：

```text
自动 parser test = 必须
真实 LLM 回归 = 补充验证
```

---

# 十二、验收标准

只有全部满足才 PASS：

1. Canonical `questions` Schema 不变
2. `questions: string[]` 可被 parser 转为 canonical object
3. array 内容进入 `optional`
4. parser 不擅自生成 critical
5. `critical <= 2` 现有规则不回归
6. primitive 非法格式不被过度修复
7. parser/reasoner baseline tests 全绿
8. 全仓 tests 全绿
9. 0 new typecheck errors
10. git diff 无无关修改
11. Phase 1 Real LLM 原 3 个失败 Case 不再因 `questions` array 解析失败
12. 不触碰 Phase 2 代码

---

# 十三、失败处理

如果发现：

```text
questions array
```

并不是唯一导致这三个 Case parse fail 的问题，或者修复必须扩大到：

* Schema redesign
* Prompt redesign
* Result repair framework
* Feature Intent

则停止。

不要自行扩大范围。

报告：

```text
NEEDS_REVIEW
```

并说明真实原因。

---

# 十四、输出报告

生成：

```text
docs/orchestration/migration/pre-phase-2-questions-compat-report.md
```

至少包含：

1. 问题背景
2. Root Cause
3. 当前 parser 行为
4. 修改方案
5. 实际修改文件
6. Tests
7. Real LLM Re-run
8. Typecheck
9. Git Diff Review
10. Risks / Limitations
11. Final Result

最终：

```text
Result: PASS | FAIL | NEEDS_REVIEW

Phase 1 Acceptance Still Valid: YES | NO

Can Enter Phase 2: YES | NO

Recommended Next Step:
Task 2.1 — Define FeatureProposal Protocol
```

本 Task 只做 protocol robustness fix。

不要实施 Task 2.1。
