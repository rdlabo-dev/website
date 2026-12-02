---
title: "快速入门"
sourceRevision: "4c7e4b85ed47b18b4f44ba797b12c033c3350b58e52e000b9b0575a0660d9973"
---
# @rdlabo/capacitor-docgen

为 Capacitor 插件生成文档，包括通过 TypeScript `extends` 继承的成员。这是独立维护的 Ionic [`@capacitor/docgen`](https://github.com/ionic-team/capacitor-docgen) 分支。

## 在小型沙盒中试用

```sh
mkdir docgen-demo
cd docgen-demo
npm init -y
npm install --save-dev @rdlabo/capacitor-docgen@0.4.1
```

不要在同一项目中同时安装上游的 `@capacitor/docgen`，两个包都提供名为 `docgen` 的可执行文件。

创建 `src/definitions.ts`：

```ts
export interface SharedOptions {
  requestId?: string;
}

export interface CreateOptions extends SharedOptions {
  value: string;
}

export interface MyPlugin {
  create(options: CreateOptions): Promise<void>;
}
```

创建 `tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "strict": true
  },
  "files": ["src/definitions.ts"]
}
```

创建 `README.md`，加入供 docgen 更新的占位符：

```md
<docgen-index></docgen-index>

<docgen-api></docgen-api>
```

运行：

```sh
npx docgen --project tsconfig.json --api MyPlugin --output-readme README.md --output-json dist/docs.json
```

生成的 `CreateOptions` 文档会同时包含 `value` 和 `requestId`。如需修改生成内容，请编辑 TypeScript 接口或 JSDoc，然后重新运行同一命令。标记以外的正文会保留。

在已有插件的工作流中，可以在 `package.json` 添加脚本，例如 `"docgen": "docgen --api MyPlugin --output-readme README.md"`。本示例无需添加脚本。

## 文档

- [与上游项目的差异](https://docs.rdlabo.dev/projects/capacitor-docgen/docs/upstream-differences)

<!-- rdlabo-docs-omit -->
**完整文档：** [https://docs.rdlabo.dev/projects/capacitor-docgen](https://docs.rdlabo.dev/projects/capacitor-docgen)

## CLI

运行 `docgen` 的简单方式是将 `@rdlabo/capacitor-docgen` 安装为开发依赖，并把命令加入 `package.json` 的 scripts。下例的主接口为 `HapticsPlugin`：

```bash
docgen --api HapticsPlugin --output-readme README.md
```

| 命令行参数              | 别名 | 说明                                                                              |
|-------------------|-------|------------------------------------------------------------------------------------------|
| `--api`           | `-a`  | 主 API 接口的名称。**必填**                  |
| `--output-readme` | `-r`  | 待更新的 Markdown 文件路径。文件必须已存在。**必填** |
| `--output-json`   | `-j`  | 将原始文档数据写为 JSON 文件的路径。                                          |
| `--project`       | `-p`  | 项目的 `tsconfig.json` 路径，与 TypeScript CLI 的 [project](https://www.typescriptlang.org/docs/handbook/compiler-options.html) 参数相同。默认会尝试自动查找该文件。 |


#### package.json 脚本

```json
{
  "scripts": {
    "docgen": "docgen --api HapticsPlugin --output-readme README.md"
  }
}
```

## API

除通过 CLI 调用外，也可以从 `@rdlabo/capacitor-docgen` 导入同一套 API。


## 相关内容

- [Capacitor](https://capacitorjs.com/)
- [Capacitor Community Plugins](https://github.com/capacitor-community)
<!-- /rdlabo-docs-omit -->

<!-- rdlabo-docs-omit -->
## 预发布渠道

处于打开状态且非草稿的拉取请求，在其 `Validation` 和 `Package Candidate` 工作流通过后，可以发布到 npm 的 `beta` 标签。仓库所有者或维护者必须添加评论，评论全文如下：

```text
/beta
```

该请求仅授权在添加评论时存在的拉取请求头部 SHA 值。在发布之前，工作流程会立即重新验证所有者或维护者的权限以及头部 SHA 值。任何新的提交都需要 CI 通过，并且需要所有者或维护者发布 `/beta` 评论。支持分叉拉取请求。如果拉取请求改变了锁定发布的流程，那么在这些流程更改在 `main` 上生效之前，该拉取请求无法被发布为测试版。

Beta 版本采用 `<base>-beta.pr<PR number>.sha<12-character SHA>` 格式。候选包在没有 npm 发布凭据的只读工作流中构建。具备发布权限的工作流只会发布已验证的不可变构件，并禁用生命周期脚本。即使通知发送失败，已成功发布到 npm 的包仍然有效。

拉取请求合并到 `main` 后，只有针对该合并提交的必需 CI 和 `Package Candidate` 检查全部成功，才会自动发布到 `beta`。直接推送到 `main` 不会发布候选包。

只有执行 `npm run release` 才能创建发布标签。稳定的 `vX.Y.Z` 标签会发布到 npm `latest`；修订版/预发布标签则发布到 `next`。无论是 `beta` 还是 `next` 标签，都不会改变 npm `latest` 的发行标签。

## 维护者

- [rdlabo](https://rdlabo.dev/)
<!-- /rdlabo-docs-omit -->
