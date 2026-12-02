---
title: "deny-soft-private-modifier"
sourceRevision: "7157fca56da588fc0c845a939d3aa524d4a027d2db0cb9c75ec95cae819a128e"
---
# @rdlabo/rules/deny-soft-private-modifier

> 此插件禁止使用仅在类型系统中生效的私有修饰符。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。
> - ✒️ 在[命令行](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems)中使用`--fix`选项可以自动解决该规则所报告的一些问题。

TypeScript 只在编译时检查 `private` 修饰符。运行时仍可通过方括号或类型断言 `any` 访问这些成员。JavaScript 私有字段（`#`）的访问限制由运行时强制执行，无法从类外部绕过。此规则将 `private` 属性和方法改为使用 `#` 的私有成员，并将 `this.x` 引用更新为 `this.#x`。

## 规则详情

此规则检查类中是否存在以下写法：

- 使用 `private` 的属性定义（`private field = ...`）
- 使用 `private` 的方法定义（`private method() { ... }`）
- 引用 `this.field`，其中 `field` 被声明为 `private`

该工具**不会**报告构造函数，因为`private constructor()`具有不同的含义（用于防止外部实例化）。而`private readonly`属性会被正确报告；修复后的版本去除了`private`关键字，添加了`#`符号，同时保留了`readonly`属性特性。

此规则会执行以下自动修复：

1. 移除 `private` 关键字。
2. 在属性名或方法名前加上 `#`。
3. 将类中所有引用`this.field`或`this.method()`的引用，更新为`this.#field`或`this.#method()`。

## 示例

### 错误示例

```ts
class TokenStore {
  private token = '';

  private refresh() {
    this.token = 'new-token';
  }
}
```

### 正确示例

```ts
class TokenStore {
  #token = '';

  #refresh() {
    this.#token = 'new-token';
  }
}
```

## 选项

本规则没有选项。

## 何时启用

当某个项目需要运行时强制实现类内部数据的封装时，可以启用此规则。在现有代码上使用 `--fix` 参数进行修复是安全的，但这样做会改变公共 API 的接口方式：所有依赖编译时`private`访问权限的代码在运行时都将无法正常工作。

## 另请参阅

- [`@rdlabo/rules/restrict-try-block`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/restrict-try-block)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-soft-private-modifier.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-soft-private-modifier.ts)
