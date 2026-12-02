---
title: "signal-use-as-signal-template"
sourceRevision: "ffaf0feb66ec1a4c08453cdd3ae11e185d8864fe62d661f0267739fca7c4b252"
---
# @rdlabo/rules/signal-use-as-signal-template

> 要求在模板中访问 Angular Signals 时使用 ()
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

Angular Signals 是函数，在模板中读取当前值时必须用 `()` 调用。从 RxJS 的 `BehaviorSubject` 或 `model()` 输入迁移时，经常会漏写括号。此规则识别 Angular 模板中的 Signal 标识符，并报告 `{{ count }}` 或 `[hidden]="count"` 等直接读取引用的写法。

## 规则详情

该规则会解析每个`@Component`的 Angular 模板。它会从模板中提取相关的 Signal 标识符：

- 那些通过名为`signal`、`model`、`computed`、`linkedSignal`、`input`或`toSignal`的函数的调用来初始化的类属性。
- 对象字面量中嵌套的 Signal 属性，例如 `count = { first: signal(0) }`。

此规则按名称检测，不解析导入来源。它无法识别通过别名导入的工厂函数，也可能将同名但无关的本地函数视为 Signal 工厂。`toSignal` 通常从 `@angular/core/rxjs-interop` 导入，此规则仍按名称识别它。

然后，它会报告模板中那些不需要使用`()`来调用 Signal 的地方。这些地方包括：

- 插值 `{{ count }}`
- 属性绑定 `[hidden]="count"`
- 事件绑定 `(click)="count > 0 ? ..."
- 控制流表达式 `@if (count)`、`@switch (count)`、`@for (...; track count)`
- 可选链 `count?.signal`
- 管道 `count | async`

本规则支持使用 `template` 或 `templateUrl` 的组件。

## 示例

### 错误示例

```html
<div>{{ count }}</div>
```

```html
<child [hidden]="count > 0"></child>
```

```html
@if (count) {
<div>Positive</div>
}
```

```html
<ion-input [formField]="count.first"></ion-input>
```

### 正确示例

```html
<div>{{ count() }}</div>
```

```html
<child [hidden]="count() > 0"></child>
```

```html
@if (count()) {
<div>Positive</div>
}
```

```html
<ion-input [formField]="count.first()"></ion-input>
```

### 向子组件传递 Signal 引用

如果子组件需要 Signal 对象本身，可以直接传递其引用，省略 `()`：

```html
<child [inventorySignal]="inventorySignal"></child>
```

该规则能够识别这种用法，允许通过属性绑定直接传递 Signal 引用。

## 选项

本规则没有选项。

## 何时启用

在所有使用 Signals 的 Angular 项目中，都应该启用这条规则。在从基于`Observable`的代码进行迁移时，或者当引入`model()`和`input()`这些方法时，这条规则尤为有用，因为这两种方法返回的是类似 Signal 的对象，而这些对象必须在模板中调用。

## 另请参阅

- [`@rdlabo/rules/signal-use-as-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/signal-use-as-signal-template.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/signal-use-as-signal-template.ts)
