# Rules Library

这个 package 承载一念用于创建项目与后续项目迭代的规则资产库。

它不服务当前仓库自身开发；当前仓库自身规范仍然以根目录 `.agents/` 为准。

## 边界

- `.agents/`：约束一念系统自身开发
- `packages/rules`：约束一念创建出来的项目
- 新项目自己的 `AGENTS.md`：记录该项目最终继承的规则集合

## 分层

- `base/`：技术无关的项目基线与目录原则
- `profiles/`：技术选型到规则集合的映射
- `stacks/`：技术栈特有的目录结构与编码规则

## 设计原则

- 架构原则统一，不在这里按语言和框架重复维护
- 技术栈只补充目录结构、命名规范、编码约束和框架边界
- 共享规则优先沉淀到 `base/`
- 技术差异只放到 `stacks/`

## 当前入口

- `base/project-base.md`
- `base/directory-structure.md`
- `profiles/stack-profiles.md`
- `profiles/manifest.json`

## 后续接线方向

- `create-project` 根据技术选型解析 `stack profile`
- 根据 `manifest.json` 组装最终规则集合
- 把规则集合写入目标项目的 `AGENTS.md` 与 `docs/project-convention.md`
