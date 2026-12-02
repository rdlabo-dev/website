---
title: "使用 ESLint 发现时区问题"
sourceRevision: "2dae856cd947f479ad8f712fd2d54aa3d17bcf4a37e7ffe431835fa4c0a0145e"
---
将新的 Cloudflare Workers 代码保持在同一时区策略下。将 `@rdlabo/workers-timezone` 与 `@rdlabo/eslint-plugin-rules` 结合使用，以捕获本地主机上的 `Date` / `Intl` 操作以及请求级别的初始化问题。

要查看这两个包的可运行演示，请访问[尝试转换和检查语法](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart)。

## 启用配套的规则预设

此示例使用 Node.js 24。在使用 `@rdlabo/workers-timezone` 的应用中，需安装相关的 lint 依赖项：

```sh
npm install --save-dev eslint@10 @eslint/js@10 typescript@6 typescript-eslint@8 @rdlabo/eslint-plugin-rules@22
```

在 `eslint.config.mjs` 中添加时区预设和类型检查功能。你需要进行类型检查的 TypeScript 文件必须包含在应用的 `tsconfig.json` 文件中。

```js
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

export default tseslint.config(
  eslint.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: dirname(fileURLToPath(import.meta.url)),
      },
    },
    plugins: { '@rdlabo/rules': rdlabo },
  },
  ...rdlabo.configs['workers-timezone/recommended'],
);
```

在合并此设置时，请保留现有的配置项。`workers/recommended` 独立预设不会启用时区检查。

## 检测使用宿主本地时区的日期

此写法读取的是宿主环境的日历日期，而非应用指定时区的日期：

```ts
const instant = new Date('2026-01-01T15:00:00Z');
console.log(instant.getDate());
```

使用本库选择计算日历日期所用的时区：

```ts
import { toLocalDate } from '@rdlabo/workers-timezone';

const instant = new Date('2026-01-01T15:00:00Z');
console.log(toLocalDate(instant, 'Asia/Tokyo'));
// 2026-01-02
```

`no-implicit-timezone` 也支持在没有明确指定 `timeZone` 的情况下使用 `Intl` 格式化函数。对于基于时刻的操作，仍然可以使用 UTC 方法和 `toISOString()` 方法。

## 在请求处理之外完成初始化

下列写法会触发 `initialize-timezone-at-module-scope`：

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

export function handleRequest() {
  initializeTimezone({ timeZone: 'Asia/Tokyo' });
}
```

请改为在模块求值时初始化：

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

initializeTimezone({ timeZone: 'Asia/Tokyo' });
```

对于用户的时区，需要提供一个明确的参数来进行转换。初始化规则会检查每个文件；它不会在整个应用中强制执行统一的初始化。

## 在 CI 中运行检查

安装依赖项后运行：

```sh
npx eslint 'src/**/*.ts' --max-warnings 0
```

根据应用调整源码路径。请保留夏令时（DST）和日历边界的测试：静态检查可以识别特定操作，但不能检查每个动态值。

请参阅[日期/国际规则](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-implicit-timezone)、[初始化规则](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/initialize-timezone-at-module-scope)以及[时区行为](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones)。
