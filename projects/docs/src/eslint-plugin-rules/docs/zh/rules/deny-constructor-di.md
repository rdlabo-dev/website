---
title: "deny-constructor-di"
sourceRevision: "3db08264732b6b6f7a67fca04efadb35644ae11b7bce434bb820c92d466c20af"
---
# @rdlabo/rules/deny-constructor-di

> 此插件禁止通过构造函数注入依赖。

此规则报告用于依赖注入的构造函数参数属性，例如 `constructor(private readonly auth: AuthService)`。在 Angular 独立组件和服务中，可以用 `inject()` 获取依赖，减少构造函数中的重复代码，并使依赖注入（DI）关系更明确。

## 规则详情

此规则检查类的构造函数，报告所有属于 `TSParameterProperty` 的参数，即带有 `public`、`private` 或 `readonly` 等修饰符的参数。这些参数会成为类字段，用于依赖注入（DI）。

- 允许使用不带修饰符的普通构造函数参数。
- 这条规则不会自动修复；你必须手动将构造函数中的 DI 替换成`inject()`方法。

## 示例

### 错误示例

```ts
@Component({
  selector: 'app-signin',
  templateUrl: './signin.page.html',
})
export class SigninPage {
  constructor(
    private store: Store<IApp>,
    public readonly navCtrl: NavController,
  ) {}
}
```

### 正确示例

```ts
import { inject } from '@angular/core';

@Component({
  selector: 'app-signin',
  templateUrl: './signin.page.html',
})
export class SigninPage {
  private readonly store = inject(Store<IApp>);
  private readonly navCtrl = inject(NavController);
}
```

```ts
// 允许使用不通过依赖注入提供的构造函数参数
export class LogManager {
  constructor(logDomain: string) {
    this.logDomain = logDomain;
  }
}
```

## 选项

本规则没有选项。

## 何时启用

当某个项目需要使用`inject()`方法来获取 Angular 依赖项，而不是通过构造函数参数来获取时，请启用此规则。不过，普通构造函数参数仍然可以被使用，因为该规则只负责报告`TSParameterProperty`类型的节点。

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-constructor-di.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-constructor-di.ts)
