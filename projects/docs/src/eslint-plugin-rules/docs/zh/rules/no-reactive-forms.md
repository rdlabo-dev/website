---
title: "no-reactive-forms"
sourceRevision: "cfcf373aa24fcbb427525bd1e3ee2e765ce568a77b0577dddff91eb9df8d6b75"
---
# @rdlabo/rules/no-reactive-forms

> 禁止使用 Angular Reactive Forms，改用 Signal Forms。

这条规则有助于将使用 Angular Reactive Forms 的方式转换为使用`@angular/forms/signals`模块。Reactive Forms 要求`FormControl`和`FormGroup`具有可变的状态，而这些状态通常需要在不同的组件和服务之间共享，这就使得追踪状态变化的来源变得困难。而 Signal Forms 则将表单状态存储在 Signals 中，因此依赖关系图更加明确，并且默认情况下具有响应式特性。

在项目正在采用 Signal Forms 时，如果想要避免引入新的 Reactive Forms 代码，可以使用这条规则。

## 规则详情

此规则报告以下三种模式：

1. **从 `@angular/forms` 按名称导入 Reactive Forms API。** 导入以下任何名称都会被报告：

   `AbstractControl`, `FormArray`, `FormArrayName`, `FormBuilder`, `FormControl`, `FormControlDirective`, `FormControlName`, `FormGroup`, `FormGroupDirective`, `FormGroupName`, `FormRecord`, `NonNullableFormBuilder`, `ReactiveFormsModule`, `UntypedFormArray`, `UntypedFormBuilder`, `UntypedFormControl`, `UntypedFormGroup`, `Validators`.

2. **从 `@angular/forms` 进行命名空间或默认导入。** `import * as forms from '@angular/forms'` 和 `import forms from '@angular/forms'` 可以绕过具名 API 检查，因此都会被报告。

3. **Reactive Forms 模板绑定。** Angular 模板中使用以下绑定时会被报告：`formControl`、`formControlName`、`formGroup`、`formGroupName`、`formArrayName`。

`FormsModule`和`ngModel`被特意置于本规则的适用范围之外。可以使用[`@rdlabo/rules/no-template-driven-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-template-driven-forms)来限制它们的使用。

## 示例

### 错误示例

```ts
// TypeScript：导入 Reactive Forms API
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import * as forms from '@angular/forms';
const control = new forms.FormControl('');
```

```html
<!-- 模板：Reactive Forms 绑定 -->
<form [formGroup]="userForm">
  <input formControlName="name" />
</form>
```

### 正确示例

```ts
import { signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';

const userModel = signal({ name: '' });
const userForm = form(userModel, (path) => {
  required(path.name);
});
```

```html
<!-- 模板：Signal Forms 字段绑定 -->
<input [formField]="userForm.name" />
```

## 选项

本规则没有选项。

## 何时启用

在采用了 Signal Forms 的 Angular 项目中，或者在正在从 Reactive Forms 转向其他表单技术的项目中，应该启用这条规则。可以与安全配置`@rdlabo/rules/no-template-driven-forms`一起使用，以涵盖两种形式的表单处理需求。

## 另请参阅

- [`@rdlabo/rules/no-template-driven-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-template-driven-forms)
- [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-reactive-forms.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-reactive-forms.ts)
