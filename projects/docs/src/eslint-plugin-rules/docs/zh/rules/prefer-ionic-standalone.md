---
title: "prefer-ionic-standalone"
sourceRevision: "8b3b82fe714e620b65d64a5fdcdaf20773d4b8ba55aee5e2f50e037fc23005ff"
---
# @rdlabo/rules/prefer-ionic-standalone

> 建议使用 Ionic 9 独立的 API，并禁止使用 IonicModule 以及基于 NgModule 的入口点。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。
> - ✒️ 在[命令行](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems)中使用`--fix`选项可以自动解决该规则所报告的一些问题。

Ionic 9 从 `@ionic/angular` 导出 Angular 独立组件。为确保应用使用此 API，此规则禁止使用已废弃的 `@ionic/angular/standalone` 入口、基于 NgModule 的 `@ionic/angular/lazy` 入口以及 `IonicModule` 本身。

## 规则详情

该规则会检查导入的模块、名为“re-exports”的模块、所有与出口相关的声明，以及通过命名空间导入方式获得的`IonicModule`访问权限。命名空间的访问是通过作用域来确定的，因此，如果存在同名的中阴影变量，则不会被报告。

## 示例

### 错误示例

```ts
import { IonButton } from '@ionic/angular/standalone';
import { IonInput } from '@ionic/angular/lazy';
import { IonicModule } from '@ionic/angular';
```

### 正确示例

```ts
import { IonButton, IonInput, ModalController, provideIonicAngular } from '@ionic/angular';
```

来自 `/standalone` 和 `/lazy` 的命名导入和命名导出会被自动适配到 `@ionic/angular` 框架中，同时保留原有的引号格式。而那些具有副作用的导入、命名空间导入，以及 `export *` 声明则会被直接报告，因为修改它们的入口点可能会改变程序的运行行为。至于 `IonicModule`，其替换方式也需要进行修复，因为替换 `IonicModule.forRoot()` 以及 NgModule 元数据需要对整个应用进行相关调整。

## 选项

此规则没有可选的参数。请在 ESLint 配置中将其严重性设置为`warn`或`error`。

## 何时启用

Ionic 9 Angular 应用改用独立引导后即可启用此规则。对于使用 NgModule 的应用，请先完成迁移再启用，因为该规则始终禁止 `@ionic/angular/lazy` 和 `IonicModule`。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/prefer-ionic-standalone.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/prefer-ionic-standalone.ts)
