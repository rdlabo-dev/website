---
title: "API"
sourceRevision: "6063db1ed6b0df4e9594e0e60256d68159f3cda86556319e28461ba0c9adee8b"
---
`@rdlabo/capacitor-docgen` v0.4.1 导出的公开编程 API 参考。

## 生成流程

#### `function` generate

`(opts: DocsGenerateOptions) => Promise<DocsGenerateResults>`

解析 TypeScript 项目或指定的输入文件，并可按需将结果写入 README 或 JSON。

#### `function` parse

`(opts: DocsParseOptions) => (api: string) => DocsData`

为指定名称的插件 API 创建解析结果查询对象。

## 输出

#### `function` outputReadme

`(readmeFilePath: string, data: DocsData) => Promise<void>`

更新 README 文件中的 docgen 占位符。

#### `function` outputJson

`(jsonFilePath: string, data: DocsData) => Promise<void>`

将解析出的文档模型写为 JSON。

#### `function` replaceMarkdownPlaceholders

`(content: string, data: DocsData) => string`

返回已替换 `<docgen-index>` 和 `<docgen-api>` 内容的 Markdown。

## CLI

#### `function` run

`(config: { cwd: string; args: string[] }) => Promise<void>`

使用显式指定的工作目录和参数列表运行 docgen 命令。

## 选项

#### `interface` DocsParseOptions

| 属性               | 类型       | 说明                             |
| ------------------ | ---------- | --------------------------------------- |
| **`tsconfigPath`** | `string`   | 可选的 TypeScript 配置文件路径。 |
| **`inputFiles`**   | `string[]` | 可选的显式源文件列表。         |

#### `interface` DocsGenerateOptions

| 属性                   | 类型       | 说明                             |
| ---------------------- | ---------- | --------------------------------------- |
| **`api`**              | `string`   | 插件主接口名称。          |
| **`tsconfigPath`**     | `string`   | 可选的 TypeScript 配置文件路径。 |
| **`inputFiles`**       | `string[]` | 可选的显式源文件列表。         |
| **`outputJsonPath`**   | `string`   | 可选的 JSON 输出路径。              |
| **`outputReadmePath`** | `string`   | 可选的 README 输出路径。            |

#### `interface` DocsGenerateResults

在 `DocsGenerateOptions` 的基础上增加解析结果 `data: DocsData`。

## 文档模型

#### `interface` DocsData

| 属性                | 类型                    | 说明                                |
| ------------------- | ----------------------- | ------------------------------------------ |
| **`api`**           | `DocsInterface \| null` | 插件的主 API。                        |
| **`interfaces`**    | `DocsInterface[]`       | 解析出的接口。                         |
| **`typeAliases`**   | `DocsTypeAlias[]`       | 解析出的类型别名。                       |
| **`enums`**         | `DocsEnum[]`            | 解析出的枚举。                              |
| **`pluginConfigs`** | `DocsConfigInterface[]` | 解析出的 Capacitor 配置接口。 |
