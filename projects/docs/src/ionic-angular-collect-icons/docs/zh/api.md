---
title: "CLI API"
sourceRevision: "c17cbbf13f8fa5a84be602a7bcd8bc69cbf8b31420f41a8124ba8482e0eb1d15"
---
`@rdlabo/ionic-angular-collect-icons` v3.0.2 命令参考。

## 命令

#### `command` npx @rdlabo/ionic-angular-collect-icons

扫描 Angular 源代码和模板，然后将应用使用的 Ionicons 默认写入 `src/use-icons.ts` 文件中。

| 选项               | 类型      | 说明                                                                   | 默认值            |
| -------------------- | --------- | ----------------------------------------------------------------------------- | ------------------ |
| **`--dry-run`**      | `boolean` | 报告变更，不写入文件。                                        | `false`            |
| **`--interactive`**  | `boolean` | 通过交互式提示收集所有选项，并允许检查结果。           | `false`            |
| **`--initialize`**   | `boolean` | 添加了 `initializeIonicons` 初始化函数，并删除了组件级别的注册。 | `false`            |
| **`--migrate`** | `boolean` | 明确接受或拒绝已识别的源迁移；在交互式终端中未设置时触发提示。 | 未设置 |
| **`--project-path`** | `string`  | 项目目录，工具会扫描其中的 `src` 文件树。                                | 当前目录  |
| **`--icon-path`**    | `string`  | 生成的图标注册文件。                                             | `src/use-icons.ts` |
