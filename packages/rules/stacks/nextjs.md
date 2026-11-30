# Next.js

这份文档定义 Next.js 项目的目录结构与编码规则。

## 目录规则

- 路由目录优先按 `app/` 或当前实际路由模式组织
- 全站共享组件放共享层
- 路由私有实现默认与路由段就近共置
- 路由复杂时，可在路由目录下拆分 `components/`、`hooks/`、`lib/`

## 框架边界

- Server Component、Client Component 和服务调用边界要显式
- 数据获取、页面组装和纯展示能力分层
- 只在确实需要交互和浏览器 API 时才标记 client 边界

## 命名规则

- React 组件和组件文件使用 PascalCase
- hook 使用 `useXxx`
- 路由相关目录与文件优先遵守框架约定，再补充职责命名
