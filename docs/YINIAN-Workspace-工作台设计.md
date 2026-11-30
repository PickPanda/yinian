# YINIAN Workspace 工作台设计

## 为什么第一步应该先做工作台

当前一念已经有：

- 念起对话
- Blueprint / Project / Feature 产物链路
- 单项目的 `dashboard / features / runs`

但还缺一个真正的系统入口：

> 我现在一共有几个项目？各自推进到哪了？今天最该看哪个？哪里堵住了？

如果没有这层全局视角，后面继续做 Feature 体系会出现三个问题：

- 项目越来越多后，入口分散，缺少总览
- Feature 越来越多后，只能在局部页面里看，无法统一排序
- 用户每天打开系统时，不知道“下一步该进哪个项目、看哪个 Feature”

所以现阶段更合理的顺序是：

1. 先建立 Workspace 工作台
2. 再细化项目内 Feature 新建与迭代
3. 最后再做更深的 backlog / 调度 / 自动推进

## 工作台不是项目页的放大版

工作台的职责，不是替代 `Projects`、`Features`、`Project Detail`。

它的职责只有一个：

> 站在整个工作空间层，给出当前系统的全局状态和建议入口。

所以边界应该是：

### Workspace 工作台负责

- 看全局项目分布
- 看全局风险与阻塞
- 看每个项目的大致推进阶段
- 看近期活跃变化
- 给出“建议优先处理项”

### Project 页负责

- 看某一个项目的完整信息
- 看该项目的 Feature backlog
- 看项目 bootstrap 与 blueprint 来源

### Features 页负责

- 在某个项目内查看和操作 Feature
- 推进 stage
- 查看 Feature 详情

工作台不能变成一个“什么都想塞进去的大首页”。

## 工作台的核心问题

第一页不应该先问“展示哪些卡片”，而应该先问：

### 1. 系统现在整体健康吗

用户需要快速知道：

- 当前有多少项目
- 有多少项目活跃
- 有多少项目阻塞
- 最近有没有新的运行结果或失败

### 2. 我今天最该看哪里

用户需要一个系统建议：

- 哪个项目最值得进入
- 哪个项目最近最活跃
- 哪个项目卡住最久
- 哪个项目的 Feature 最接近完成

### 3. 每个项目大概推进到哪了

不需要一上来展开全部 Feature 细节，而是先有项目级摘要：

- 当前阶段
- Feature 总量
- 正在进行中的 Feature 数
- 阻塞数
- 最近更新时间
- 下一步建议

## 工作台的最小信息结构

工作台第一版不要贪大，建议只聚合三类信息：

### 一、Workspace Summary

- 项目总数
- 活跃项目数
- 阻塞项目数
- 最近 24h 活跃项目数

这部分回答“整体是否在运转”。

### 二、Project Overview List

每个项目只展示最关键的摘要：

- `project.id`
- `project.name`
- `current_stage`
- `status`
- `feature_count.total`
- `feature_count.active`
- `feature_count.waiting`
- `feature_count.done`
- `next_move`
- `updated_at`

这部分回答“我应该进哪个项目”。

### 三、Global Focus Queue

这是工作台最重要的一块，不是简单列表，而是系统生成的“现在最值得处理的几项”：

- 阻塞最久的项目
- 最近有失败 run 的项目
- 最接近完成的项目
- 新创建但尚未进入执行的项目

这部分回答“我现在先干什么”。

## 第一版页面结构建议

工作台首页建议只保留四个区域：

### 1. 顶部总览

- Workspace 路径
- 项目总数
- 活跃 / 阻塞 / 最近更新

### 2. 今日焦点

只放 3 到 5 个推荐卡片：

- 建议优先进入的项目
- 原因
- 直接跳转按钮

### 3. 项目列表

每个项目一行或一张卡：

- 名称
- 当前阶段
- 进度摘要
- 阻塞标记
- 下一步

### 4. 最近活动

- 最近 run
- 最近新增项目
- 最近被更新的 Feature 所属项目

不要在第一版就塞入完整图表、复杂筛选和跨项目大表格。

## 数据边界设计

工作台是 `workspace` 级聚合，不应该直接复用单项目 `dashboard` 接口去前端拼装。

更合理的边界是：

- `routes/workspace.ts` 或等价入口：负责工作台 HTTP 接口
- `modules/workspace/*`：负责 workspace 级聚合逻辑
- `packages/workspace`：负责项目列表、基础资源读取
- `packages/feature`：继续负责单项目运行时的 feature / run 查询

也就是说：

> 工作台读取的是“多个项目的摘要”，不是“某一个项目的完整运行时细节”。

## 推荐接口草案

第一版一个接口就够：

`GET /workspace/overview`

返回结构建议：

```ts
type WorkspaceOverview = {
  summary: {
    total_projects: number;
    active_projects: number;
    blocked_projects: number;
    recently_updated_projects: number;
  };
  focus_queue: Array<{
    project_id: string;
    project_name: string;
    reason: string;
    priority: "high" | "medium" | "low";
  }>;
  projects: Array<{
    id: string;
    name: string;
    current_stage: string;
    status: string;
    total_features: number;
    active_features: number;
    blocked_features: number;
    done_features: number;
    next_move?: string;
    updated_at?: string;
  }>;
  recent_activity: Array<{
    type: "project_updated" | "run_failed" | "feature_created";
    project_id: string;
    label: string;
    at: string;
  }>;
};
```

## 与现有页面的关系

当前导航里已经有 `/workspace`，但页面几乎还是空的。

这很好，说明它正适合作为新的系统首页语义，而不是去改造已经偏“单项目”的 `/dashboard`。

建议后续关系是：

- `/workspace`：全局工作台
- `/projects`：项目清单与项目进入入口
- `/projects/:projectId`：项目详情
- `/features`：当前项目的 feature 工作区

也就是说，`workspace -> project -> feature` 是清晰的三层视角，不要混。

## 第一版工作台的完成标准

只要做到下面几点，就算第一版成立：

- 能列出当前工作区下的所有项目
- 每个项目都有最小进度摘要
- 能明确标出阻塞项目
- 能给出 3 到 5 条全局焦点建议
- 用户打开系统后，能立刻知道“先去哪一个项目”

## 第一版不做什么

为了保持最小可演进，第一版先不做：

- 跨项目拖拽排序
- 复杂图表分析
- 多维筛选器
- 自动调度 Feature
- 项目间依赖图

这些都是后续增强项，不该挡住当前最重要的“建立全局入口”。

## 结论

你这一步判断是对的。

当前一念最该补的，不是再新增一个局部 Feature 入口，而是先补一个：

> 能统筹整个工作空间、帮助用户判断“今天先推进什么”的全局工作台。

有了这个入口，后面的 Project 和 Feature 才会有统一的上层视角，而不是一堆孤立页面。
