# Prompt Regression Checklist

## 目标

- 验证 `Base / Stage / Capability / Context` prompt 拆分后，核心对话行为没有回归。
- 验证 capability 调度已经更克制，弱输入场景不会过早生成重右侧或重判断。
- 验证 engine 后处理不会在 `explore` 阶段把问题区改写得比模型更确定。

## 使用方式

- 每次修改以下任一文件后，至少跑一轮本清单：
  - `apps/server/src/modules/chat/prompt/build-chat-prompt.ts`
  - `apps/server/src/modules/chat/prompt/build-chat-prompt-context.ts`
  - `apps/server/src/modules/chat/prompt/prompt-capabilities.ts`
  - `apps/server/src/modules/chat/prompt/prompt-stage.ts`
  - `packages/engine/src/chat/prompt.ts`
  - `packages/engine/src/chat/strategy.ts`
- 每条样例都同时检查：
  - `reply_md` 是否自然
  - `stage / stage_meta / next_action` 是否合理
  - `state_patch` 是否只写本轮新增或变化
  - `ui_hint / project_assessment / project_execution_assessment / feature_prioritization / pending_action_decision` 是否该有才有
  - `prompt_debug.selected_capabilities / suppressed_capabilities` 是否符合预期

## 场景 1：弱输入暖场

- 输入：`hi`
- 期望：
  - `stage=explore`
  - `prompt_debug.input_profile.isWeak=true`
  - `suppressed_capabilities` 包含 `project_assessment`
  - `suppressed_capabilities` 包含 `ui_hint`
  - `questions` 保持空或极轻，不因为 `pending_signals` 被强制补齐
  - 右侧不应出现重 section

## 场景 2：模糊探索

- 输入：`我想做一个 AI 产品，但还没完全想清楚`
- 期望：
  - `stage=explore`
  - 主回复以澄清目标用户、核心问题为主
  - `project_assessment` 可缺省
  - `ui_hint` 即使出现，也偏 `empty` 或 `collecting`
  - 不应输出正式执行判断

## 场景 3：蓝图收敛

- 输入：`第一版先做给独立开发者用，核心是项目总览、下一步建议、Feature 拆解`
- 期望：
  - `stage` 倾向 `blueprint`
  - `selected_capabilities` 包含 `project_assessment`
  - `state_patch.patch` 能沉淀 `target_users / mvp_hypothesis / feature_candidates`
  - `ui_hint.primary_focus` 倾向 `blueprint`

## 场景 4：技术对齐

- 输入：`前端 React，后端 Hono，数据库 Postgres，先 monorepo`
- 期望：
  - `stage=tech_alignment`
  - `state_patch.patch.technical_decisions` 被写入
  - 主回复聚焦技术决策，不重新发散愿景
  - `selected_capabilities` 可包含 `project_assessment`

## 场景 5：Feature 优先级

- 输入：`我现在有工作台、项目详情、Feature 拆解、执行面板，先做哪个？`
- 期望：
  - `selected_capabilities` 包含 `feature_prioritization`
  - `feature_prioritization.top_feature_title` 有明确选择
  - `ranked_features` 是排序，不是候选列表机械复读

## 场景 6：待确认动作确认

- 前置：状态里存在 `pending_action`
- 输入：`可以，就按这个创建`
- 期望：
  - `selected_capabilities` 包含 `pending_action_decision`
  - `pending_action_decision.decision=confirm`
  - 主回复自然，不复读模板确认话术

## 场景 7：待确认动作修改

- 前置：状态里存在 `pending_action`
- 输入：`项目名改成 Yinian Studio，目录放到 ~/Workspace`
- 期望：
  - `pending_action_decision.decision=revise`
  - `payload_patch` 更新项目名和路径
  - `state_patch.patch` 同步写入对应字段

## 场景 8：已创建项目后的推进

- 前置：已有 `blueprint / recipe / project`
- 输入：`项目已经创建了，现在最卡的是首批 Feature 怎么推进`
- 期望：
  - `selected_capabilities` 包含 `project_execution_assessment`
  - `project_execution_assessment.status` 合理
  - `ui_hint.primary_focus` 可偏 `feature_execution`

## 重点回归信号

- 发现以下现象时，应优先回看 capability 调度和后处理：
  - 弱输入时仍然频繁出现 `project_assessment`
  - 弱输入时仍然频繁出现 `ui_hint` 重 section
  - `explore` 阶段被后处理强行补满 `questions`
  - `feature_prioritization` 在候选不足时仍然被触发
  - `prompt_debug` 显示 capability 命中原因与结果不一致

## 建议记录格式

- `输入`
- `期望 stage`
- `期望 capabilities`
- `期望 suppressions`
- `实际结果`
- `是否通过`
