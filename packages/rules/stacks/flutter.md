# Flutter

这份文档定义 Flutter 项目的目录结构与编码规则。

## 目录规则

- 共享 widget 放共享层，页面或 feature 私有 widget 默认就近放置
- 业务模块可按 `feature` 或 `module` 拆分
- 页面复杂时，可继续拆分 `widgets/`、`state/`、`services/`、`models/`
- 平台适配、主题配置和业务逻辑分离

## Widget 规则

- Widget 名称使用 PascalCase
- 页面级 widget 与通用 widget 分层
- 复用 widget 只有在职责稳定后才提升到共享层

## 编码规则

- UI 结构、状态编排和数据访问分层管理
- 页面入口不承担所有状态和工具函数
- 纯转换逻辑、格式化逻辑和 domain 逻辑不要混在 widget 文件里
