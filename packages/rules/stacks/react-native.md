# React Native

这份文档定义 React Native 项目的目录结构与编码规则。

## 目录规则

- 共享组件放共享层，例如 `src/components`
- Screen 私有实现默认与 screen 或 feature 就近共置
- Screen 复杂时，可拆分 `components/`、`hooks/`、`services/`、`types/`
- 原生桥接、平台差异与业务逻辑分离

## 平台规则

- `ios`、`android` 或原生桥接能力不应直接污染业务模块
- 平台分支应集中管理，避免散落在多个业务组件里
- 导航组织、screen 结构和业务模块边界保持清晰

## 命名规则

- React 组件和组件文件使用 PascalCase
- hook 使用 `useXxx`
- screen、navigator 和 feature 名称应表达真实职责

## 编码规则

- 视图组件不直接承担所有请求、导航和副作用编排
- 页面私有状态默认就近管理
- 通用交互组件稳定后再提升到共享层
