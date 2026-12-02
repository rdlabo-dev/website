---
title: "ionic-attr-type-check"
sourceRevision: "0a73d73e966fd70ce8bcb54735698b8809c69eee70519df10d9f0b4a6587645d"
---
# @rdlabo/rules/ionic-attr-type-check

> 对于支持的非字符串 Ionic 属性，需要启用属性绑定功能；同时，字符串类型的属性也需要经过验证。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。
> - ✒️ 在[命令行](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems)中使用`--fix`选项可以自动解决该规则所报告的一些问题。

Ionic 组件的属性可以是布尔值、数字、对象或字符串。将字符串如`button="true"`传递给布尔属性是一种常见的错误，可能会导致意外的行为。此规则会读取来自`@ionic/core`的 Ionic 类型定义，并报告任何不匹配的情况。

## 规则详情

这条规则是基于 Angular 模板来执行的。对于每一个 Ionic 元素，都会检查`@ionic/core`中的类型定义，并将每个属性分类为以下中的一种：

- `string` —— 允许字符串字面量
- `string literal` —— 仅允许特定的一组值
- `boolean` —— 使用 `[attr]="true"` 或 `[attr]="false"`
- `number` —— 使用 `[attr]="50"`
- `object` — 使用`[attr]="..."`
- `skip` / `unknown` — 未进行检查

对于布尔属性，系统会识别以下字符串值：`true`、`false`、`1`、`0`、`yes`、`no`、`on` 和 `off`；其他字符串则不会被识别为有效值。支持的布尔值、数字值以及对象不匹配的情况都会自动转换为属性的绑定值。

- `button="true"` -> `[button]="true"`
- `value="50"` -> `[value]="50"`
- `autocorrect="off"` -> 在 Ionic 9 中变为`[autocorrect]="false"`

当某个字符串值不适合用于字符串字面量属性时，系统会列出允许使用的数值。

## 示例

### 错误示例

```html
<ion-item button="true"></ion-item>
```

```html
<ion-progress-bar value="50"></ion-progress-bar>
```

```html
<ion-modal isOpen="true" backdropDismiss="false"></ion-modal>
```

### 正确示例

```html
<ion-item [button]="true"></ion-item>
```

```html
<ion-progress-bar [value]="50"></ion-progress-bar>
```

```html
<ion-modal [isOpen]="true" [backdropDismiss]="false"></ion-modal>
```

```html
<!-- 仍然允许字符串类型的属性 -->
<ion-item lines="full"></ion-item>
<ion-button color="primary">Click me</ion-button>
```

## 选项

本规则没有选项。

## 何时启用

在任何 Ionic 或 Angular 项目中启用此规则吧。当需要从旧的 Ionic 语法迁移过来，或者需要让那些习惯于使用普通 HTML 属性的开发者能够快速上手时，这条规则非常有用。

## 要求

该规则要求`@ionic/core`这个包必须位于同一个项目中，这样它才能读取`node_modules/@ionic/core/dist/types/components.d.ts`中的依赖信息。如果找不到这个包，那么该规则会返回空结果，并不会触发任何警告或错误提示。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/ionic-attr-type-check.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/ionic-attr-type-check.ts)
