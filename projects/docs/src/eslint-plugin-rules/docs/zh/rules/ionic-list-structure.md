---
title: "ionic-list-structure"
sourceRevision: "39d275048a99df10f9e12c55c650bfd7b3bbb66b878298a3836a5074ac26066b"
---
# @rdlabo/rules/ionic-list-structure

> 防止仅包含文字的 Ionic 行以及位于列表项之后的列表标题被显示。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

## 规则详情

这条规则指出了 Angular 模板中的两个结构错误：

- 一个`ion-item`元素，其唯一子元素是一个`ion-note`元素（忽略空白和注释部分）。说明文本应位于该元素及其所属组之外，且不需要设置行的背景颜色或间距。
- 在同一个`ion-list`中，一个`ion-list-header`可以位于一个`ion-item`或`ion-item-group`之前。关闭当前的列表，然后为下一个部分创建一个新的列表。

头部检查会遍历各种包装层以及 Angular 的控制流结构。嵌套列表具有独立的项跟踪机制。该检查会考虑源代码的顺序，包括那些具有条件性的项；不过，它并不评估运行时的条件。注释检查则仅针对直接子项进行验证。位于标签、值或控件旁边的注释仍然有效。

诊断结果解释了布局问题以及系统的预期结构。不过，系统并不提供自动的解决方案或建议，因为确定列表的边界位置以及移动投影内容等操作需要依赖具体的应用环境。

### 错误示例

```html
<ion-list>
  <ion-item-group>
    <ion-item><ion-note>Request bookings require approval.</ion-note></ion-item>
  </ion-item-group>
  <ion-list-header>Another section</ion-list-header>
</ion-list>
```

### 正确示例

```html
<ion-list>
  <ion-item-group>
    <ion-item><ion-label>Booking method</ion-label><ion-note slot="end">Request</ion-note></ion-item>
  </ion-item-group>
  <ion-note>Request bookings require approval.</ion-note>
</ion-list>
<ion-list>
  <ion-list-header>Another section</ion-list-header>
  <ion-item-group>
    <ion-item>Another setting</ion-item>
  </ion-item-group>
</ion-list>
```

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/ionic-list-structure.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/ionic-list-structure.ts)
