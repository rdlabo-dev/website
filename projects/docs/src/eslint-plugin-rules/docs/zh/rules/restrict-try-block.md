---
title: "restrict-try-block"
sourceRevision: "339ae73450814e78b105cc6ba4b355848f17ee387c72fa34b74a53529388989f"
---
# @rdlabo/rules/restrict-try-block

> 限制 Promise 的使用，使用 RxJS 和 Angular Signal 来处理异步操作，`Promise.resolve()`方法的应用，以及避免在 try 块内部使用过多的代码行。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

`try/catch`机制应该用于保护那些可能会抛出异常的小型同步操作。而将异步操作、长阻塞代码或响应式回调放在`try`块中，会模糊错误处理的边界，可能导致错误被忽略或错误地路由到错误的处理环节。这条规则就是为了强化这些约束条件而制定的。

## 规则详情

本规则检查每个 `try` 代码块，默认报告以下情形：

- 在 `try` 中使用 `await` 或其他 Promise／thenable
- 在任意位置（即使在 `try` 之外）使用 `Promise.resolve()` 来绕过检查
- 在 `try` 中使用 RxJS 类型或操作
- 在 `computed()` 或 `effect()` 回调中包含 `try` 块
- `try` 块超过 3 个物理代码行

对于仅限于某个 `try` 块内的检查，只有该 `try` 块的内容会被检查。`catch` 和 `finally` 语句则不会被考虑在内。嵌套的函数、类以及嵌套的 `try` 语句属于独立的执行边界，不会归属于外部代码块。`Promise.resolve()` 的验证则会在整个文件中持续进行。

如有 TypeScript 类型信息，规则会用它识别类 Promise 对象和 RxJS 对象。未启用类型感知检查时，ESLint 会跳过这些检查并继续运行。基于语法的 `await`、`Promise.resolve()`、Angular Signal 上下文和行数检查仍然生效。配置 `parserOptions.projectService` 即可启用完整检查。

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/restrict-try-block": [
      "error",
      {
        "allowPromise": false,
        "allowPromiseResolve": false,
        "allowRxjs": false,
        "allowInSignal": false,
        "maxLines": 3
      }
    ]
  }
}
```

### `allowPromise`

- 类型：`boolean`
- 默认值：`false`

允许在 `try` 中使用 Promise／thenable。

### `allowPromiseResolve`

- 类型：`boolean`
- 默认值：`false`

禁用对全部文件的`Promise.resolve()`方法的检查。在`try`语句块中，还需要设置`allowPromise: true`，因为该操作属于类似 Promise 的处理流程。

### `allowRxjs`

- 类型：`boolean`
- 默认值：`false`

允许在 `try` 中使用 RxJS。

### `allowInSignal`

- 类型：`boolean`
- 默认值：`false`

允许在 `computed()` 或 `effect()` 回调中包含 `try` 块。

### `maxLines`

- 类型：`number | false`
- 默认值：`3`

`try`块内允许的最大物理代码行数。将此参数设置为`false`可以禁用对行数的限制。外部括号、注释以及空行不计入行数范围内；包含其他标记的每一行都计为一行。

## 示例

### 错误示例

```ts
async function run() {
  try {
    await work();
  } catch {}
}
```

```ts
try {
  Promise.resolve(1).catch(() => 0);
} catch {}
```

```ts
import { of } from 'rxjs';

try {
  of(1).pipe().subscribe();
} catch {}
```

```ts
import { computed } from '@angular/core';

const value = computed(() => {
  try {
    return JSON.parse('1');
  } catch {
    return 0;
  }
});
```

```ts
try {
  first();
  second();
  third();
  fourth();
} catch {}
```

### 正确示例

```ts
function parse(source: string) {
  try {
    return JSON.parse(source);
  } catch {
    return null;
  }
}
```

```ts
async function run() {
  try {
    doWork();
  } catch {
    await recover();
  } finally {
    cleanup();
  }
}
```

```ts
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';

of(1)
  .pipe(catchError(() => of(0)))
  .subscribe();
```

### 放宽检查条件

```json
{
  "rules": {
    "@rdlabo/rules/restrict-try-block": [
      "error",
      {
        "allowPromise": true,
        "allowPromiseResolve": true,
        "allowRxjs": true,
        "allowInSignal": true,
        "maxLines": false
      }
    ]
  }
}
```

## 何时启用

在那些希望让`try/catch`能成为一种简洁明了的错误处理机制的项目中，请启用这一规则。这一点在 Angular Signal 代码中尤为有用，同时也有助于逐步淘汰基于 Promise/RxJS 的错误处理方式。

`Promise.resolve()` 检查识别未被遮蔽的全局 `Promise` 及显式的 `globalThis.Promise`，也支持带静态键的方括号写法。它不会追踪别名。局部声明或导入的 `Promise`，以及被局部变量遮蔽的 `globalThis`，均不会被视为内置 API。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/restrict-try-block.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/restrict-try-block.ts)
