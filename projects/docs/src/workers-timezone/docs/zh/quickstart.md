---
title: "一起试用时区转换与 ESLint 检查"
sourceRevision: "57227ca41afb532c6f82543e339c44165c160db90607e54994e3513eaa8d20fb"
---
某个时间点可以属于不同的日历日期。首先找出这种差异，然后编写 ESLint 报告，指出那些意外使用主机时区的情况。

## 1. 安装这两个包

需要 Node.js 24 和 npm。

```sh
mkdir timezone-demo
cd timezone-demo
npm init -y
npm pkg set type=module
npm install @rdlabo/workers-timezone@0.12.2
npm install --save-dev @rdlabo/eslint-plugin-rules@22.1.0 eslint@10 @eslint/js@10 typescript@6 typescript-eslint@8 tsx@4
```

## 2. 观察日历日期的变化

请将此文件保存为 `demo.ts`。在模块级别初始化应用的时区；在每次调用时传递一个用户特定的时区以进行转换。

```ts
import { initializeTimezone, toLocalDate, toLocalDateTime } from '@rdlabo/workers-timezone';

initializeTimezone({ timeZone: 'Asia/Tokyo' });
const instant = new Date('2026-01-01T15:00:00Z');
console.log(toLocalDateTime(instant));
console.log(toLocalDate(instant, 'America/New_York'));
```

```sh
npx tsx demo.ts
```

```text
2026-01-02 00:00:00
2026-01-01
```

对同一个时刻，东京的日历日期是 1 月 2 日，纽约是 1 月 1 日。显式传入其他城市的时区即可观察差异。

## 3. 让检查发现意外引入的回归问题

将以下内容保存为 `tsconfig.json`，以便使用类型信息的 lint 检查找到 `demo.ts`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noEmit": true
  },
  "include": ["demo.ts"]
}
```

请将此文件保存为 `eslint.config.mjs`。确保类型感知配置仅限于 TypeScript 文件。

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

检查正确的示例：

```sh
npx eslint demo.ts
```

应该能够成功退出，无需进行诊断。现在在 `demo.ts` 文件中添加这一故意错误的行：

```ts
console.log(instant.getDate());
```

```sh
npx eslint demo.ts
```

预期非零退出状态，以及 `@rdlabo/rules/no-implicit-timezone`。`getDate()` 读取的是主机本地的时间，这绕过了应用的时区设置。只需将添加的这行代码替换掉即可。

```ts
console.log(toLocalDate(instant));
```

```sh
npx eslint demo.ts
npx tsx demo.ts
```

lint 检查应再次通过，新增的最后一行会输出 `2026-01-02`。

## 4. 在应用中使用

请按照[应用设置](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme)选择默认时区，然后[在 CI 中启用 ESLint](https://docs.rdlabo.dev/projects/workers-timezone/docs/eslint)。用户级设置、夏令时（DST）和数据库边界请参阅[时区与日历日期](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones)。
