---
title: "快速入门"
sourceRevision: "50ecc78db9ea57048dcd53380996c570c16e4669f4fc6fe7f88a801d11ffda81"
---
# @rdlabo/ionic-angular-collect-icons

<!-- rdlabo-docs-omit -->

[![npm version](https://badge.fury.io/js/@rdlabo%2Fionic-angular-collect-icons.svg)](https://badge.fury.io/js/@rdlabo%2Fionic-angular-collect-icons) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

<!-- /rdlabo-docs-omit -->

从模板中收集`ion-icon`名称，并生成用于`addIcons`注册的正式版本。开发阶段可以注册所有图标；而生产版本只包含模板中存在的图标。

该项目基于[ionic-team/ionic-angular-standalone-codemods](https://github.com/ionic-team/ionic-angular-standalone-codemods)。

## 支持的版本

- Node.js >= 22
- Ionic Angular >= 9.0.0
- Angular >= 18.0.0
- TypeScript >= 5.4.0
- ionicons >= 8.0.0
- @angular-eslint/template-parser 21 或 22

## 安装

```bash
npm install --save-dev \
  @rdlabo/ionic-angular-collect-icons \
  @angular-eslint/template-parser@^21
```

当使用 Angular ESLint 22 的消耗项目时，请使用 `@angular-eslint/template-parser@^22` 替代。该解析器是一个依赖项，因此收集器使用的 Angular 模板解析器版本与消耗项目相同。

## 初始化

接入 `addIcons` 并生成 `src/use-icons.ts`：

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

请确认 `src/use-icons.ts` 文件存在，并且 `main.ts` 或 `app.config.ts` 文件已注册该文件中的生产版图标，以及 `ionicons/icons` 中的开发版图标。手动配置步骤请参见 [初始化](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/initialize)。

## 验证构建结果

1. 在模板中添加一个静态图标，例如 `<ion-icon name="home"></ion-icon>`。
2. 运行 `npx @rdlabo/ionic-angular-collect-icons`，确认匹配的图标出现在 `src/use-icons.ts` 文件中。
3. 运行 `npm run build`。

按照[用法](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage)示例，通过 `prebuild` 自动运行收集器。它不会收集通过 `[name]` 动态绑定的图标，需要[手动注册](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/faq)。

## 文档

- [初始化](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/initialize) — 自动或手动使用 `addIcons` 进行配置。
- [使用说明](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage) — 在正式构建之前运行收集器。
- [CLI 选项](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/options) — `--dry-run`, `--initialize`, 路径选项。
- [常见问题](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/faq)——测试、绑定与 `main.ts`。
- [迁移](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/migration) — Ionic Angular 8 到 9 的迁移检查功能，用于检测现有应用。

<!-- rdlabo-docs-omit -->

**完整文档：** [https://docs.rdlabo.dev/projects/ionic-angular-collect-icons](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons)

## 预发布渠道

在开放的非草稿拉取请求通过 `CI`、`Lint` 和 `Package Candidate` 工作流程后，可以将其发布到 npm 的 `beta` 版本标签中。仓库所有者或维护者必须添加一条评论，该评论的整个内容如下：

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

本项目采用 [MIT 许可证](./LICENSE)。

<!-- /rdlabo-docs-omit -->
