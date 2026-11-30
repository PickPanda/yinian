# YINIAN Feature 迭代与新建规范

## 背景

一念当前已经基本打通：

- `对话 -> Blueprint`
- `Blueprint -> Project`
- `Project -> Feature backlog`
- `Feature -> Instruction / Run`

接下来要打磨的，不再是“能不能生成 Feature”，而是两件事：

1. 每一个 Feature 应该按什么节奏迭代
2. 新的 Feature 应该在什么时机、以什么最小骨架进入系统

这份文档的目标，就是把这两个问题收成稳定规则。

## 一念里的 Feature 是什么

在一念里，Feature 不是“一个页面”“一个接口”或“一次随手修改”。

Feature 的正确定义是：

> 一个可独立推进、可独立验收、能明确表达用户价值或系统价值的最小交付单元。

它应该满足四个条件：

- 有单一目标，而不是多个目标拼盘
- 有明确边界，能说清“做什么 / 不做什么”
- 有验收标准，而不是只描述实现动作
- 能落到真实项目目录与真实改动上

如果一个事项不满足这四条，就不该直接建成 Feature。

## 什么时候应该新建 Feature

满足以下条件时，应该新建 Feature：

- 出现了新的独立用户价值
- 需要独立排期、独立追踪进度
- 改动范围已经超出当前 Feature 的目标边界
- 需要单独验收，而不是作为当前 Feature 的顺手补丁

更具体地说：

### 应该新建

- “增加工作区默认目录设置能力”
- “让 Chat 输出可以一键提交 Feature backlog”
- “补一个 Feature 手动创建入口”

这些事项都有独立目标，也都可以单独验收。

### 不应该新建

- 修复当前 Feature build 后出现的小 bug
- 为了通过测试补一处同主题的边界处理
- 跟随当前 Feature 一起产生的小型样式调整

这些更适合继续挂在当前 Feature 的 `build / review / tester / debug` 闭环里，而不是再拆一个新 Feature。

## 什么时候应该拆分 Feature

如果出现下面任一情况，就说明 Feature 太大了，应该拆：

- 一个 Feature 内同时包含多个主目标
- 需要跨多个页面、多个模块、多个链路一起重做
- spec 里出现大量“并且 / 同时 / 另外还要”
- 难以写出清晰验收标准
- 改动已经明显跨越协议、服务、前端、运行时多个大块，且这些变化并不围绕同一个用户结果

拆分原则：

- 先按用户结果拆
- 再按依赖顺序拆
- 最后才按技术层拆

不要按“前端一个 Feature、后端一个 Feature”来拆。那会破坏真实业务边界。

## 新建 Feature 的最小骨架

当前协议已经给出 Feature 的核心结构，真正需要稳定下来的最小信息是：

- `id`：稳定标识，建议由标题 slug 化生成
- `name`：Feature 名称，直接表达目标
- `flow_id`：默认 `development`
- `priority`：`P0 / P1 / P2 / P3`
- `repo.root`：真实项目根目录
- `brief.goal`：一句话目标
- `brief.scope`：本次范围
- `brief.out_of_scope`：明确不做什么
- `brief.acceptance_criteria`：验收标准
- `current_stage`：默认从 `intake` 或已知阶段开始

最小示例：

```yaml
id: workspace-feature-create
name: Feature 手动创建入口
flow_id: development
flow_mode: lite
status: draft
current_stage_id: intake
current_stage: intake
priority: P1
change_policy: changelog_first
debug_policy: on_test_failure_only
repo:
  root: /absolute/project/root
stages: {}
brief:
  goal: 让用户不依赖对话，也能在项目内手动创建新的 Feature。
  scope:
    - 提供手动创建入口
    - 写入 feature.yaml
    - 创建后可在 Features 页面看到
  out_of_scope:
    - 不在本轮实现复杂模板系统
    - 不在本轮引入批量创建
  acceptance_criteria:
    - 用户可输入名称与目标创建 Feature
    - 创建后 Feature 出现在列表中
    - Feature 默认进入 intake 阶段
    - 重复 id 或非法输入会明确报错
source:
  kind: yinian
  created_by: yinian
  last_updated_by: yinian
```

## 推荐的新建入口

### 入口一：Blueprint bootstrap

适用于：

- 项目刚创建完成
- 已经有一组明确的 backlog
- 需要批量初始化 Feature

这条链路已经是当前系统的默认入口之一，适合“从产品蓝图落地初始 backlog”。

### 入口二：Chat -> `create_feature`

适用于：

- 对话中已经把某个功能说清楚
- 已经形成 `feature_candidates`
- 想直接把候选同步到真实项目

这条链路已经存在，适合“从讨论直接沉淀执行项”。

### 入口三：项目内手动创建

适用于：

- 用户已经明确知道要做什么
- 不希望先走一轮对话
- 需要快速补充 backlog

这会是下一阶段最值得补的能力。它应该只是一个薄入口，底层仍然复用统一的 Feature 创建逻辑，而不是重新发明一套写文件流程。

## Feature 的标准迭代节奏

当前 `development` flow 已经定义了标准阶段：

`intake -> spec -> plan -> strategy -> build -> review -> tester -> debug`

后续每个 Feature 默认都按这条线推进，但允许按规模做压缩，不允许跳过关键思考。

### 1. intake

目标：确认这个 Feature 值不值得建、边界是不是清楚。

至少回答四件事：

- 为什么做
- 为谁做
- 本轮做什么
- 本轮不做什么

退出条件：

- `goal` 清楚
- `scope / out_of_scope` 初步清楚
- 知道它挂在哪个真实项目里

### 2. spec

目标：把“想法”收成可验收的功能规格。

至少产出：

- 目标用户或使用场景
- 关键交互或行为
- 输入输出边界
- 验收标准

退出条件：

- 能明确判断“做完了没有”
- 验收标准不是技术动作，而是结果

### 3. plan

目标：拆分执行步骤与依赖顺序。

至少产出：

- 分步骤任务
- 哪些能复用
- 哪些依赖前置
- 哪些点有风险

退出条件：

- 能按顺序执行
- 不需要边做边重新发明主路径

### 4. strategy

目标：明确改哪里、为什么这么改、边界是否稳定。

至少产出：

- 影响哪些层
- 新能力放在哪一层
- 复用已有什么
- 哪些地方不能混职责

退出条件：

- 文件落点与依赖方向已经清楚
- 不会在 build 阶段边写边找家

### 5. build

目标：真实实现。

要求：

- 改动围绕单一目标展开
- 优先复用已有稳定能力
- 文件过大或职责混杂时及时拆分
- 变更要能被 change-report 描述清楚

退出条件：

- 功能完成
- 关键路径可运行
- 主要改动可说明

### 6. review

目标：先找问题，再确认质量。

重点不是“总结干了什么”，而是检查：

- 行为是否回归
- 契约是否被破坏
- 依赖方向是否被打穿
- 有没有漏测或隐式兜底

退出条件：

- 已知风险被识别
- 需要修的点被修完或显式记录

### 7. tester

目标：做高价值验证。

重点验证：

- 主链路
- 边界条件
- 真实回归点

退出条件：

- 主路径通过
- 关键边界没有明显回归

### 8. debug

目标：只有在测试失败或运行异常时介入。

规则：

- debug 不是常驻阶段
- 没有证据不要先开 debug
- 修复后应回到 `build -> review -> tester`

## 小 Feature 的压缩规则

不是每个 Feature 都要写很重的文档，但不是可以直接跳过思考。

建议规则：

- 超小改动：`intake + spec + plan` 可以合并表达
- 普通改动：完整走 `intake -> spec -> plan -> strategy -> build`
- 高风险改动：必须显式经过 `review / tester`

压缩的是载体，不是边界、范围和验收标准。

## Feature 命名规则

Feature 名称必须表达结果，不要表达手段。

推荐：

- `工作区默认目录持久化`
- `Feature 手动创建入口`
- `Blueprint 初始化 Feature backlog`

不推荐：

- `改一下 workspace`
- `做个弹窗`
- `补 feature 接口`
- `handleFeatureStuff`

## 一念里 Feature 的硬约束

### 1. 一个 Feature 只承载一个主目标

不要把“设置同步 + Blueprint 重构 + 页面改版”混成一个 Feature。

### 2. 不允许用自然语言文案当逻辑 key

Feature 的状态、阶段、动作都必须用稳定 id 或枚举。

### 3. 不允许系统级静默兜底伪造 Feature 信息

如果模型没有给出足够信息，就停在 `intake / spec`，而不是偷偷补全成一个看起来完整的 Feature。

### 4. Feature 的创建入口可以多，但创建逻辑必须统一

无论来自 Blueprint、Chat 还是未来的手动表单，最终都应该走同一套 Feature 组装与校验逻辑。

## 后续建议的系统打磨顺序

如果接下来开始真正打磨 Feature 体系，建议先补上层全局视角，再继续深入局部 Feature 能力。

### 第一优先级

- 先建立 `Workspace` 全局工作台
- 让用户先看到“当前有哪些项目、各自推进到哪、哪里阻塞、今天先看什么”
- 把系统入口从“先进入某个项目”调整为“先看全局，再决定进入哪个项目”

### 第二优先级

- 增加“手动创建 Feature”能力
- 把新建 Feature 的最小字段校验收口成统一服务
- 创建后立即生成标准 `feature.yaml`

### 第三优先级

- 为 `intake / spec / plan / strategy` 提供标准 artifact 模板
- 把 stage 的进入条件和退出条件变成显式规则
- 明确 Feature 状态流转，而不只是写 run 记录

### 第四优先级

- 支持 Feature 拆分 / 合并 / 归档
- 支持 backlog 排序和优先级调整
- 支持“当前 Feature 为什么卡住”的显式阻塞原因

## 一句话原则

一念后续做 Feature，不是“先建卡片再慢慢想”，而是：

> 先把目标、边界、验收收清楚，再把它作为一个真实可执行单元放进系统里。

只有这样，Feature 才不会沦为新的待办列表，而会成为真正可推进、可验证、可演进的工作单元。
