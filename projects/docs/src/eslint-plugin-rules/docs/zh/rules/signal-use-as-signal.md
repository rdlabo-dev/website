---
title: "signal-use-as-signal"
sourceRevision: "634df1ca463476c9a36b8f7943cb84cea739f3681507aed15fefa839a5357aeb"
---
# @rdlabo/rules/signal-use-as-signal

> 此插件检查是否正确使用 signal。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。
> - ✒️ 在[命令行](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems)中使用`--fix`选项可以自动解决该规则所报告的一些问题。

Angular Signals 是 getter 函数。读取时必须使用 `()`，写入时必须调用 `.set()` 或 `.update()`。此规则会找出把 Signal 变量当作普通值使用的代码，并可自动修复许多常见错误。

## 规则详情

该规则适用于那些通过 Signal 工厂（`signal`、`model`、`input`、`linkedSignal`、`toSignal`、`asReadonly`）初始化的类属性，并会报告诸如以下这种滥用行为：

- 表达式中使用了 `this.count` 而不是 `this.count()`
- 使用 `this.count() = value` 而不是 `this.count.set(value)`
- `this.user().name = 'Jane'` 而不是 `this.user.update(user => ({ ...user, name: 'Jane' }))`
- 使用 `this.items().push(x)` 而不是 `this.items.update(items => { items.push(x); return items; })`。
- `this.#user = value`（直接对 Signal 属性进行赋值），而不是使用`this.#user.set(value)`的方式。

此规则区分需要 Signal 引用和需要其值的上下文。例如，允许将 Signal 对象作为属性传入：

```ts
const props = { food: this.food };
launchModal({ food: this.food });
```

## 示例

### 错误示例

```ts
export class SigninPage {
  readonly #id = signal<number | undefined>(undefined);

  constructor() {
    this.#id = 1;
  }

  useMethod() {
    if (this.#id) {
      this.#id().hoge = 1;
    }
  }
}
```

```ts
export class SigninPage {
  readonly #user = signal<{ name: string }>({ name: 'John' });

  updateUser() {
    this.#user().name = 'Jane';
  }
}
```

```ts
export class SigninPage {
  readonly #numbers = signal<number[]>([1, 2, 3]);

  updateNumbers() {
    this.#numbers().push(4);
  }
}
```

```ts
export class SigninPage {
  readonly #value = signal<number>(0);

  updateValue() {
    this.#value() = 42;
  }
}
```

### 正确示例

```ts
export class SigninPage {
  readonly #user = signal<{ name: string }>({ name: 'John' });

  updateUser() {
    this.#user.update((user) => ({ ...user, name: 'Jane' }));
  }
}
```

```ts
export class SigninPage {
  readonly #numbers = signal<number[]>([1, 2, 3]);

  updateNumbers() {
    this.#numbers.update((numbers) => {
      numbers.push(4);
      return numbers;
    });
  }
}
```

```ts
export class SigninPage {
  readonly #value = signal<number>(0);

  updateValue() {
    this.#value.set(42);
  }
}
```

```ts
export class SigninPage {
  readonly food = signal<number>(0);

  openPreview() {
    const props = { food: this.food };
    launchModal({ food: this.food });
  }
}
```

## 自动修复

本规则可自动修复上述写法：

- `this.count = value` -> `this.count.set(value)`
- `this.count() = value` -> `this.count.set(value)`
- `this.count().x = value` -> `this.count.update(value => ({ ...value, x: value }))`
- `this.count().push(x)` -> `this.count.update(value => { value.push(x); return value; })`

## 选项

本规则没有选项。

## 何时启用

在任何使用 Signals 的 Angular 项目中都可以启用此规则。它与检查模板中 Signal 用法的 [`@rdlabo/rules/signal-use-as-signal-template`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal-template) 配合使用。

## 另请参阅

- [`@rdlabo/rules/signal-use-as-signal-template`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal-template)
- [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/signal-use-as-signal.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/signal-use-as-signal.ts)
