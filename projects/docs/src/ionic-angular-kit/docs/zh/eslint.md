---
title: "使用 ESLint 检查 Kit 集成"
sourceRevision: "9c53bb3945b16d41d6a229b13c9ebd026478c74e33cf090409f9b1771b91adbf"
---
在 Ionic Angular 应用不断发展过程中，请保持模态窗口的启动方式、异步操作的处理方式以及表单错误的显示方式保持一致。`@rdlabo/eslint-plugin-rules`可以帮助检查与`@rdlabo/ionic-angular-kit`兼容的调用模式。

## 启用需要的检查

对于已配置 Angular / Angular ESLint 21–22 的 Ionic Angular 9 应用：

```sh
npm install --save-dev @rdlabo/eslint-plugin-rules@22
```

将这些配置项合并到`eslint.config.mjs`文件中，同时保留现有的检查规则。这些规则包含了四项针对特定问题的处理方案；请选择那些与您应用中的 Kit 功能相关的规则。

```js
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules';

export default tseslint.config(
  {
    files: ['**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    processor: angular.processInlineTemplates,
    plugins: { '@rdlabo/rules': rdlabo },
    rules: {
      '@rdlabo/rules/deny-overlay-create': 'error',
      '@rdlabo/rules/prefer-modal-launcher': 'error',
    },
  },
  {
    files: ['**/*.html'],
    languageOptions: { parser: angular.templateParser },
    plugins: { '@rdlabo/rules': rdlabo },
    rules: {
      '@rdlabo/rules/prefer-disable-handler': 'error',
      '@rdlabo/rules/require-ion-error-text': 'error',
    },
  },
);
```

这些规则也包含在`rdlabo.configs.recommended`文件中。

## 在启动器中创建模态框

`deny-overlay-create` 会报告那些在 `ModalController` 和 `PopoverController` 中执行的 `.create()` 方法。而 `prefer-modal-launcher` 则会确保 `presentModal` 方法的调用都发生在 `launch*` 相关函数中。

通过[覆盖设置](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/storage-overlays)中的`overlay`和`DetailPage`功能，可以得到如下报告：

```ts
export const openDetail = () => overlay.presentModal(DetailPage);
```

使用启动器：

```ts
export const launchDetail = () => overlay.presentModal(DetailPage);
```

## 封装异步操作

`prefer-disable-handler` 会报告未包装的操作：

```html
<ion-button type="button" (click)="vm.refresh()">Refresh</ion-button>
```

在您的组件或 ViewModel 中启用 Kit 的`disableHandler`辅助函数，然后传递相应的事件信息以及异步操作的相关数据。

```ts
import { disableHandler } from '@rdlabo/ionic-angular-kit';

// 在组件或 ViewModel 中：
readonly disableHandler = disableHandler;
```

```html
<ion-button type="button" (click)="vm.disableHandler($event, vm.refresh())">Refresh</ion-button>
```

此规则检查包装方法的调用，不验证异步操作本身的行为。使用 `ion-button type="submit"` 提交表单，并在表单的 `(submit)` 中处理提交操作。

## 选择匹配的 Signal Forms 适配器

默认情况下，对于包含 `[formField]` 标记的 Ionic 控件来说，`require-ion-error-text` 需要提供一个错误文本的来源。

对于使用[Kit Signal Forms](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms)的 Angular 22 应用，需要在每个相关的组件中导入`FormField`和`KitIonicFormField`，并安装`provideKitIonicSignalForms()`模块。然后，在 HTML 配置中的`rules`字段中覆盖此模块的相关配置。

```js
'@rdlabo/rules/require-ion-error-text': [
  'error',
  { formFieldProvidesErrorText: true },
],
```

该选项表明，适配器负责提供错误信息；ESLint 不会验证适配器的导入语句或提供方法。

## 使用 ViewModel 时添加相应规则

如果您的应用采用了`ViewModelStore`架构，请添加[require-viewmodel](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)和[no-component-writable-signal](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)模块。将这些模块与您的应用的 ViewModel 结构进行配置关联；`ViewModelStore`并非 Kit 框架的导出功能。

## 在 CI 中运行检查

安装完所有依赖后，可以在本地以及持续集成环境中进行测试运行。

```sh
npx eslint 'src/**/*.{ts,html}' --max-warnings 0
```

请调整应用的源路径配置。关于完整的推荐规则，请参考[ESLint 配置说明](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration)；其他相关规范则可以在[规则选项说明](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules)中找到。
