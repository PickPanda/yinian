# Single Conversation Stage-Driven Task List

## 说明

本清单是 [single-conversation-stage-driven-bootstrap-plan.md](file:///Users/panda/Documents/Yinian/plan/v2/single-conversation-stage-driven-bootstrap-plan.md) 的开发拆解版。

目标不是重复方案，而是把 `v2` 拆成可执行任务，方便直接排期、分批实现和验收。

## 开发总原则

- 先建立稳定阶段模型，再调整 UI 和 Agent 行为
- 先让系统“知道自己在哪个阶段”，再让用户“看见阶段”
- 先把技术选型收口到单对话阶段，再做 `Project Ready`
- `Materialize Project` 放到阶段系统稳定之后

## 当前优先级

### P0：当前阶段必须先做

这一批是 `v2` 的主干，没有这些，后面的 `Project Ready` 和项目生成都不稳定。

- `Epic 1`：阶段模型入库
- `Epic 2`：阶段 UI 落地
- `Epic 3`：Agent 按阶段切策略
- `Epic 4`：Tech Alignment 收口到单对话

### P1：下一步再做

- `Epic 5`：Ready 条件与可创建判断
- `Epic 6`：Confirm + Materialize Project

## Epic 1：阶段模型入库

### Epic 2 目标

让阶段成为系统正式状态，而不是零散字符串或 UI 临时文案。

### Task 1.1：定义正式阶段枚举

内容：

- 在协议层定义正式 stage enum：
  - `explore`
  - `blueprint`
  - `tech_alignment`
  - `project_ready`

建议涉及模块：

- `packages/protocol/src/chat/*`
- 如需要，新增独立 stage 协议文件

产出：

- 可复用的 `ChatStage` 或等效 stage schema

完成标准：

- 前后端都从同一处消费阶段定义

### Task 1.2：整理 chat session / result 的阶段边界

内容：

- 明确哪些地方存“当前阶段”
- 明确哪些地方存“阶段切换建议”
- 明确是否需要把 `current_stage` 与 `next_action` 分开

建议涉及模块：

- `packages/protocol/src/chat/*`
- `packages/workspace/src/resources/chat/*`
- `apps/server/src/routes/chat.ts`

产出：

- 稳定的阶段字段边界
- 阶段状态持久化约定

完成标准：

- 恢复历史 chat 时能得到稳定阶段值

### Task 1.3：实现阶段切换规则入口

内容：

- 增加统一的阶段判断入口，而不是在多个页面或多个 agent 里散落判断
- 支持两种切换来源：
  - 系统自动判断
  - 用户显式触发

建议涉及模块：

- `packages/engine/src/chat/*`
- 如需要，新增 `packages/engine/src/stage/*`

产出：

- `resolveConversationStage()` 或等效能力

完成标准：

- 每轮对话后，系统都能得出当前阶段

### Task 1.4：补阶段上下文摘要

内容：

- 为每个阶段整理：
  - 当前目标
  - 还缺什么
  - 下一步建议

建议涉及模块：

- `packages/engine/src/chat/*`
- `apps/server/src/routes/chat.ts`

产出：

- `stage_meta` 或等效返回结构

完成标准：

- UI 不需要自己拼阶段说明

## Epic 2：阶段 UI 落地

### Epic 3 目标

让用户明确看到当前阶段、阶段目标、下一步动作。

### Task 2.1：重构顶部信息区

内容：

- 把当前 `Idea Canvas` 顶部从“只显示 Maturity / Clarity”升级为：
  - 当前阶段
  - 阶段目标
  - 下一步
  - Maturity
  - Clarity

建议涉及模块：

- `apps/studio/src/pages/start/index.tsx`
- 如需要，新增 `StageHeader` 组件

产出：

- 独立的阶段展示区

完成标准：

- 用户一眼知道当前在：
  - 探索
  - 蓝图收敛
  - 技术选型确认
  - 可生成项目

### Task 2.2：建立阶段映射文案

内容：

- 为每个阶段提供稳定 UI 文案：
  - 标题
  - 目标说明
  - 下一步提示

建议涉及模块：

- `apps/studio/src/pages/start/*`
- 如需要，新增 `stage-presentation.ts`

产出：

- UI 阶段展示映射表

完成标准：

- 页面不再散落硬编码阶段文案

### Task 2.3：明确右侧主草稿卡片

内容：

- 根据当前阶段切换主草稿：
  - `blueprint` -> `Blueprint Review`
  - `tech_alignment` -> `Project Recipe Draft`
  - `project_ready` -> “已满足创建条件”

建议涉及模块：

- `apps/studio/src/pages/start/index.tsx`
- `BlueprintReviewCard.tsx`
- `ProjectRecipeReviewCard.tsx`

产出：

- 阶段驱动的右侧主卡片逻辑

完成标准：

- 用户能明确知道“当前最重要的审阅对象是什么”

### Task 2.4：弱化旧的按钮式推进表达

内容：

- 保留按钮，但降级成二级动作
- 避免按钮成为主流程导航

建议涉及模块：

- `apps/studio/src/pages/start/index.tsx`
- 相关 review card 组件

产出：

- 更自然的“对话主导、按钮兜底”交互

完成标准：

- 用户不需要依赖按钮来理解当前流程

## Epic 3：Agent 按阶段切策略

### Epic 4 目标

同样一句输入，在不同阶段有不同解释、追问和总结方式。

### Task 3.1：为 chat agent 注入阶段输入

内容：

- 让 `runChatTurn()` 接收阶段上下文
- 阶段成为 prompt 构建输入的一部分

建议涉及模块：

- `packages/engine/src/chat/agent.ts`
- `packages/engine/src/chat/prompt.ts`

产出：

- `stage-aware` chat turn

完成标准：

- Agent 不再只靠“当前 state”推断阶段

### Task 3.2：拆分阶段 prompt 策略

内容：

- `explore`：偏产品理解
- `blueprint`：偏蓝图收敛
- `tech_alignment`：偏技术选型确认
- `project_ready`：偏最后确认

建议涉及模块：

- `packages/engine/src/chat/prompt.ts`
- 如需要，拆成多段 prompt builder

产出：

- 分阶段 prompt 结构

完成标准：

- 不同阶段的回复重点明显不同

### Task 3.3：按阶段控制追问重点

内容：

- `explore` 少谈技术
- `blueprint` 少谈目录结构
- `tech_alignment` 主动追问前端/数据库/部署/目录结构
- `project_ready` 只补缺失项，不再发散

建议涉及模块：

- `packages/engine/src/chat/*`

产出：

- 阶段化追问规则

完成标准：

- 用户感受到系统“现在知道自己在问什么”

### Task 3.4：阶段切换时生成显式过渡回复

内容：

- 当阶段变化时，assistant 主动说出：
  - `我开始收敛蓝图`
  - `我开始确认技术选型`
  - `当前已满足创建项目条件`

建议涉及模块：

- `packages/engine/src/chat/*`
- `apps/server/src/routes/chat.ts`

产出：

- 阶段切换提示机制

完成标准：

- 用户能感知系统阶段变化，而不是只看 UI 猜

## Epic 4：Tech Alignment 收口到单对话

### Epic 5 目标

让技术选型确认继续在主对话里推进，右侧 recipe 只作为结构化草稿。

### Task 4.1：重新定义 recipe 更新触发方式

内容：

- 减少“必须显式进入 recipe chat”的感觉
- 在 `tech_alignment` 阶段下，普通对话输入即可驱动 recipe 更新

建议涉及模块：

- `packages/engine/src/project-recipe/*`
- `apps/server/src/routes/chat.ts`
- `apps/server/src/routes/blueprint.ts`

产出：

- 单对话驱动 recipe 更新的调用链

完成标准：

- 用户不需要理解“我现在是在 recipe 对话”

### Task 4.2：把 Recipe Confirmation 输入区降级为辅助区

内容：

- 保留当前输入区作为辅助修正入口
- 但不再让它像“另一个主对话框”

建议涉及模块：

- `ProjectRecipeReviewCard.tsx`
- `index.tsx`

产出：

- 更像“草稿编辑补充区”的 recipe 区

完成标准：

- 主对话与右侧草稿之间关系更清楚

### Task 4.3：在 tech_alignment 阶段自动维护 recipe 草稿

内容：

- 每轮对话后判断是否需要同步更新 recipe
- 避免只有手动按钮才生成或更新 recipe

建议涉及模块：

- `packages/engine/src/project-recipe/*`
- `apps/server/src/routes/chat.ts`

产出：

- 自动或半自动 recipe draft 同步机制

完成标准：

- 用户在技术选型阶段的讨论能实时反映到右侧草稿

### Task 4.4：明确阶段内的已确认项 / 待确认项

内容：

- 在 `tech_alignment` 阶段明确展示：
  - 已确认项
  - 待确认项
  - 推荐默认项

建议涉及模块：

- `ProjectRecipeReviewCard.tsx`
- `index.tsx`

产出：

- 更适合技术选型阶段的 recipe 视图

完成标准：

- 用户知道还差哪些关键决策

## Epic 5：Ready 条件与可创建判断

### Epic 6 目标

让系统稳定判断“现在是否已满足创建项目条件”。

### Task 5.1：定义 Blueprint Ready 条件

内容：

- 最小字段完整度定义
- 如：
  - 项目名
  - 目标用户
  - 核心问题
  - MVP
  - feature 初稿

产出：

- `isBlueprintReady()` 规则

### Task 5.2：定义 Recipe Ready 条件

内容：

- 最小工程决策完整度定义
- 如：
  - frontend
  - backend
  - database
  - auth
  - deployment
  - repo layout

产出：

- `isRecipeReady()` 规则

### Task 5.3：定义 Project Ready 条件

内容：

- `Blueprint Ready && Recipe Ready`
- 如有必要，再加用户推进意图

产出：

- `isProjectReady()` 规则

### Task 5.4：在 UI 上明确显示可创建态

内容：

- 一旦达到条件，顶部和右侧都明确显示：
  - `当前阶段：可生成项目`
  - `开始创建项目`

产出：

- `Project Ready CTA`

完成标准：

- 用户清楚知道什么时候从讨论态进入执行态

## Epic 6：Confirm + Materialize Project

### 目标

在阶段系统稳定后，才进入真正建项目。

### Task 6.1：显式确认创建项目

内容：

- 在 `project_ready` 阶段提供最终确认

建议涉及模块：

- `apps/server/src/routes/projects.ts`
- `apps/studio/src/pages/start/*`

产出：

- `开始创建项目`
- 最终确认交互

### Task 6.2：根据 confirmed recipe 创建 project

内容：

- 写入项目元信息
- 初始化目录结构
- 初始化规范文档

建议涉及模块：

- `apps/server/src/routes/projects.ts`
- `packages/workspace/src/*`

产出：

- `project.json`
- `.workflow` 初始元数据

### Task 6.3：初始化 feature bootstrap

内容：

- 根据 blueprint/features 初始化 feature 骨架

建议涉及模块：

- `packages/workspace/src/*`
- `apps/server/src/routes/projects.ts`

产出：

- feature 初始骨架

## 推荐实施顺序

### Sprint 1

- `Epic 1`：阶段模型入库
- `Epic 2`：阶段 UI 落地

目标：

- 系统知道阶段
- 用户也能看见阶段

### Sprint 2

- `Epic 3`：Agent 按阶段切策略
- `Epic 4`：Tech Alignment 收口到单对话

目标：

- 系统按阶段真正改变对话方式
- 技术选型正式回到单对话主链

### Sprint 3

- `Epic 5`：Ready 条件与可创建判断

目标：

- 建立“可生成项目”的稳定门槛

### Sprint 4

- `Epic 6`：Confirm + Materialize Project

目标：

- 在前面阶段体系稳定后，再安全进入项目生成

## 当前立刻可开工的任务

如果现在马上开始做，建议按下面顺序开工：

1. 定义正式 stage enum 与协议边界
2. 在 chat/session/result 中接入阶段字段
3. 在 start 页顶部加入阶段区
4. 把阶段目标 / 下一步 / Maturity / Clarity 统一到一个组件
5. 给 chat agent 注入阶段输入
6. 拆出分阶段 prompt 策略
7. 把 `tech_alignment` 阶段的 recipe 更新收口回主对话

## 当前不建议立刻做的任务

这批应该等阶段系统站稳再做：

- `Confirm Recipe`
- `开始创建项目`
- `Materialize Project`
- `Bootstrap Features`

否则会在阶段体系还没稳定时，把执行链路继续做复杂。
