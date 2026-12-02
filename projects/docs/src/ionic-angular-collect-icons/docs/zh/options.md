---
title: "CLI 选项"
sourceRevision: "0c0e667cecb8e0467b291af34c978f30c68aa4b4087ef9de80a100788cb54a13"
---
`npx @rdlabo/ionic-angular-collect-icons` 支持以下选项。选项汇总表见 [CLI API](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/api)。

### --dry-run [boolean]

设为 `true` 可预览更改，不会写入文件。默认值为 `false`。

```bash
npx @rdlabo/ionic-angular-collect-icons --dry-run true
```

### --interactive [boolean]

设为 `true` 后，可按提示逐项设置 CLI 选项。配合模拟运行可以预览结果。默认值为 `false`。

```bash
npx @rdlabo/ionic-angular-collect-icons --interactive true
```

### --initialize [boolean]

如果您希望自动初始化图标注册，可以使用 `--initialize` 标志。默认值为 `false`。命令行工具会添加以下代码：

```diff
+ import { initializeIonicons } from '@rdlabo/ionic-angular-collect-icons/runtime';
+ import * as useIcons from './use-icons';

  if (environment.production) {
    enableProdMode();
  }

+  void initializeIonicons(useIcons);
```

命令行界面会在包含 `enableProdMode()` 的文件中添加行。当然，也可以手动设置。

`--initialize` 仅在将初始化器添加到尚未拥有初始化器的项目时才需要。对现有初始化器的迁移则需要单独的确认。

然后移除类构造函数中其他对 `addIcons` 的调用。

```diff
  @Component(/* ... */)
  export class ExampleComponent {
    constructor() {
-     addIcons(useIcons);
    }
  }
```

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

### --migrate [boolean]

在交互式终端中，收集器在应用每个识别到的源迁移之前会进行询问。默认情况下会选择**是**；选择**否**则会使该迁移的目标保持不变。

使用此选项进行明确回答，例如在持续集成环境或其他非交互式环境中：

```bash
npx @rdlabo/ionic-angular-collect-icons --migrate true
```

预览生成的差异，不写入文件：

```bash
npx @rdlabo/ionic-angular-collect-icons --migrate true --dry-run true
```

该选项默认是未设置的，因此交互式运行可以请求确认。

### --project-path [string]

如果您想指定项目的路径，可以使用 `--project-path` 标志。默认情况下，路径是当前目录。

```bash
npx @rdlabo/ionic-angular-collect-icons --project-path /path/to/project
```

扫描目标是指定路径下的 `src` 目录。

- 项目路径 + `src/**/*.ts`
- 项目路径 + `src/**/*.html`

### --icon-path [string]

默认在项目目录下生成 `src/use-icons.ts`。如需指定文件名，可使用 `--icon-path` 参数。

```bash
npx @rdlabo/ionic-angular-collect-icons  --icon-path src/other-use-icons.ts
```
