---
title: "初始化"
sourceRevision: "37ba1da1d28d1ac57abe2bf5a8227ee2f8f3b80eae8af0f65cd11f35881481fc"
---
在[安装](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/readme#installation)之后使用 `addIcons`。另请参阅[用法](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage)。

构建环境必须安装开发依赖项：生成的代码会导入该包的运行时组件，这些组件被集成到应用中。

### 自动配置

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

请期待在 `main.ts` 或 `app.config.ts` 中看到 `src/use-icons.ts` 以及 `addIcons` 的注册。

### 手动配置

#### 1. 运行 CLI

```bash
npx @rdlabo/ionic-angular-collect-icons
```

此操作会生成 `src/use-icons.ts`。

#### 2. 在 `main.ts`（或 `app.config.ts`）中导入生成的文件

```diff
+ import { initializeIonicons } from '@rdlabo/ionic-angular-collect-icons/runtime';
+ import * as useIcons from './use-icons';

  if (environment.production) {
    enableProdMode();
  }

+  void initializeIonicons(useIcons);
```

`initializeIonicons` 会同步注册收集到的图标。然后，Angular 的`isDevMode()`方法会从隔离的延迟包中启用整个目录，从而在开发过程中无需下载该目录包即可开始生产环境。

当交互式收集器运行检测到旧版本中使用的三元初始化器时，它会询问是否进行迁移。默认答案是**是**。选择**否**则会使初始化器保持不变。现有的自定义`addIcons(...)`调用也会保持不变。有关预览、非交互式以及匹配细节，请参见[迁移](./migration.md#upgrade-the-icon-initializer)。

#### 3. 移除类构造函数中其他对 `addIcons` 的调用

```diff
  @Component(/* ... */)
  export class ExampleComponent {
    constructor() {
-     addIcons(useIcons);
    }
  }
```
