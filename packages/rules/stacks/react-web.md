# React Web

这份文档定义 React Web 项目的目录结构与编码规则。

## 目录规则

- `src/components` 只放跨页面、跨模块复用的共享组件
- 页面私有实现默认就近放置，例如 `src/pages/demo/`
- 页面复杂时，可继续拆分 `components/`、`hooks/`、`utils/`、`types/`
- 页面入口文件只负责组装页面，不承担大段视图细节和大量工具函数

## 页面共置规则

- 页面私有组件放 `pages/<page>/components/`
- 页面私有 hook 放 `pages/<page>/hooks/`
- 页面私有工具、转换和纯函数放 `pages/<page>/utils/`
- 只有跨页面复用且职责稳定后，才提升到 `src/components` 或共享层

## 命名规则

- React 组件和组件文件使用 PascalCase
- hook 使用 `useXxx`
- 普通工具文件按职责命名，不使用 `common`、`helper`、`manager`

## 编码规则

- 页面组件优先做组装与路由，不直接承载所有数据准备和复杂表单逻辑
- 列表区块、弹窗区块、表单区块应按职责拆分
- 纯展示逻辑、状态逻辑和数据转换逻辑应分层放置
