# Single Conversation Stage-Driven Bootstrap Plan

## 背景

当前实现已经具备这些能力：

- `Chat -> Blueprint Review`
- `Blueprint -> Project Recipe Draft`
- `Project Recipe Draft -> 自然语言更新`

但当前链路仍然偏“按钮驱动”：

- 生成 Blueprint 依赖显式按钮
- 进入技术选型确认依赖显式按钮
- `Recipe Confirmation` 仍然像一个独立的小交互块

这会让用户感受到：

- 需要不断切换“现在是在聊天”还是“现在是在点流程按钮”
- Blueprint、技术选型、项目生成之间的边界不清晰
- 系统虽然已经有阶段感，但没有把阶段作为第一等状态明确表达出来

因此，`v2` 的重点不再是继续堆新的按钮或独立入口，而是把链路重构成：

`单对话 + 阶段驱动 + 草稿实时同步 + 最终显式创建项目`

## v2 目标

让用户始终在**同一个连续对话**里推进项目，从产品讨论自然过渡到蓝图收敛、技术选型确认，再到项目创建准备。

系统需要同时做到：

- 明确知道当前处于哪个阶段
- 在 UI 上明确展示当前阶段
- 根据阶段切换 Agent 的对话策略
- 在右侧持续维护结构化草稿，而不是要求用户频繁点按钮
- 只在真正有副作用的动作发生前要求用户显式确认

## 核心结论

### 1. 技术选型不是新对话框

技术选型确认必须继续发生在当前主对话里，而不是开启一个新的 chat box。

用户的心智应该是：

- 我一直在和同一个系统讨论同一个项目
- 只是当前讨论重点已经进入“技术选型阶段”

### 2. 阶段必须成为系统一等状态

阶段不能只是 UI 文案，也不能只是一个“看起来像阶段”的 badge。

它必须同时服务于：

- Agent 策略选择
- UI 展示
- 草稿更新逻辑
- 下一步动作判断

### 3. 草稿可以自动推进，项目创建不能自动推进

系统可以在对话过程中自动或半自动维护：

- `Blueprint Draft`
- `Project Recipe Draft`

但 `Project Materialization` 仍然必须是显式确认动作。

### 4. 按钮退居二线

按钮不是主流程入口，而是：

- 手动刷新
- 兜底触发
- 最终确认执行

主流程应由对话和阶段推进来驱动。

## v2 的目标链路

目标链路调整为：

`Single Chat -> Blueprint Draft -> Tech Alignment -> Project Recipe Draft -> Project Ready -> Confirm Materialize -> Project`

对应的用户感知应当是：

1. 一直在同一个对话中交流
2. 页面上明确显示当前阶段
3. 右侧草稿随着阶段自动收敛
4. 当条件满足时，系统主动提示“已可创建项目”
5. 用户确认后才真正创建项目

## 阶段模型

### Stage 1：Explore

目标：

- 理解用户想做什么
- 明确目标用户、核心问题、产品方向

系统重点：

- 多提产品问题
- 少做技术选型追问
- 优先沉淀 `chat state`

UI 主呈现：

- `Idea Canvas`
- 当前理解
- 待确认问题

进入条件：

- 新会话默认进入

退出条件：

- 用户目标、问题、产品方向基本明确

### Stage 2：Blueprint

目标：

- 收敛 `Blueprint Draft`
- 明确项目名、定位、MVP、feature、风险

系统重点：

- 按 Blueprint 维度追问和总结
- 实时更新 `Blueprint Draft`
- 明确标记 Blueprint 是否达到“可审阅状态”

UI 主呈现：

- `当前阶段：Blueprint`
- `Blueprint Review`

进入条件：

- `Explore` 阶段下，产品理解达到基础完整度
- 或用户主动要求“开始收敛蓝图”

退出条件：

- Blueprint 达到最小可审阅条件

### Stage 3：Tech Alignment

目标：

- 在同一个对话里确认整体技术选型
- 明确前端、后端、数据库、部署、目录结构、UI 范式

系统重点：

- Agent 进入“技术选型确认策略”
- 对用户输入做工程决策层解读
- 实时更新 `Project Recipe Draft`
- 持续减少 `open_decisions`

UI 主呈现：

- `当前阶段：技术选型确认`
- `Project Recipe Draft`
- `待确认项`
- `已确认项`

进入条件：

- Blueprint 已达到可审阅条件
- 且系统判断开始转向“怎么搭”
- 或用户显式要求“开始确认技术选型”

退出条件：

- 关键工程决策已足够稳定

### Stage 4：Project Ready

目标：

- 判断当前是否已满足建项目条件
- 提示用户可以开始生成项目

系统重点：

- 不再继续发散
- 只做缺失项补齐与最终确认

UI 主呈现：

- `当前阶段：可生成项目`
- 明确 CTA：`开始创建项目`

进入条件：

- `Blueprint Ready = true`
- `Recipe Ready = true`

退出条件：

- 用户显式确认创建项目

## 阶段如何驱动 Agent 策略

### Explore 策略

Agent 应优先：

- 提炼问题
- 识别目标用户
- 收敛产品目标

Agent 不应过早：

- 深入技术栈
- 讨论目录结构
- 锁定工程实现方式

### Blueprint 策略

Agent 应优先：

- 收敛项目名
- 明确定位与价值主张
- 明确 MVP 范围
- 收敛 feature backlog
- 补风险和 immediate next steps

Agent 输出应更偏向：

- Blueprint 结构化草稿

### Tech Alignment 策略

Agent 应优先：

- 确认前端方案
- 确认服务端方案
- 确认数据库与鉴权
- 确认部署策略
- 确认 repo layout
- 确认 UI 范式

Agent 输出应更偏向：

- `Project Recipe Draft`
- `open_decisions`
- `decision_log`

### Project Ready 策略

Agent 应优先：

- 识别是否还缺关键确认项
- 如果已达标，明确告诉用户“可以创建项目了”
- 避免继续把对话拉回发散探索

## 阶段如何映射到 UI

## 顶部阶段区

当前 `Idea Canvas` 区域不能只显示 `Maturity / Clarity`。

需要升级为：

- 当前阶段
- 阶段目标
- 下一步动作
- Maturity
- Clarity

推荐展示结构：

- `当前阶段：Blueprint / 技术选型确认 / 可生成项目`
- `阶段目标：当前系统正在帮你完成什么`
- `下一步：还差什么`
- `Maturity`
- `Clarity`

## 右侧主草稿区

右侧不是单纯堆卡片，而要体现“当前阶段谁是主草稿”：

- `Blueprint` 阶段：`Blueprint Review` 是主草稿
- `Tech Alignment` 阶段：`Project Recipe Draft` 是主草稿
- `Project Ready` 阶段：显示“已满足创建条件”

## 对话区

仍然保持单一主对话，不新开对话框。

但 Agent 应在阶段变化时明确说出：

- `我现在开始收敛蓝图`
- `我现在开始确认技术选型`
- `当前已满足创建项目条件`

## 当前阶段该做什么

当前最应该做的，不是继续新增 Step 4/5 的按钮式流程，而是先把“阶段”正式落到系统里。

### 当前阶段的主任务

#### Task 1：正式引入阶段模型

目标：

- 让系统内部能明确区分：
  - `explore`
  - `blueprint`
  - `tech_alignment`
  - `project_ready`

需要做：

- 在 chat/result/state 中增加正式阶段字段
- 让当前阶段不再只是临时字符串，而是稳定枚举
- 明确阶段切换来源：
  - 自动判断
  - 用户显式触发

完成标准：

- 任意时刻系统都知道当前阶段
- 前后端都能消费同一份阶段状态

#### Task 2：让阶段进入 UI 主信息区

目标：

- 用户一眼知道当前在哪个阶段
- 用户一眼知道系统当前在帮他做什么

需要做：

- 升级 `Idea Canvas` 顶部区域
- 增加：
  - 当前阶段
  - 阶段目标
  - 下一步
- 保留 `Maturity / Clarity` 作为辅助信息

完成标准：

- 用户不再需要猜“现在是在聊什么阶段”

#### Task 3：按阶段切换 Agent 对话策略

目标：

- 同样一句用户输入，在不同阶段有不同解释和回复重点

需要做：

- 为 chat agent 增加阶段感知输入
- 调整 prompt：
  - `explore` 偏产品理解
  - `blueprint` 偏蓝图收敛
  - `tech_alignment` 偏技术选型确认
  - `project_ready` 偏最后确认

完成标准：

- Agent 在不同阶段的追问和总结明显不同

#### Task 4：把 Recipe 确认从“独立小块”收敛为“同一对话阶段”

目标：

- 技术选型仍然继续在同一个对话里推进
- `Project Recipe Draft` 只是右侧结构化结果，不是新的主入口

需要做：

- 弱化“像单独对话框”的表达
- 强化“当前阶段：技术选型确认”
- 让右侧 recipe 只作为当前阶段草稿

完成标准：

- 用户感受到自己仍在同一个连续对话中

## 下一步该做什么

在当前阶段完成后，下一步再进入真正的“项目就绪判断”。

### 下一阶段的主任务

#### Next 1：定义 Ready 条件

需要明确：

- `Blueprint Ready` 的最小条件
- `Recipe Ready` 的最小条件
- `Project Ready` 的最小条件

完成标准：

- 系统能稳定判断什么时候该提示“可以创建项目了”

#### Next 2：引入 Project Ready CTA

目标：

- 当系统判断已满足条件时，不再继续模糊讨论
- 明确出现 `开始创建项目`

完成标准：

- 从讨论态进入执行态有清晰边界

#### Next 3：再做 Materialize Project

只有在前面的阶段系统完成后，再实现：

- `Confirm Recipe`
- `Materialize Project`
- `Bootstrap Features`

避免现在过早推进到项目生成，导致前面的阶段模型还没站稳。

## v2 实施顺序

### Step A：阶段模型入库

先做：

- 定义正式 `stage enum`
- chat state / result / UI 同步使用

这是当前最优先事项。

### Step B：阶段 UI

再做：

- 顶部阶段条
- 当前目标
- 下一步提示

### Step C：Agent 阶段策略

再做：

- Prompt 分阶段
- 回复风格分阶段
- 状态更新分阶段

### Step D：Tech Alignment 收口

再做：

- 把 recipe confirmation 彻底收口到主对话阶段里
- 让右侧 recipe 只作为草稿视图

### Step E：Project Ready 判定

最后再做：

- readiness rules
- `开始创建项目`
- materialize project

## v2 完成标准

当以下条件成立时，可认为 `v2` 方向成立：

- 用户始终在单一对话中推进项目
- UI 明确显示当前阶段
- Agent 知道当前阶段并切换策略
- Blueprint 和 Recipe 作为实时草稿持续更新
- 用户无需频繁点按钮才能推进主流程
- 只有创建项目这种真实副作用动作才需要显式确认
