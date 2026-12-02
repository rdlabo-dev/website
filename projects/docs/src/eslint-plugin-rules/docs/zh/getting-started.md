---
title: "快速入门"
sourceRevision: "873581b37a0345da8a33aa35b031a98e629bc64e119776eccbcec4499d46347c"
---
# @rdlabo/eslint-plugin-rules

<!-- rdlabo-docs-omit -->

[![npm version](https://badge.fury.io/js/%40rdlabo%2Feslint-plugin-rules.svg)](https://badge.fury.io/js/%40rdlabo%2Feslint-plugin-rules) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

Angular 和 Ionic 应用的共享代码规范，以及 Cloudflare Workers 的与框架无关的 TypeScript 预设。在代码审查之前，发现代码边界、模板使用以及隐式时区操作的不一致之处。

在小型 TypeScript 项目中尝试 [Lint 检测与自动修复](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/quickstart)，无需安装 Angular 或 Ionic。

## 安装

在 ESLint 项目中将插件安装为开发依赖：

```sh
npm install --save-dev @rdlabo/eslint-plugin-rules
```

对于 Angular 和 Ionic 的规则，请同时安装以下相应框架的配套组件。要完成完整配置，请参考 [配置指南](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration)。

## 要求

| 软件包                           | 支持的版本             |
| --------------------------------- | ----------------------------- |
| Node.js                           | 20 或更高版本                   |
| ESLint                            | 9 或更高版本                    |
| `@typescript-eslint/utils`        | 8.33 或更高版本，但低于 9       |
| `@angular-eslint/template-parser` | 21.x 或 22.x                  |
| `@ionic/angular`                  | 使用 Ionic 规则时需要 9.x |
| `@ionic/core`                     | 使用 Ionic 规则时需要 9.x |

## 选择入口点

| 预设                         | 入口点                              | 用途                                                |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------ |
| `recommended`                  | `@rdlabo/eslint-plugin-rules`            | 适用于 TypeScript 和 HTML 的 Angular 与 Ionic 约定  |
| `workers/recommended`          | `@rdlabo/eslint-plugin-rules/typescript` | 按需启用的 Workers `try/catch` 策略                      |
| `workers-timezone/recommended` | `@rdlabo/eslint-plugin-rules/typescript` | 针对 `@rdlabo/workers-timezone` 的可选配套策略 |

Angular 的`recommended`预设随 package root 一起提供。两个 Workers 预设是独立的选项，分别位于`/typescript`目录下；它们互不包含对方的功能。对于时区转换和检查，建议使用[`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme)。Flat Config 的选择方式与 Ionic 列表结构位于[Configuration](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration)中。

## 文档

- [配置](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) — 提供 Angular/Ionic、TypeScript 或 Workers 的设置方案。
- [规则](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules) — 比较预设的覆盖范围、选项和示例。
- [迁移指南](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration) — 更新现有安装。

<!-- rdlabo-docs-omit -->

**完整文档：** [https://docs.rdlabo.dev/projects/eslint-plugin-rules](https://docs.rdlabo.dev/projects/eslint-plugin-rules)

## 支持本项目

喜欢这个项目吗？您的支持有助于保持其持续发展和壮大。赞助意味着您直接为新的功能、改进和维护做出贡献。

[成为赞助者](https://github.com/sponsors/rdlabo)

## 预发布渠道

处于打开状态且非草稿的拉取请求，在其 `CI` 和 `Package Candidate` 工作流通过后，可以发布到 npm 的 `beta` 标签。仓库所有者或维护者必须添加评论，评论全文如下：

```text
/beta
```

该请求仅授权在添加评论时存在的拉取请求头部 SHA 值。在发布之前，工作流程会立即重新验证所有者或维护者的权限以及头部 SHA 值。任何新的提交都需要 CI 通过，并且需要所有者或维护者发布 `/beta` 评论。支持分叉拉取请求。如果拉取请求改变了锁定发布的流程，那么在这些流程更改在 `main` 上生效之前，该拉取请求无法被发布为测试版。

Beta 版本采用 `<base>-beta.pr<PR number>.sha<12-character SHA>` 格式。候选包在没有 npm 发布凭据的只读工作流中构建。具备发布权限的工作流只会发布已验证的不可变构件，并禁用生命周期脚本。即使通知发送失败，已成功发布到 npm 的包仍然有效。

拉取请求合并到 `main` 后，只有针对该合并提交的必需 CI 和 `Package Candidate` 检查全部成功，才会自动发布到 `beta`。直接推送到 `main` 不会发布候选包。

只有执行 `npm run release` 才能创建发布标签。稳定的 `vX.Y.Z` 标签会发布到 npm `latest`；修订版/预发布标签则发布到 `next`。无论是 `beta` 还是 `next` 标签，都不会改变 npm `latest` 的发行标签。

## 维护者

- [rdlabo](https://rdlabo.dev/)

## 许可证

本项目采用 MIT 许可证，详情请参阅 [LICENSE](./LICENSE) 文件。
<!-- /rdlabo-docs-omit -->
