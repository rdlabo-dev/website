---
title: "配置"
sourceRevision: "f7f31f4747241ff36301410ddd81e4f795d39e75e78b699024278977d1e720cd"
---
# 配置

使用 Angular 和 Ionic 的包根目录，或者对于与框架无关的代码，使用 `/typescript` 目录。首先设置项目环境，然后仅启用您需要的策略。有关预设覆盖信息，请参阅[规则目录](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules)；关于升级操作，请参阅[迁移指南](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration)。

## Angular 与 Ionic

插件 22 支持 Angular 以及 Angular ESLint 21–22 版本，并适用于 Ionic Framework 9。在从插件 21 升级时，请先阅读[迁移指南](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration)，然后再启用更新后的推荐预设。

注册该插件，在顶层配置中应用其推荐配置，然后为你的项目添加标准的 Angular 和 TypeScript 配置。

```js
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const rdlabo = require('@rdlabo/eslint-plugin-rules');

module.exports = tseslint.config(
  {
    plugins: { '@rdlabo/rules': rdlabo },
  },
  ...rdlabo.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended, ...tseslint.configs.stylistic, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
);
```

不要将`rdlabo.configs.recommended`放在具有范围的`extends`中。`typescript-eslint`配置辅助工具会替换预设内部的`files`选择器，从而可以对模板执行仅针对 TypeScript 的规则。

### Angular 和 Ionic 推荐预设的检查范围

该预设为 TypeScript 启用常用的 Signal、组件边界、生命周期、浮层、只读属性和 try 块规则。HTML 配置会检查 Ionic 属性、禁用的浮层元素、重复触发的操作、验证控件的错误文本，以及列表项分组。

TypeScript 预设包含`prefer-ionic-standalone`选项，该选项需要导入 Ionic 9 的根模块，并拒绝使用`IonicModule`和基于 NgModule 的延迟导入。

`deny-constructor-di`已过时，不在预设选项中。建议采用 Angular 的`inject()`方法进行迁移。

## 与框架无关的 TypeScript

若要在不使用 Angular 或 Ionic 的情况下选择单个规则，可以使用 `eslint.config.mjs` 并结合类型检查。请安装下文中的 Workers 部分列出的相同配置依赖项，并确保经过类型检查的 TypeScript 文件属于项目的 `tsconfig.json`。

```js
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

export default tseslint.config({
  files: ['**/*.ts'],
  extends: [...tseslint.configs.recommendedTypeChecked],
  languageOptions: {
    parserOptions: { projectService: true, tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) },
  },
  plugins: { '@rdlabo/rules': rdlabo },
  rules: {
    '@rdlabo/rules/deny-soft-private-modifier': 'error',
    '@rdlabo/rules/restrict-try-block': [
      'error',
      {
        allowPromise: false,
        allowPromiseResolve: true,
        allowRxjs: false,
        allowInSignal: false,
        maxLines: 3,
      },
    ],
  },
});
```

在 `restrict-try-block` 中，为了完成 Promise 和 RxJS 的检查，需要进行类型检查。

## Cloudflare Workers

与框架无关的 `/typescript` 入口提供两套可单独启用的预设。Angular 的 `recommended` 预设不包含这两套预设，两者也互不包含。

| 预设                         | 规则与选项                                                                                                                   |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `workers/recommended`          | `restrict-try-block`，参数 `{ allowPromise: false, allowPromiseResolve: true, allowRxjs: false, allowInSignal: false, maxLines: 3 }` |
| `workers-timezone/recommended` | `no-implicit-timezone` 和 `initialize-timezone-at-module-scope`（均为 `error`）                                                     |

可以单独启用预设，也可以同时启用两者。在 `**/*.ts` 文件中设置 `typescript-eslint` 配置，这样处理 `eslint.config.mjs` 的工具就不会询问 `projectService` 是否有包含该文件的 TypeScript 项目。

```js
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

const tsconfigRootDir = dirname(fileURLToPath(import.meta.url));

export default tseslint.config(
  eslint.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir },
    },
    plugins: { '@rdlabo/rules': rdlabo },
  },
  ...rdlabo.configs['workers/recommended'],
  ...rdlabo.configs['workers-timezone/recommended'],
);
```

安装上述配置用到的依赖项：

```sh
npm install --save-dev eslint @eslint/js typescript typescript-eslint @rdlabo/eslint-plugin-rules
```

`no-implicit-timezone` 需要显式类型检查。`initialize-timezone-at-module-scope` 是语法上的可选项：文件可以省略初始化操作，如果进行了初始化，则文件中最多只能有一个允许使用的时区——不是整个应用范围内的单一时区，也不是每个模块都必须调用的操作。

时区预设是[`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme)的配套功能；这两个包在运行时并不相互依赖。它只报告静态可识别的操作，而不是每一个动态时区值。关于具体的覆盖范围和限制，请参阅[no-implicit-timezone](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-implicit-timezone)和[initialize-timezone-at-module-scope](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/initialize-timezone-at-module-scope)。

Workers 的预设中并未包含时区预设，因此一般的 Workers 政策更新并不会自动启用日期政策。
