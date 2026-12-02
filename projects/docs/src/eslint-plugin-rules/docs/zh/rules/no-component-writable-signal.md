---
title: "no-component-writable-signal"
sourceRevision: "2357b493290fdb744be853e0c02e37b0396b5ef743513ffb685fdeaf737cccc7"
---
# @rdlabo/rules/no-component-writable-signal

> 将可写入的组件状态保存在 ViewModel 中，不过那些通过 Angular 的 Signal Forms 的`form()`方法传递过来的模型数据则除外。

此规则明确划分 Angular 组件与 ViewModel 的职责。组件向模板提供只读的派生状态，可写状态则保存在 ViewModel 中，以便集中管理和测试。组件中只允许一种可写 Signal，即直接作为模型传给 Signal Forms 的 `form()` 的 Signal。

## 规则详情

此规则检查由 `@Component` 装饰的类，报告使用 `@angular/core` 中的 `signal()` 或 `linkedSignal()` 初始化的类属性。如果同一个属性直接作为 `@angular/forms/signals` 中 `form()` 的第一个参数，则不报告。

- `computed()`和`effect()`仍然是组件的职责范围，不会被报告出来。
- 非组件类将被忽略。
- 来自`@angular/core`和`@angular/forms/signals`的别名引用以及命名空间引用都是被认可的。
- 同名的地方辅助工具会被忽略，因为该规则旨在验证导入来源的有效性。

Signal Forms 的这项例外只适用于组件属性的初始化表达式，例如 `readonly pageForm = form(this.model)`。如果在方法内部将 Signal 传给 `form()`，则不符合例外条件，规则仍会报告这个可写的 Signal 属性。

## 示例

### 错误示例

```ts
import { Component, signal } from '@angular/core';

@Component({ template: '' })
class Page {
  readonly isLoading = signal(false); // 会被规则报告：请移至 ViewModel
}
```

```ts
import { Component, signal } from '@angular/core';
import { form } from '@angular/forms/signals';

@Component({ template: '' })
class Page {
  readonly model = signal({ name: '' });
  readonly loading = signal(false); // 会被规则报告
  readonly pageForm = form(this.model);
}
```

### 正确示例

```ts
import { Component, computed } from '@angular/core';
import { form } from '@angular/forms/signals';
import { PageViewModel } from './page.viewmodel';

@Component({ template: '' })
class Page {
  private readonly vm = new PageViewModel(this);
  readonly isLoading = this.vm.isLoading; // ViewModel 状态的只读视图
  readonly model = this.vm.model;
  readonly pageForm = form(this.model);
  readonly title = computed(() => this.model().name);
}
```

```ts
import { Component, signal as writable } from '@angular/core';
import { form as signalForm } from '@angular/forms/signals';

@Component({ template: '' })
class Page {
  readonly data = writable({ name: '' });
  readonly pageForm = signalForm(this.data); // data 是 Signal Forms 模型
}
```

## 选项

本规则没有选项。

## 何时启用

当某个项目使用 ViewModel 模式时，启用此规则。通过使用`@rdlabo/rules/require-viewmodel`，可以确保组件属性只能是只读视图，从而防止组件直接修改状态。

## 另请参阅

- [`@rdlabo/rules/require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)
- [`@rdlabo/rules/no-reactive-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-reactive-forms)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-component-writable-signal.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-component-writable-signal.ts)
