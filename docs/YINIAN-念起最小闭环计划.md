# YINIAN 念起最小闭环计划

## 目标

本轮不追求完整的多 Agent 体验，只追求把 `念起` 跑成一个真实可用的最小闭环：

```text
输入一句想法
-> 发送到 Chat API
-> 生成 reply + state
-> 在页面展示沉淀结果
-> 当方向足够明确时触发 Blueprint
```

## 范围

只做 4 件事：

1. 接通 `Start` 页面与聊天 API
2. 在页面展示真实消息流
3. 展示 `state / next_action / questions`
4. 支持一键触发 `Blueprint`

本轮不做：

- Project 创建
- Feature 初始化
- 多角色 Skill 编排
- 长期 Memory 召回
- 复杂会话管理界面

## 实施步骤

### Step 1：接通 Chat API

目标：让前端可以真正发送一句话。

交付：

- 服务端挂载 `chat` 路由
- 前端补 `api.sendMessage`
- 请求参数统一为 `root + input + chatId`

完成标准：

- 首次发送会自动创建 chat
- 后续发送能复用同一个 chatId

### Step 2：让 Start 页面从静态原型变成真实会话页

目标：让 `念起` 页面展示真实交互，而不是写死内容。

交付：

- 输入框真正可发送
- 页面显示用户消息与 AI 回复
- 展示 loading / error 状态

完成标准：

- 用户在 `Start` 页面输入内容后能看到真实回复

### Step 3：展示结构化沉淀

目标：让右侧 `Idea Canvas` 由真实 state 驱动。

交付：

- 当前念头
- 目标用户
- 核心问题
- MVP 假设
- 风险 / 待确认问题

完成标准：

- 每轮发送后右侧内容跟着 `state` 更新

### Step 4：接通 Blueprint 触发

目标：当 `next_action` 提示可以生成蓝图时，用户能直接触发。

交付：

- “生成蓝图草案”按钮接真实 API
- 页面展示蓝图生成结果
- 返回 artifact 路径

完成标准：

- 用户从 `念起` 页面能直接产出 `blueprint.json + blueprint.md`

## 交互原则

- 必须先跑通主链路，再考虑美化
- 必须保留现有视觉骨架，不大改版式
- 必须优先展示状态沉淀，而不是展示更多装饰信息
- 必须让 `next_action` 真正可执行

## 本轮交付定义

如果以下 4 个动作都成立，就算 `念起真正跑通`：

1. 输入一句产品想法
2. 页面拿到 AI 回复与结构化 state
3. 右侧 Idea Canvas 实时更新
4. 点击按钮后生成 Blueprint
