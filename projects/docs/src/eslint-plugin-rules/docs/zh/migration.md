---
title: "迁移"
sourceRevision: "71a4e692cc24f3ed5efe621a086bd0c001f9c48009ea753ad50dd6d60dd5297f"
---
# 迁移指南

## 从 22.0 迁移至 22.1

在版本 22.1 中，支持了在推荐配置中使用`require-ion-error-text`这一功能。默认情况下，该规则仅适用于那些支持`errorText`属性的六个 Ionic 控件，这些控件在绑定 Angular 的 Signal Forms 时，需要使用 `[formField]` 进行标识。只要有一个非空的静态`errorText`属性，或者有一个通过属性绑定的`[errorText]`属性，那么该规则就成立。

使用 `@rdlabo/ionic-angular-kit/forms` 中的 `KitIonicFormField` 的应用，可以在每次导入 Angular 的 `FormField` 组件以及该库提供的适配器后，选择启用基于适配器的代码检查功能。

```js
{
  files: ['**/*.html'],
  rules: {
    '@rdlabo/rules/require-ion-error-text': ['error', { formFieldProvidesErrorText: true }],
  },
}
```

仅当应用需要在那些未绑定 `[formField]` 属性的支持性控件上显示错误提示时，才设置 `checkAll: true`；而其他选项则默认处于禁用状态。`ignoreReadonly: true` 这一选项仅在与 `checkAll` 一起使用时才生效，且仅适用于 `ion-input` 和 `ion-textarea` 组件中的 `readonly` 属性。至于动态绑定的 `[readonly]` 属性，仍然会被保持启用状态。

## 从 21.x 迁移至 22.x

版本 22 适用于使用 Angular 21 和 22 以及 Ionic Framework 9 的应用。而使用 Ionic 8 的应用则仍需继续使用该插件的版本 21。

### 依赖项

首先应用您的更改，然后从应用根目录运行 Ionic 官方提供的 [`@ionic/migrate`](https://www.npmjs.com/package/@ionic/migrate)工具。

```sh
npx @ionic/migrate --dry-run
npx @ionic/migrate
```

该迁移工具能够检测已安装的 Ionic 框架，同时更新`@ionic/angular`和`@ionic/core`模块。它会应用从 V8 到 V9 的安全升级内容，并列出那些需要手动处理的变更项。在继续之前，请先审查并测试这些变更。该插件版本 22 支持使用 Angular 框架，并且兼容 Angular ESLint 21 到 22 版本。

### Ionic Angular 导入

请将已删除的`deny-import-from-ionic-module`规则替换为`prefer-ionic-standalone`规则。

```diff
- '@rdlabo/rules/deny-import-from-ionic-module': 'error'
+ '@rdlabo/rules/prefer-ionic-standalone': 'error'
```

对于 Angular 应用，官方迁移工具将现有 NgModule 的导入路径从 `@ionic/angular` 改为 `@ionic/angular/lazy`，并将独立组件的导入路径从 `@ionic/angular/standalone` 改为包的根路径。这样在升级框架时可以保留应用现有的架构。

例如，该迁移工具能够自动执行这种安全的独立导入操作，并对其进行必要的重写处理。

```diff
- import { IonButton } from '@ionic/angular/standalone';
+ import { IonButton } from '@ionic/angular';
```

该插件仅适用于 Ionic 9 独立应用。官方迁移工具在报告时会指出存在`IonicModule`组件无法自动修复的问题，因为将 NgModule 应用转换为独立形式需要做出一些架构上的调整。运行该插件后，请完成 Angular 独立化的迁移工作，并从包的根目录中导入 Ionic 组件。请不要直接替换`@ionic/angular/lazy`的路径：首先需要将每个使用`IonicModule`的模块转换为独立模块，然后再用相应的 Ionic 组件替换 IonicModule。

新规则不再允许使用基于 NgModule 的`@ionic/angular/lazy`入口点以及`IonicModule`。现在需要改用`provideIonicAngular()`函数来提供 Angular 的组件支持，并直接导入独立的 Ionic 组件。

```diff
- platformBrowserDynamic().bootstrapModule(AppModule);
+ bootstrapApplication(AppComponent, {
+   providers: [provideIonicAngular(config)],
+ });
```

从 `@ionic/angular` 导入 `provideIonicAngular`。先完成从 Angular NgModule 到 standalone 的迁移，再移除 `IonicModule`。在 NgModule 内，单行自动修复无法安全地完成替换。

### 推荐的预设列表结构

第 22 版的推荐预设还启用了 `require-ion-item-group`。因此，已有的 Ionic 模板可能出现新的错误：`ion-list` 中的 `ion-item` 必须由 `ion-item-group`、`ion-reorder-group`、`ion-radio-group` 或位于 `ion-accordion-group` 中的 `ion-accordion` 包裹。

该规则仅适用于那些能够确定预期分组边界的情况。不可重复使用的或含义模糊的模板会被直接报告，而无需进行任何修改。包装组件会通过其自身的模板来进行检查，因此，如果一个自定义元素能够渲染出有效的分组列表，那么它就不会被当作普通的`ion-item`来处理。关于支持的结构形式以及相关的限制条件，请参考[`require-ion-item-group`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-ion-item-group)。

### 布尔值自动修复

Ionic 9 将 `ion-input` 和 `ion-searchbar` 中的 `autocorrect` 属性值从 `'on' | 'off'` 改为 `boolean` 类型。此外，`ionic-attr-type-check` 规则现在能够正确处理那些原本为字符串形式的属性值了。

```diff
- <ion-input autocorrect="off"></ion-input>
+ <ion-input [autocorrect]="false"></ion-input>
```

官方的 Ionic 迁移工具能够自动处理从 v8 到 v9 的升级过程。这一规则仍然适用于检测迁移后出现的旧值或新引入的字符串值。该工具能够读取 Ionic 9 中的组件类型，因此也会跟随其他属性类型以及这些定义所规定的其他变化而进行更新。在提交代码之前，请使用`--fix`参数运行 ESLint，检查模板中的更改，然后执行 Angular 的构建和测试操作。
