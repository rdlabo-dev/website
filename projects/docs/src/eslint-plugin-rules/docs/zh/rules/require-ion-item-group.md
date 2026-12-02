---
title: "require-ion-item-group"
sourceRevision: "18a3bb6bc91a7ae9b021dbc841cfef9a1b670d7a548f4ef1b679e0b829688ddd"
---
# @rdlabo/rules/require-ion-item-group

> 在 Ionic 列表中的项目元素需要被一个可自定义的 Ionic 项目组所包裹。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。
> - ✒️ 在[命令行](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems)中使用`--fix`选项可以自动解决该规则所报告的一些问题。

Ionic 的 iOS 26 和 Material Design 3 列表样式要求根据列表项的行为，使用对应的分组组件组织它们。此规则禁止将独立的 `ion-item` 直接渲染为 `ion-list` 的子元素。

## 规则详情

在`ion-list`中的`ion-item`元素，必须与其最近的父级列表元素之间有一个被支持的组元素来分隔。常见的结构包括：

- `ion-list > ion-item-group > ion-item`
- `ion-list > ion-reorder-group > ion-item`
- `ion-list > ion-accordion-group > ion-accordion > ion-item`
- `ion-list > ion-radio-group > ion-item`

像`@if`、`@for`、`@empty`、`@switch`和`@defer`这样的 Angular 控制流标签在结构检查中是不起作用的，因为它们并不会实际渲染任何元素。而`ng-container`和`ng-template`同样也不受此规则影响。不过，渲染后的包装元素以及嵌套的组仍然是允许的。例如，`ion-list > ion-item-group > ion-accordion-group > ion-accordion > ion-item`这样的结构就是有效的。这条规则主要是用来检测是否存在缺失的组，而不是具体的布局层次结构。也就是说，外部列表中的某个组并不满足嵌套在`ion-list`中的子列表所需的条件。

该规则仅适用于由`ion-list`元素所包含的`ion-item`元素。位于列表之外的`ion-item`元素不会被统计在内，同时`.spec.html`文件也会被忽略。

## 示例

### 错误示例

```html
<ion-list>
  <ion-item>Direct item</ion-item>
</ion-list>
```

<!-- prettier-ignore -->
```html
<ion-list>
  @for (item of items; track item.id) {
    <ion-item>{{ item.name }}</ion-item>
  }
</ion-list>
```

### 正确示例

<!-- prettier-ignore -->
```html
<ion-list>
  <ion-item-group>
    @for (item of items; track item.id) {
      <ion-item>{{ item.name }}</ion-item>
    }
  </ion-item-group>
</ion-list>
```

```html
<ion-list>
  <ion-radio-group>
    <ion-item>First choice</ion-item>
    <ion-item>Second choice</ion-item>
  </ion-radio-group>
</ion-list>
```

## 选项

本规则没有选项。

## 自动修复

当列表只包含未分组的`ion-item`元素时，无论是通过透明的 Angular 控制流结构还是`ng-container`来实现布局，都可以使用`ion-item-group`来包裹整个列表内容。

当同一模板已经使用了`ion-item-group`组件时，就可以使用这种自动修复方式。这意味着，如果需要的话，可以直接在该模板中引入`IonItemGroup`组件。否则，系统会提供一个编辑提示，提醒你根据需要将`IonItemGroup`组件添加到组件的导入语句中。

在以下情况下，此规则无法可靠判断分组边界，因此不会提供修复或建议：列表混合了已分组与未分组的内容，包含其他要渲染的内容、可复用的 `ng-template` 定义或嵌套列表，列表项之间插有渲染元素，或者折叠面板的结构不正确。

## 何时启用

在针对 iOS 26 版本以及 Material Design 3 设计的 Ionic Angular 应用中启用此规则。该规则已包含在推荐配置中，但如果模板中没有使用`ion-list`容器来包含`ion-item`元素的话，则此规则不会产生任何效果。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/require-ion-item-group.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/require-ion-item-group.ts)
