---
title: "require-viewmodel"
sourceRevision: "b3f3ff36f90d424011ed70385a6400a325d335fbc8bf42f72cdd44c49941b6f6"
---
# @rdlabo/rules/require-viewmodel

> 请执行以下代码：`new ViewModel(this)`，同时确保 ViewModel 继承了`ViewModelStore<ComponentType, Keys>`这一接口。此外，请避免使用与视图相关的 API，因为它们应该由视图模型来管理。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

这条规则遵循了 ViewModel 架构模式。每个 Angular 组件都必须拥有一个通过`new ViewModel(this)`初始化的 ViewModel。该规则要求至少有一个符合要求的属性；不过，它并不排斥使用其他 ViewModel 实例。ViewModel 必须继承自`ViewModelStore<ComponentType>`，并且不得重新声明`host`属性，也不得包含与视图相关的 API，如`viewChild`、`effect`、`computed`或`afterNextRender`等。

## 规则详情

本规则执行三项检查：

### 1. 组件必须拥有自己的 ViewModel

`@Component`类必须包含一个属性，该属性使用`new ViewModel(this)`进行初始化。构造函数调用中的第一个参数必须是`this`。

### 2. ViewModel 必须继承 `ViewModelStore<ComponentType>`

名为`ViewModel`的类（或名为`viewModelClassName`的类）必须继承自`ViewModelStore<...>`，或者是一个以`ViewModel`结尾的基类，或者是一个`ModelSearch`类型的基类。第一个泛型参数必须是指定到的组件类型。其他泛型参数则会自动进行默认值的解析。

- 如果使用了`ViewModelStore<ExamplePage, 'model' | 'form'>`，那么第二个及之后的类型参数都是被允许的。
- 在直接扩展`ViewModelStore`时，出现了超过两种类型的参数的情况。
- 宿主类型必须与拥有该 ViewModel 的组件匹配。

### 3. ViewModel 不得包含视图 API

ViewModel 类不得调用以下 API：

`viewChild`, `viewChildren`, `contentChild`, `contentChildren`, `effect`, `computed`, `afterNextRender`, `afterEveryRender`, `afterRenderEffect`.

可以通过`bannedApis`选项来自定义此列表。该规则会识别像`viewChild()`这样的直接调用方式，以及`.required()`这样的变体调用方式，比如`viewChild.required()`。不过，该规则不会处理以命名空间开头的调用方式。

## 示例

### 错误示例

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly title = 'x'; // 没有 ViewModel
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(); // 缺少 `this`
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends StoreModel {} // 基类不正确
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends ViewModelStore<ExamplePage> {
  readonly el = viewChild('host'); // 在 ViewModel 中使用视图 API
}
```

### 正确示例

```ts
import { Component, computed, effect, viewChild } from '@angular/core';

@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
  readonly title = computed(() => this.vm.label());
  readonly el = viewChild('host');

  constructor() {
    effect(() => this.vm.label());
  }
}

class ViewModel extends ViewModelStore<ExamplePage> {
  readonly label = signal('hello');
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends ViewModelStore<ExamplePage, 'inventoryModel'> {
  readonly inventoryModel = signal<Inventory | null>(null);
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class FoodsPage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends MainViewModel<FoodsPage> {}
```

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/require-viewmodel": [
      "error",
      {
        "viewModelClassName": "ViewModel",
        "viewModelStoreClassName": "ViewModelStore",
        "bannedApis": [
          "viewChild",
          "viewChildren",
          "contentChild",
          "contentChildren",
          "effect",
          "computed",
          "afterNextRender",
          "afterEveryRender",
          "afterRenderEffect"
        ]
      }
    ]
  }
}
```

### `viewModelClassName`

- 类型：`string`
- 默认值：`"ViewModel"`

该规则会在组件中查找对应的类名称。当项目使用不同的命名规范时，例如使用`PageState`作为类名称时，就可以使用此选项。

### `viewModelStoreClassName`

- 类型：`string`
- 默认值：`"ViewModelStore"`

ViewModel 必须继承的基类名称，或者是一个以`ViewModel`结尾的中间基类。

### `bannedApis`

- 类型：`string[]`
- 默认值：上文的列表

指定 ViewModel 中禁用的 API。此规则检测直接调用和 `.required(...)` 用法，不解析带命名空间前缀的调用。

## 何时启用

当项目采用`@rdlabo/ionic-angular-kit`或类似架构来实现 ViewModel 模式时，应启用此规则。该规则与 [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)规则协同工作，确保组件状态为只读，而 ViewModel 状态则可以为写入。

## 另请参阅

- [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)
- [`@rdlabo/rules/no-component-method-except-lifecycle`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-method-except-lifecycle)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/require-viewmodel.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/require-viewmodel.ts)
