# React

这份文档定义 React 家族项目共享的组件和编码规则。

它不限定浏览器端、移动端或某个具体框架，只补充 React 共通约束。

## 组件规则

- React 组件名使用 PascalCase
- React 组件文件名使用 PascalCase
- 页面入口、容器组件和展示组件职责分离
- 组件应优先通过 props 明确输入输出，避免隐藏依赖

## Hook 规则

- hook 命名统一使用 `useXxx`
- hook 负责状态与副作用编排，不承载视图结构
- 通用 hook 进入共享层，页面私有 hook 默认就近放置

## 文件规则

- 非组件文件按职责命名，例如 `runtime.ts`、`sections.ts`、`display.ts`
- 不要把普通工具文件伪装成组件文件
- 同一文件不要混合组件定义、复杂状态编排和大量工具函数
