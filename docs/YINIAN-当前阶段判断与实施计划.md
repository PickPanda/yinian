# YINIAN 当前阶段判断与实施计划

## 当前判断

基于 `docs` 与当前代码实现，YINIAN 现在不属于纯概念阶段，也还没有真正完成 `V0.3`。

更准确的判断是：

> 当前项目已经完成 `V0.2` 主体，并实现了部分接近 `V0.4` 的执行界面与运行时能力；但 `V0.3` 的关键闭环 `Chat -> Blueprint -> Project -> Feature` 还没有真正打通。

可以定义为：

> **当前处于 `V0.2 完成 + V0.3 未完成` 的过渡阶段。**

## 依据

### 已完成部分

以下能力已经存在，说明 `V0.2` 基础设施基本成立：

- `Chat Engine` 已实现，支持 `reply_md + structured state_patch`
- `Workspace Runtime` 已实现，支持 chat / memory / contexts / projects 目录
- `Feature Runtime` 已实现，支持 `.workflow` 初始化与加载
- `Feature / Run / Instruction / Timeline / Skill` 已有查询与部分动作接口
- `Studio` 已有 `projects / features / runs / skills / workspace` 页面骨架
- 服务端已提供 `project / dashboard / features / feature detail / runs / instructions` API

以下能力说明项目甚至已经提前做了一些 `V0.4` 风格的执行层准备：

- Feature 详情页支持 Stage 视图
- UI 支持发起 Instruction 与创建 Run
- Dashboard 能汇总 Feature 与 Run

### 未完成部分

以下缺口说明 `V0.3` 还没有完成：

- `Blueprint` 只有协议定义，没有 Engine 实现
- 没有 `Blueprint API`
- 没有从 `Chat State` 生成 `Blueprint` 的链路
- 没有 `Action Dispatcher`
- 没有真正的 `Project <- Blueprint` 转换过程
- 没有真正的 `Feature <- Blueprint backlog` 初始化过程
- `Memory` 目前是文件能力，不是可工作的总结 / recall 系统

## 阶段结论

Roadmap 里的阶段如果按“闭环完成度”判断，而不是“局部功能数量”判断：

- `V0.2`：基本完成
- `V0.3`：目标已定义，但主链路未完成
- `V0.4`：只有界面与运行时雏形，不算真正完成
- `V0.5+`：尚未开始

所以当前最正确的推进方向不是继续堆执行界面，而是先补齐 `V0.3` 主链路。

## 实施原则

- 必须优先补主闭环，不要继续扩散次要页面
- 必须先把 `Blueprint` 从协议变成真实能力
- 必须让 `Chat State` 成为后续 `Project / Feature` 的上游输入
- 必须用最小可行实现打通链路，不先追求完整产品体验
- 只有 `V0.3` 打通后，`V0.4` 的 Stage 执行才有稳定上游

## 当前实施计划

### Phase 1：Blueprint MVP

目标：补齐 `Chat -> Blueprint`。

交付：

- `Blueprint Engine`
- `Blueprint API`
- 从 `chat state` 生成 `blueprint.json`
- 输出一份可读的 `blueprint.md`
- 将 Blueprint 作为 Workspace Artifact 持久化

完成标准：

- 给定一段 chat state，可以稳定生成结构化 Blueprint
- 服务端可通过 API 返回 Blueprint 结果
- 本地磁盘可看到 Blueprint 产物

### Phase 2：Project Conversion MVP

目标：补齐 `Blueprint -> Project`。

交付：

- 从 Blueprint 生成或更新 Project 元信息
- 将 `source.blueprint_id` 写入 Project
- 创建 Project goals / summary / next_move

完成标准：

- Blueprint 生成后可一键转换为 Project
- Project 数据不再只是空壳初始化

### Phase 3：Feature Bootstrap MVP

目标：补齐 `Project -> Feature`。

交付：

- 从 Blueprint.features 初始化 Feature backlog
- 创建初始 Stage
- 建立 Feature 与 Project 的稳定关联

完成标准：

- Blueprint 里的 feature 列表可以真正落到 `.workflow/features`

### Phase 4：Action Dispatcher

目标：补齐系统动作层。

交付：

- 统一解析 chat 的 `next_action`
- 连接 `generate_blueprint / create_project / create_feature`
- 让 UI 按 action 触发真实操作，而不是只展示建议

完成标准：

- Chat 输出的 action 按钮可以调用后端真实执行

## 本轮实施内容

本轮优先实施 `Phase 1：Blueprint MVP`，因为它是当前项目进入 `V0.3` 的最短路径，也是后续 Project / Feature 初始化的上游。
