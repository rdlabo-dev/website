---
title: "迁移"
sourceRevision: "8f924038c0f47c377f5128cccef98553d2b3b58b7610939139e05e7616353501"
---
# 迁移指南

## 升级图标初始化程序

本节适用于从 3.0.1 或更低版本升级到包含 `initializeIonicons` 功能的版本。

旧版本会为整个 Ionicons 目录生成一个命名空间导入文件。

```ts
import { addIcons } from "ionicons";
import * as allIcons from "ionicons/icons";
import * as useIcons from "./use-icons";

addIcons(environment.production ? useIcons : allIcons);
```

尽管在生产分支中运行时选择了`useIcons`，但命名空间导入仍然可以在优化的应用包中保留完整的目录。该包现在提供了一个浏览器运行时环境，可以动态调整生产依赖关系图。

首先更新软件包，然后在交互式终端中运行收集器：

```bash
npm install --save-dev @rdlabo/ionic-angular-collect-icons@latest
npx @rdlabo/ionic-angular-collect-icons
```

构建环境必须安装开发依赖项，因为生成的应用代码在编译时会导入浏览器运行时。然后，该运行时会被打包到应用输出中。

当检测到这个生成的初始化器时，命令行界面会询问是否进行迁移。默认情况下会选择**是**。选择**否**则会使初始化器保持不变，并继续正常的图标收集操作。

要先预览源码差异，请选择 **No**，然后运行：

```bash
npx @rdlabo/ionic-angular-collect-icons --migrate true --dry-run true
```

在持续集成或其他非交互环境中，需要显式使用 `--migrate true` 来批准迁移操作。如果没有使用该标志，初始化器将保持不变。批准后生成的代码如下：

```ts
import { initializeIonicons } from "@rdlabo/ionic-angular-collect-icons/runtime";
import * as useIcons from "./use-icons";

void initializeIonicons(useIcons);
```

`initializeIonicons` 会同步注册收集到的图标。Angular 的`isDevMode()`方法会在开发阶段从隔离的延迟包中加载完整的图标目录。在生产环境中，无需下载该目录包即可开始使用图标。

已确认的迁移仅重写了由旧版本生成的三元式初始化器：

```ts
addIcons(environment.production ? useIcons : allIcons);
```

导入绑定也必须与已知的生成结构相匹配。自定义应用代码中使用的其他 `addIcons(...)` 调用和导入也会被保留。迁移工具能够识别传统的裸生成路径，如 `"use-icons"`，以及其规范的相对形式 `"./use-icons"`，并在迁移后将规范形式写入文件。当明确请求 `--migrate true` 时，只有当 `useIcons` 是配置生成的图标文件的命名空间导入时，传统的 `addIcons(useIcons)` 形式也会被升级。如果初始化器被自定义了，请手动应用导入和调用替换，并将自定义注册项单独保存。

在保持生产包树可剔除的情况下，要回滚运行时集成，请更换其导入语句并调用以下代码：

```ts
import { addIcons } from "ionicons";
import * as useIcons from "./use-icons";

addIcons(useIcons);
```

此回滚操作在开发过程中并未完整记录整个目录。请不要恢复旧的`allIcons`命名空间导入，因为这是导致生产包回滚问题的根源。

迁移完成后，运行消费应用的测试，并生成优化后的生产版本。捆绑统计信息应仅包含 `use-icons.ts` 中导出的图标。完整的 Ionicons 图标集可能会作为一个单独的懒加载块出现，但生产环境在启动过程中不应下载该图标集。

## 迁移至 Ionic Angular 9

此版本针对 Ionic Angular 9，并遵循[Ionic Framework 9 的破坏性变更](https://github.com/ionic-team/ionic-framework/blob/main/BREAKING.md#version-9x)。

### 要求

- Ionic Angular 9 或更高版本
- Angular 18 或更高版本
- 原生应用需要 Capacitor 7 或更高版本
- TypeScript 5.4 或更高版本
- Ionicons 8 或更高版本
- Node.js 22 或更高版本

### 运行官方迁移工具

Ionic 建议使用其官方迁移工具。请先提交应用当前的更改：迁移工具会直接编辑文件，并且需要保持 Git 工作树处于干净状态，这样提交的更改才能用于审查或撤销。

在 Ionic 应用根目录运行：

```bash
npx @ionic/migrate
```

迁移工具能够检测已安装的 Ionic 主要版本，更新依赖项，应用安全的自动修复，格式化已更改的文件，重新安装依赖项，并打印出需要手动审查的变更清单。

如果只想预览迁移结果，不写入文件，请运行：

```bash
npx @ionic/migrate --dry-run
```

在正式迁移完成后，请更新此收集器，并确认生成的依赖版本符合上述要求。

```bash
npm install --save-dev @rdlabo/ionic-angular-collect-icons@latest
```

其余部分解释了在生成的差异报告和迁移工具的人工审核检查清单中需要验证的、与 Ionic Angular 9 相关的关键变更。

### 完成向独立组件的迁移

Ionic 9 从 `@ionic/angular` 导出独立的 Angular 组件。请替换 Ionic 8 的独立入口点：

```diff
- import { IonApp, IonIcon, provideIonicAngular } from '@ionic/angular/standalone';
+ import { IonApp, IonIcon, provideIonicAngular } from '@ionic/angular';
```

官方迁移工具可能会将 NgModule 导入项移动到 `@ionic/angular/lazy` 中，以在框架升级过程中保持应用的架构不变。请将此视为一个中间状态，而不是永久性的目标。先完成 Angular 的单独迁移，然后再从 `@ionic/angular` 导入每个 Ionic 组件。在 NgModule 消费者被转换之前，不要机械地重写 `/lazy` 导入项。

### 完成独立组件迁移后替换 `IonicModule`

在 Ionic 9 中，`IonicModule` 已被弃用，但移除它需要应用级别的架构变更。需要将应用转换为独立的引导模块，将 Ionic 配置迁移到 `provideIonicAngular()`，并导入每个消费者使用的独立 Ionic 组件。

```diff
- platformBrowserDynamic().bootstrapModule(AppModule);
+ bootstrapApplication(AppComponent, {
+   providers: [provideIonicAngular(config)],
+ });
```

从`@ionic/angular`中导入`provideIonicAngular`。不要在同一 NgModule 内用一行代码替换`IonicModule.forRoot()`；请先完成从 NgModule 到独立版本的迁移。

### 使用支持 exports 的模块解析方式

Ionic 9 通过`exports`来发布包子路径。应用应使用 Angular 默认的捆绑器解析方式。

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2022"
  }
}
```

替换含 `~` 的 webpack 风格 CSS 导入：

```diff
- @import '~@ionic/angular/css/core.css';
+ @import '@ionic/angular/css/core.css';
```

### 运行图标收集器

如果应用尚未执行，请初始化生成的图标注册操作：

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

请按照[使用指南](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage)中的描述，在生产构建之前继续运行收集器。

### 检查 Ionic 9 的其他变更

该收集器在 Angular 模板中发现了 `ion-icon` 的使用，并更新了自己的图标注册文件。它不依赖于 Ionic 组件的行为或内部 DOM，因此那些与 Ionic 9 相关的更改不需要对收集器进行特定的代码修改。使用该收集器的应用仍需查看官方的迁移说明，特别是关于新的浏览器和移动平台的最低要求以及这些更改的内容。

- 原生应用需要 Capacitor 7+ 和 iOS 16+。
- 支持的桌面浏览器包括 Chrome 89 及以上版本、Safari 16 及以上版本、Edge 89 及以上版本以及 Firefox 75 及以上版本。
- `ion-input`和`ion-searchbar`现在使用了布尔类型的`autocorrect`属性。
- 旧版选择器组件和 `PickerController` 已移除。
- Sheet 模态框的拖动手柄现在默认使用 `handleBehavior="cycle"`。
- `ion-nav` 不再与 `ion-router` 集成。
- `ion-select` 仅在值发生变化时发出 `ionChange`。
- input、select 和 textarea 的内部 DOM 结构及样式钩子均已变更。
- Angular 21 应用默认使用无 Zone 变更检测。

迁移完成后，运行应用的 lint、测试和生产构建命令，并可视化验证任何自定义的 Ionic 组件样式。
