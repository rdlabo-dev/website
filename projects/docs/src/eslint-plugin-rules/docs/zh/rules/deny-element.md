---
title: "deny-element"
sourceRevision: "40a87083505a6d5b25dee74eaa03af25c46114e26f2d1c9a6ae4a7bfd32b0ac3"
---
# @rdlabo/rules/deny-element

> 此插件禁止使用某些 HTML 标签。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

这条规则禁止在 Angular 模板中使用某些特定元素。它通常用于禁止使用诸如`<ion-modal>`、`<ion-popover>`、`<ion-toast>`、`<ion-alert>`、`<ion-loading>`、`<ion-picker>`和`<ion-action-sheet>`等内嵌组件，因为这些组件应该通过专门的接口或方法来展示，而不应该直接定义在模板中。

## 规则详情

此规则用于 `.html` 模板，报告标签名出现在配置项 `elements` 列表中的元素。它会遍历模板的抽象语法树（AST），包括 `@if`、`@for`、`@else` 和嵌套的 `then` / `else` 分支等 Angular 控制流语法。

- 为避免影响测试，规则会忽略 `.spec.html` 文件。
- 如果没有明确指定选项，那么该规则将使用其默认的 Ionic 覆盖元素列表。如果提供了选项对象，则其结构要求包含一个`elements`数组。

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/deny-element": [
      "error",
      {
        "elements": ["ion-modal", "ion-popover", "ion-toast", "ion-alert", "ion-loading", "ion-picker", "ion-action-sheet"]
      }
    ]
  }
}
```

### `elements`

- 类型：`string[]`
- 默认样式：`ion-modal`、`ion-popover`、`ion-toast`、`ion-alert`、`ion-loading`、`ion-picker`、`ion-action-sheet`

这些是要禁止使用的元素标签名称的数组。该规则会将这些标签名称与 Angular 模板的 AST 中的`Element`节点类型进行比对，因此会同时检查元素本身以及它是否在控制流分支中出现。

## 示例

### 错误示例

```html
<ion-modal></ion-modal>

<div>
  <ion-toast></ion-toast>
  <ion-alert></ion-alert>
</div>
```

```html
@if (showModal) {
<ion-modal>Modal content</ion-modal>
}
```

### 正确示例

```html
<ion-button (click)="presentModal()">Open</ion-button>
```

```html
@for (item of items; track item.id) {
<ion-card>
  <ion-card-header>{{ item.name }}</ion-card-header>
</ion-card>
}
```

## 何时启用

在那些使用启动器模式来显示覆盖层的项目中，应启用这条规则。它可以与[`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)和[`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)规则协同工作，从而将模态窗口和覆盖层的逻辑分离出来，避免将其包含在模板中。

## 另请参阅

- [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)
- [`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-element.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-element.ts)
