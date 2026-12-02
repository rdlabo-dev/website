---
title: "使用 lint 规则检测和修复代码问题"
sourceRevision: "41b1275a9e1206c3c0eb017e15b8627acc0f4c471d3c0a4e186d79b095b03aa4"
---
创建一个符合规范的可执行文件：检查 TypeScript 的私有成员，查看诊断信息，并让 ESLint 将其转换为 JavaScript 的私有字段。此练习使用了一个与框架无关的规则，因此你可以在不创建 Angular 或 Ionic 应用的情况下尝试使用它。

## 1. 创建一个小型 lint 项目

使用 Node.js 24 和 npm。此独立练习使用 ESLint 10；在修改现有应用之前，请参考[需求说明](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/getting-started)。

```sh
mkdir eslint-rules-demo
cd eslint-rules-demo
npm init -y
npm pkg set type=module
npm install --save-dev @rdlabo/eslint-plugin-rules@22.1.0 eslint@10 typescript@6 typescript-eslint@8
```

将此文件保存为`eslint.config.mjs`。此纯语法规则不需要 TypeScript 项目或类型检查功能：

```js
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

export default tseslint.config({
  files: ['**/*.ts'],
  languageOptions: { parser: tseslint.parser },
  plugins: { '@rdlabo/rules': rdlabo },
  rules: { '@rdlabo/rules/deny-soft-private-modifier': 'error' },
});
```

## 2. 观察规则的检查效果

将以下内容保存为 `demo.ts`：

```ts
class Counter {
  private value = 0;

  increment() {
    return ++this.value;
  }
}

console.log(new Counter().increment());
```

```sh
npx eslint demo.ts
```

预期非零退出状态，并且有两个`@rdlabo/rules/deny-soft-private-modifier`诊断信息：一个关于声明，一个关于成员访问。

## 3. 应用修复并检查结果

```sh
npx eslint demo.ts --fix
npx eslint demo.ts
```

第二个命令应该能够通过。检查 `demo.ts` 文件；现在，声明和访问应该会使用 JavaScript 私有字段。

```ts
class Counter {
  #value = 0;

  increment() {
    return ++this.#value;
  }
}

console.log(new Counter().increment());
```

这只是规则演示，并非完整的项目预设。并非每条规则都有自动修复功能。在提交自动更改之前，请先审查它们。

## 4. 选择合适的预设

| 项目需求                           | 入口点与预设                        |
| -------------------------------------- | --------------------------------------------- |
| Angular/Ionic 组件和模板 | 包根入口的 `recommended`                   |
| Workers 错误处理边界               | `/typescript`, `workers/recommended`          |
| 时区回归检查             | `/typescript`, `workers-timezone/recommended` |

这两个 Workers 预设是独立的选项。对于时区相关工作，请先使用[配套的库和代码检查练习](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart)。该插件会报告代码模式；它不实现运行时转换，也不替换应用测试。

开放[配置](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration)以进行 Angular/Ionic 或 Workers 的设置。在应用 Angular 预设时保留 TypeScript 和 HTML 选择器，并为检查类型的规则启用类型检查功能。在持续集成过程中运行项目的 lint 命令，并将其包含在贡献者和 AI 编码指南中。

使用[规则目录](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules)一次添加一条策略。在现有应用中启用新的推荐预设之前，请先查看[迁移](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration)。
