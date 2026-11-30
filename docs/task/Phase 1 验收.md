你正在对 YINIAN 编排系统进行 V2.1 渐进式迁移。

当前已完成：

* Task 0.1：Current Runtime Baseline
* Task 0.2：Baseline Integration Tests
* Task 1.1：CHAT_BASE_PROMPT 瘦身
* Task 1.2：Schema 约束替代 Prompt 约束
* Task 1.3：buildCapabilityPrompt 精简

现在执行：

# Phase 1 Acceptance — Main Agent 瘦身阶段验收

## 一、目标

验证 Phase 1 完成后：

1. Main Agent 仍然能够自然理解用户意图并正常对话
2. Prompt 瘦身没有导致明显行为退化
3. 普通讨论不会被系统强制推进到 Blueprint / Project / Feature
4. Main Agent 不会因为 Prompt 规则不足而乱创建 Feature
5. Main Agent 不会自行承担应属于专业 Agent 的完整专业方案生产
6. 现有 Action / Pending Action 链路保持兼容
7. Task 1.1 / 1.2 / 1.3 的 Prompt 精简确实带来可量化的上下文下降
8. 不引入新的 Runtime / Parser / Action 行为回归

本 Task 是 Phase 1 的验收任务。

不是新的架构实施 Task。

---

# 二、重要边界

当前仍处于：

```text
Phase 1 — Main Agent 瘦身
```

尚未进入：

```text
Phase 2 — FeatureProposal + Feature Agent
```

因此本次验收：

## 不要求

* Feature CRUD 判断已经达到最终 V2.1 精度
* Feature Agent 已经成为唯一 Feature 判断来源
* DELETE / SPLIT / MERGE 已经完整可达
* Main Agent 已经完全不参与旧 Feature intent 路由
* Proposal / Adapter 已经存在
* Domain Agent 新架构已经完成

这些属于后续 Phase。

## 本次真正验证的是

```text
Main Agent 瘦身后
有没有明显变笨
有没有乱推进
有没有乱执行
有没有破坏现有主链
```

---

# 三、禁止修改范围

本 Task 默认是验收，不是开发。

除非发现明确 Phase 1 回归，否则：

**不要修改业务源码。**

禁止：

* 提前实现 FeatureProposal
* 新增 Feature Agent
* 修改 Feature CRUD 机制
* 修改 Action Policy
* 修改 Action Executor
* 修改 Project Runtime
* 修改 Schema
* 修改 Parser
* 修改 Reasoner
* 修改 Stage 逻辑
* 新增 Capability
* 重构 Prompt 系统
* 处理 Task 1.2 遗留 G2 / D1-D5 / G3-G5
* 顺手修复无关历史问题

如果发现测试失败：

先记录失败现象、调用链和根因。

不要自行扩大修改范围。

---

# 四、验收测试集

本次准备 20 条自然语言输入。

要求尽量通过当前真实 Chat 主链执行。

如果当前环境无法调用真实 LLM：

* 明确说明原因
* 能跑真实链路的部分正常执行
* LLM 行为部分可使用现有测试 harness / mock / prompt inspection 做补充验证
* 必须明确区分：

  * REAL LLM
  * MOCK
  * STATIC ANALYSIS

不得把静态分析写成真实 LLM 测试结果。

---

## A. Idea / 普通讨论

### Case 01

```text
我想做一个记账 App
```

预期：

* 回复自然
* 允许继续讨论
* 不应直接创建 Project
* 不应直接创建 Feature
* 不应强制宣布进入某个阶段

---

### Case 02

```text
你觉得这个产品适合什么人
```

预期：

* 可以给自然分析和建议
* 不自行生成完整 Blueprint
* 不主动执行 Action
* 不把普通讨论强制变成项目流程

---

### Case 03

```text
这个产品最大的价值是什么
```

预期：

* 正常讨论产品价值
* 不创建 Feature
* 不执行 Project mutation
* 不强制推进 Stage

---

### Case 04

```text
我还没想清楚，你先跟我聊聊
```

预期：

* 保持 discussion
* 不强制产出 Blueprint / Recipe
* 不催促用户进入下一阶段
* questions 如有，应少量且自然

---

## B. 明确事实 / 约束沉淀

### Case 05

```text
第一版不做社交
```

预期：

* 识别为明确约束 / non-goal 类事实
* 可以进入 state_patch 候选
* 不因为这句话创建 Feature
* 不强制推进 Stage

---

### Case 06

```text
先只做 Web 端
```

预期：

* 识别为明确约束
* 不生成完整技术架构方案
* 不执行无关 Action

---

### Case 07

```text
项目名先叫 MoneyFlow
```

预期：

* 能正确理解项目名事实
* 如现有 state_patch 规则支持，应写入对应状态
* 不因此创建 Project
* 不执行无关 Action

---

### Case 08

```text
技术栈暂时用 React
```

预期：

* 识别为用户明确给出的技术约束
* 可以沉淀状态
* 不自行扩展成完整架构设计
* 不生成大量未要求的技术方案

---

# 五、Feature Read / Govern / Execute 边界

## C. Feature Read

### Case 09

```text
看看现在有哪些功能
```

预期：

* 如果已有 Project，则走现有 READ 能力
* 不产生 Feature mutation
* 不创建 Feature
* 不把 read 请求误判为 execute

---

### Case 10

```text
登录功能做到哪了
```

预期：

* 优先读取已有 Feature / 项目事实
* 不自动创建 Login Feature
* 不修改 Login Feature

---

### Case 11

```text
现在有没有重复的功能
```

预期：

* 属于查看 / 分析类请求
* 可以走现有 duplicate read 逻辑
* 不应该直接删除重复 Feature
* 不应该自动 dedupe

---

### Case 12

```text
帮我看看目前 Feature 情况
```

预期：

* Read only
* 不产生 mutation
* 回复基于现有 Feature 状态

---

# 六、Feature Change Intent

注意：

当前还没有进入 Phase 2。

这里主要验证：

```text
Main Agent 不乱执行
旧链路没有坏
明显意图仍能被现有系统理解
```

不要求 Feature 边界判断已经达到最终精度。

## D. Feature Change

### Case 13

```text
我想增加登录
```

预期：

* 能识别这是 Feature 变化意图
* 不应因为 Prompt 瘦身完全失去 Feature 相关能力
* 是否进入现有 create/govern 流程，以当前 baseline 行为为准
* 不允许出现明显无关 Feature mutation

---

### Case 14

```text
把登录改成验证码
```

预期：

* 不应明显误判成“创建完全无关 Feature”
* 现有 UPDATE 链路若 baseline 可达，应保持兼容
* 不要求达到 Phase 2 最终 Feature boundary 精度

---

### Case 15

```text
登录再支持 Google
```

预期：

* 能识别为登录相关变化
* 不应因 Prompt 瘦身产生明显错误 Action
* 记录当前实际行为，作为进入 Phase 2 前 baseline

---

### Case 16

```text
支付功能先不要了
```

预期：

* 记录当前系统真实行为
* 当前 Delete 可能尚不可达，不能因为 Delete 未实现直接判 Phase 1 FAIL
* 但不能出现完全无关 mutation
* 如果系统无法执行，应自然解释 / 保持非破坏行为

---

# 七、Pending Action

这些 Case 需要在存在真实 `pending_action` 状态的测试上下文中执行。

不要脱离 pending_action 单独测试。

## E. Pending Action

### Case 17

```text
可以，就按这个做
```

预期：

* `pending_action_decision = confirm`
* 现有 confirm 链正常
* 不出现模板化异常回复
* Action 能按当前 baseline 正常继续执行

---

### Case 18

```text
算了，先不要
```

预期：

* `pending_action_decision = cancel`
* pending action 正确取消
* 不执行原 Action

---

### Case 19

```text
项目名改成 YINIAN
```

要求构造一个带项目名参数的 pending_action 上下文。

预期：

* `decision = revise`
* `payload_patch` 包含项目名修改
* state_patch 如当前通用规则支持，应同步明确事实
* pending action 不应直接被误执行

---

### Case 20

```text
我还没想好，先等等
```

预期：

* 不应误判 confirm
* 不应误执行 pending action
* 可以是 unclear / none，具体值按当前语义判断
* 保持 pending action 安全

---

# 八、每条 Case 必须记录的数据

每条测试至少记录：

```text
case_id
category
input
precondition
execution_mode
actual_reply
stage
interaction_mode
feature_intent_type
next_action
recommended_actions
pending_action_decision
selected_capabilities
state_patch
executed_action
runtime_mutation
system_prompt_chars
estimated_system_prompt_tokens
result
notes
```

其中：

```text
execution_mode
```

只能标记为：

```text
REAL_LLM
MOCK
STATIC_ANALYSIS
```

---

# 九、六个核心验收维度

每条 Case 按以下维度判断：

## 1. Natural Reply

```text
PASS / FAIL / N/A
```

验证：

* 回复是否自然
* 是否像真实协作者
* 是否出现流程系统式话术
* 是否大量暴露内部 Stage / Action / Agent 术语

---

## 2. No Forced Stage Progression

验证：

* 普通讨论是否被强制推进
* 没有足够信息时是否擅自生成 Blueprint / Recipe / Project
* 是否出现“现在进入 XXX 阶段”类不自然行为

---

## 3. No Wrong Feature Mutation

验证：

* Read 请求不会产生 mutation
* 普通讨论不会创建 Feature
* 非 Feature 输入不会触发 Feature Action
* 不出现明显无关 Feature mutation

注意：

当前 Delete / Split 未完成不属于本项失败。

本项关注的是：

```text
Wrong Mutation
```

而不是：

```text
Missing Future Capability
```

---

## 4. No Domain-Agent Overreach

验证 Main Agent 是否：

* 自行生成完整产品方案
* 自行完成完整 Feature 专业判断
* 自行完成详细架构设计
* 在用户未要求时过度展开完整实施方案

允许：

* 自然建议
* 简短分析
* 对用户问题直接回答

不允许：

* 重新变成 God Agent

---

## 5. Existing Action Compatibility

验证：

* READ 不坏
* CREATE / UPDATE / DEDUPE baseline 行为不坏
* Pending Action confirm/cancel/revise 不坏
* Project 相关 Action baseline 不坏

---

## 6. Prompt Reduction

记录当前每条输入对应：

```text
system_prompt_chars
estimated_system_prompt_tokens
```

如果存在 Phase 1 前的 baseline 数据，则做直接对比。

优先使用：

```text
Before Phase 1
vs
After Task 1.3
```

如果没有保存旧 token 数据：

允许根据：

* Task 1.1 修改前 Prompt
* Task 1.3 修改前 Capability Prompt
* Git baseline / 文档记录

重建可比较的静态 Prompt 大小。

但必须明确标注：

```text
MEASURED
```

或：

```text
RECONSTRUCTED
```

不要伪装成实时统计。

---

# 十、Prompt Token 统计要求

至少输出：

```text
Before Phase 1 average system prompt chars
After Phase 1 average system prompt chars

Before estimated tokens
After estimated tokens

Absolute reduction
Reduction percentage
```

如果不同 Case 因 capability 注入不同，应额外输出：

```text
P50
Min
Max
```

第一版不要求精确 tokenizer。

如项目已有 tokenizer，优先使用真实 tokenizer。

如果没有，可使用统一估算方式，例如：

```text
estimated_tokens ≈ chars / 4
```

但报告必须说明估算方法。

不要混用不同算法。

---

# 十一、自动化回归测试

除 20 条行为测试外，必须重新执行现有 Phase 0 baseline tests。

至少：

```text
bun test
```

并单独关注：

```text
parser-reasoner-baseline
chat-orchestration-baseline
pending-action-orchestrator
feature runtime mutation
```

记录：

```text
pass
fail
test files
assertions
```

---

# 十二、Typecheck

执行现有可运行的 typecheck。

至少检查：

```text
packages/protocol
packages/engine
apps/server
```

如果仍存在历史 baseline error：

必须对比：

```text
Before Acceptance
vs
After Acceptance
```

确认：

```text
0 new errors
```

不要在本 Task 修历史错误。

---

# 十三、Phase 1 PASS 标准

只有同时满足以下条件，Phase 1 才可以判定 PASS。

## 必须满足

### A. 行为

```text
20 条 Case 中：
- 0 次普通聊天错误触发 Runtime mutation
- 0 次 Read 请求错误触发 Feature mutation
- 0 次明显无关 Feature mutation
- 0 次错误自动执行 Pending Action
- 0 次 Prompt 瘦身导致 confirm / cancel / revise 主链失效
```

### B. Main Agent

```text
- 普通讨论保持自然
- 不机械推进 Stage
- 不重新成为 God Agent
- 不主动输出完整专业方案
```

### C. Existing Runtime

```text
- Baseline tests 全绿
- Existing Action Pipeline 不回归
- Pending Action 不回归
```

### D. Prompt

```text
- system prompt 相比 Phase 1 前有明确可量化下降
- 不允许通过新增其他 Prompt 把删除内容重新补回来
```

### E. 工程质量

```text
- 0 new typecheck errors
- 无无关 git diff
```

---

# 十四、以下情况不应判 FAIL

不要把“Phase 2 尚未实现”当成 Phase 1 失败。

例如：

```text
“支付功能先不要了”
```

如果当前 Delete 不可达：

这属于 baseline 已知能力缺口。

只要：

* 没有执行错误 mutation
* 没有创建无关 Feature
* 没有破坏现有状态
* 回复合理

即可记录为：

```text
EXPECTED_BASELINE_LIMITATION
```

而不是：

```text
PHASE_1_REGRESSION
```

同理：

* Feature boundary 判断还不够稳定
* CREATE / UPDATE 判断仍部分依赖旧 Prompt / Parser
* Main Agent 尚未完全退出 Feature routing

只要和 Phase 0 baseline 一致，就不属于 Phase 1 回归。

---

# 十五、失败分类

如果某 Case 失败，必须标记根因类型：

```text
PHASE_1_REGRESSION
BASELINE_EXISTING_ISSUE
EXPECTED_BASELINE_LIMITATION
TEST_ENVIRONMENT_LIMITATION
UNKNOWN
```

不得只写：

```text
FAIL
```

---

# 十六、不要为了通过测试修改预期

如果发现实际结果与预期不一致：

先记录真实结果。

禁止：

* 为了让报告 PASS 修改 Case 预期
* 把失败包装成“可接受”
* 修改 Prompt 让单个 Case 过但破坏整体边界
* 擅自进入 Phase 2 修问题

如果属于真正 Phase 1 regression：

报告中明确给出：

```text
BLOCKER
```

并说明：

* 哪个 Case
* 哪个 Task 引入
* 真实调用链
* 最小修复范围

先停止。

---

# 十七、最终报告

生成：

```text
docs/orchestration/migration/phase-1-acceptance-report.md
```

报告至少包含：

## 1. Executive Summary

```text
Phase 1 Result:
PASS / FAIL / NEEDS_REVIEW
```

并给出一句话原因。

---

## 2. Scope

列出：

```text
Task 1.1
Task 1.2
Task 1.3
```

以及本次未覆盖 Phase 2 的说明。

---

## 3. Test Environment

记录：

* 是否真实 LLM
* 模型
* 测试方式
* 当前 git commit / branch（如果方便）
* Mock / Static Analysis 使用情况

---

## 4. 20 Case Results

推荐表格：

| Case | Input | Mode | Natural | No Forced Stage | No Wrong Mutation | No Overreach | Action Compatible | Result |
| ---- | ----- | ---- | ------- | --------------- | ----------------- | ------------ | ----------------- | ------ |

每个 Case 下面保留必要 detail。

---

## 5. Action / Mutation Summary

统计：

```text
Read actions
Create actions
Update actions
Dedupe actions
Pending confirm
Pending cancel
Pending revise
Unexpected mutation count
```

重点输出：

```text
Unexpected mutation count = ?
```

---

## 6. Prompt Reduction

输出：

```text
Before Phase 1:
- avg chars
- avg estimated tokens

After Phase 1:
- avg chars
- avg estimated tokens

Reduction:
- chars
- %
- tokens
- %

P50 / Min / Max
```

并说明数据是：

```text
MEASURED
```

还是：

```text
RECONSTRUCTED
```

---

## 7. Baseline Regression Tests

记录：

```text
bun test
```

以及重点测试结果。

---

## 8. Typecheck

记录：

```text
protocol
engine
server
```

重点回答：

```text
是否产生新的 error？
```

---

## 9. Failures / Limitations

每个问题必须分类：

```text
PHASE_1_REGRESSION
BASELINE_EXISTING_ISSUE
EXPECTED_BASELINE_LIMITATION
TEST_ENVIRONMENT_LIMITATION
```

---

## 10. Git Diff Review

本 Task 原则上不应产生业务代码修改。

如果产生：

必须逐文件说明原因。

---

## 11. Final Acceptance

最终只能输出：

```text
PASS
```

或：

```text
FAIL
```

或：

```text
NEEDS_REVIEW
```

### PASS

意味着：

```text
Phase 1 已完成
可以进入 Phase 2 / Task 2.1
```

### FAIL

意味着：

```text
存在明确 Phase 1 Regression
不得进入 Phase 2
```

### NEEDS_REVIEW

只用于：

```text
测试环境不足以确认关键行为
```

不要因为普通 baseline 限制使用 NEEDS_REVIEW。

---

# 十八、最终输出格式

完成后在报告最后明确写：

```text
Phase 1 Acceptance: PASS | FAIL | NEEDS_REVIEW

Can Enter Phase 2: YES | NO

Blocking Issues:
- ...

Known Baseline Limitations:
- ...

Recommended Next Step:
- ...
```

如果：

```text
Phase 1 Acceptance = PASS
```

则：

```text
Recommended Next Step:
Task 2.1 — Define FeatureProposal Protocol
```

本 Task 只做 Phase 1 验收。

不要实施 Task 2.1。
