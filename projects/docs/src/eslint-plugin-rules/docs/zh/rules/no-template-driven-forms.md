---
title: "no-template-driven-forms"
sourceRevision: "abb77ebca3a1286919d1ef732c5d8ad5ad9dc11a5cbaf77813448cf0be0354c2"
---
# @rdlabo/rules/no-template-driven-forms

> 禁止在除`ngModel`绑定所涉及的明确允许的元素之外，使用基于模板的表单机制。

这条规则限制了在 Angular 模板中使用模板驱动表单的情况。`ngForm`和`ngModelGroup`始终会被拒绝使用，因为它们会在模板中保留可变的表单状态。而`ngModel`同样也会被拒绝使用，除非它位于一个被明确允许用于 Ionic 视图绑定的元素上，且该绑定并不适用于 Signal Forms。

所谓“允许的元素”，其实是一种 interoperability 例外情况，并非推荐使用基于模板的表单形式。即使表单中包含“允许的元素”，也仍然应该使用 Signal Forms 来进行表单的提交处理。

## 规则详情

这条规则与 Angular 模板不兼容，它会检查三种模式：

1. **在未列入 `allowedElements` 的元素上使用 `ngModel`。** 如果元素标签名未列入允许列表，会报告 `ngModel`、`[(ngModel)]` 和 `[ngModel]`。单独的 `(ngModelChange)` 输出不在检查范围内。

2. **`ngModelGroup` 属性。** 任何元素上的 `ngModelGroup` 属性都会被报告。

3. **`ngForm` 引用或指令。** 会报告 `<form #form="ngForm">` 和 `<div ngForm>`。

此规则不依赖类型信息，仅检查解析后的模板 AST。

## 示例

### 错误示例

```html
<!-- 在普通输入框上使用 ngModel -->
<input [(ngModel)]="name" />

<!-- ngForm 引用 -->
<form #form="ngForm"></form>

<!-- ngModelGroup 指令 -->
<div ngModelGroup="address"></div>
```

### 正确示例

```html
<!-- Signal Forms 字段绑定 -->
<input [formField]="userForm.name" />

<!-- ion-searchbar 可使用 ngModel 建立视图绑定 -->
<ion-searchbar [(ngModel)]="query"></ion-searchbar>
```

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/no-template-driven-forms": [
      "error",
      {
        "allowedElements": ["ion-searchbar", "ion-segment", "ion-radio-group", "ion-select", "ion-range", "ion-toggle", "ion-checkbox", "ion-input-otp"]
      }
    ]
  }
}
```

### `allowedElements`

- 类型：`string[]`
- 默认值：`[]`

允许使用`ngModel`的标签名称。这些标签适用于那些通过`ngModel`来传递值的 Ionic 组件，比如`ion-searchbar`或`ion-toggle`。即使某个标签被允许使用，`ngModelGroup`和`ngForm`仍然会被报告为无效标签。

## 何时启用

当项目正在迁移到 Angular Signal Forms 时，但如果某些 Ionic 视图组件仍然需要使用有限的`ngModel`绑定，那么可以启用此规则。只有当项目完全采用 Reactive Forms，并且不再打算使用 Signal Forms 时，才应禁用此规则。

## 另请参阅

- [`@rdlabo/rules/no-reactive-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-reactive-forms)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-template-driven-forms.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-template-driven-forms.ts)
