# Stack Profiles

这份文档定义技术选型如何映射到规则集合。

规则映射只负责路由，不重复描述具体技术栈规则正文。

## 基本概念

- `selection`：用户在创建项目时选择的原始技术组合
- `profile`：系统内部归一化后的技术栈画像
- `rules`：该画像默认继承的规则集合

## 默认规则层级

- 所有项目默认继承：
  - `base/project-base.md`
  - `base/directory-structure.md`
- 技术栈确定后，再追加对应 `stacks/*.md`

## 初始画像

### react-web

- 典型选型：React + Vite、React + Rspack、React SPA
- 追加规则：
  - `stacks/react.md`
  - `stacks/react-web.md`

### nextjs

- 典型选型：Next.js App Router、Next.js Pages Router
- 追加规则：
  - `stacks/react.md`
  - `stacks/nextjs.md`

### react-native

- 典型选型：React Native、Expo
- 追加规则：
  - `stacks/react.md`
  - `stacks/react-native.md`

### flutter

- 典型选型：Flutter
- 追加规则：
  - `stacks/flutter.md`

### node-api

- 典型选型：Node.js + Express、Node.js + Fastify、Bun API
- 追加规则：
  - `stacks/node-api.md`
