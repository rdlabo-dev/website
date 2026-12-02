---
title: "require-ion-error-text"
sourceRevision: "d2ec141ec0ea6921ec7f21f54f463ad29d2564658baf246850fb874925685051"
---
# @rdlabo/rules/require-ion-error-text

> 要求 Ionic 表单验证控件提供 errorText 的来源。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

要求使用 Ionic 框架进行控制的 Angular 项目，在 Angular Signal Forms 验证过程中，必须提供`errorText`的来源。

## 规则详情

本规则检查 Angular 模板文件中的以下 Ionic 控件：

- `ion-input`
- `ion-textarea`
- `ion-select`
- `ion-checkbox`
- `ion-radio-group`
- `ion-toggle`

默认情况下，只有那些能够使用 Angular Signal Forms 与`[formField]`进行绑定的控件才会被选中。这些控件必须使用以下其中一种错误提示文本来源：

- 非空的静态 `errorText`
- A property-bound `[errorText]`
- 启用 `formFieldProvidesErrorText` 时，使用 `KitIonicFormField`

`[attr.errorText]`这个属性不被接受，因为 Ionic 将`errorText`作为组件属性进行定义。同时，任何为空或仅包含空白字符的静态值也会被拒绝。`.spec.html`文件也会被忽略。

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/require-ion-error-text": [
      "error",
      {
        "formFieldProvidesErrorText": true,
        "checkAll": false,
        "ignoreReadonly": false
      }
    ]
  }
}
```

### `formFieldProvidesErrorText`

- 类型：`boolean`
- 默认值：`false`

当设置为`true`时，具有`[formField]`属性的支持控件可以省略`errorText`字段，因为`KitIonicFormField`组件已经提供了这一功能。仅在每个相关的独立组件导入了`KitIonicFormField`，并且应用安装了`provideKitIonicSignalForms()`函数之后，才启用此选项。

此选项表示适配器已成功安装；该规则不会检查组件的导入情况或应用的提供者。虽然设置了空的`errorText`字段，但仍然会视为一个错误，而不会回退到使用适配器处理问题。

### `checkAll`

- 类型：`boolean`
- 默认值：`false`

当值为`true`时，该规则还会检查那些没有使用 `[formField]` 标记的控件。这种检查是用户可选的，因为过滤功能、搜索字段以及设置控件并不一定需要参与验证过程。

### `ignoreReadonly`

- 类型：`boolean`
- 默认值：`false`

当`checkAll`和`ignoreReadonly`都设置为`true`时，`ion-input`和`ion-textarea`组件中的`readonly`属性将被忽略。不过，动态绑定的 `[readonly]` 属性仍然会被激活，因为这些控件在运行时可能会变得可编辑。

## 示例

### 错误示例

```html
<ion-input [formField]="fields.name"></ion-input>
```

```html
<ion-textarea [formField]="fields.description" errorText="   "></ion-textarea>
```

```html
<ion-select [formField]="fields.category" [attr.errorText]="categoryError"></ion-select>
```

启用 `checkAll: true` 后，即使支持的控件没有绑定 `[formField]`，也需要指定错误提示文本的来源：

```html
<ion-toggle></ion-toggle>
```

### 正确示例

```html
<ion-input [formField]="fields.name" errorText="Name is required."></ion-input>
```

```html
<ion-textarea [formField]="fields.description" [errorText]="descriptionError()"></ion-textarea>
```

已安装 Kit 适配器并设置 `formFieldProvidesErrorText: true` 时：

```html
<ion-select [formField]="fields.category"></ion-select>
```

设置 `checkAll: true` 和 `ignoreReadonly: true` 时：

```html
<ion-input readonly></ion-input>
```

`ion-searchbar` 等不支持的控件不在规则的检查范围内：

```html
<ion-searchbar [formField]="fields.query"></ion-searchbar>
```

## 何时启用

在使用 Ionic 的`errorText` API 进行验证反馈的 Ionic Angular 应用中，应启用此规则。对于 Angular Signal Forms 应用来说，默认的作用域是合适的，因为该模式可以检查与验证相关的控件，而不会给无关的用户界面控件显示错误信息。

当应用将通用验证消息的处理委托给`@rdlabo/ionic-angular-kit`时，可以使用`formFieldProvidesErrorText`方法。而只有当应用需要所有支持的 Ionic 控件来声明错误文本来源时，才需要使用`checkAll`方法。

该规则仅进行报告，并不自动修复应用验证或适配器设置的相关问题。

## 另请参阅

- [`@rdlabo/ionic-angular-kit` 的 Signal Forms 集成](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/require-ion-error-text.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/require-ion-error-text.ts)
