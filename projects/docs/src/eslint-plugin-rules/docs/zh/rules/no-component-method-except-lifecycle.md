---
title: "no-component-method-except-lifecycle"
sourceRevision: "91dfbf9d247faa8bc6876225074b25038093474901c019dac8012a7a7c7001cb"
---
# @rdlabo/rules/no-component-method-except-lifecycle

> 禁止在`@Component`上调用非生命周期方法。允许使用的生命周期方法必须是通过`implements`关键字定义的（属性方法也是允许的）。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

这条规则要求组件必须简洁明了。一个组件应包含生命周期相关的方法、委托的事件处理程序，以及只读视图属性。所有复杂的业务逻辑应放在 ViewModel 中，通过组件的`vm`属性来访问这些逻辑。

## 规则详情

该规则会检查被`@Component`注解过的类中的方法：

- 此规则忽略 `constructor`、getter 和 setter。
- 那些名称与`implements`语句中声明的生命周期接口相匹配的方法是被允许的（例如，当`OnInit`被实现时，可以使用`ngOnInit`；当`ViewWillEnter`被实现时，可以使用`ionViewWillEnter`）。
- 在`additionalAllowedMethods`中列出的方法是被允许的。
- 其他所有方法定义均会触发规则报告。

该规则还记录了那些在没有实现相应接口的情况下被使用的生命周期方法。例如，有一个名为`ionViewWillEnter`的方法，但它并没有使用`implements ViewWillEnter`来声明自己实现了该接口。

## 支持的生命周期接口

| 接口             | 方法                  |
| --------------------- | ----------------------- |
| `OnChanges`           | `ngOnChanges`           |
| `OnInit`              | `ngOnInit`              |
| `DoCheck`             | `ngDoCheck`             |
| `AfterContentInit`    | `ngAfterContentInit`    |
| `AfterContentChecked` | `ngAfterContentChecked` |
| `AfterViewInit`       | `ngAfterViewInit`       |
| `AfterViewChecked`    | `ngAfterViewChecked`    |
| `OnDestroy`           | `ngOnDestroy`           |
| `ViewWillEnter`       | `ionViewWillEnter`      |
| `ViewDidEnter`        | `ionViewDidEnter`       |
| `ViewWillLeave`       | `ionViewWillLeave`      |
| `ViewDidLeave`        | `ionViewDidLeave`       |
| `ViewWillUnload`      | `ionViewWillUnload`     |

## 示例

### 错误示例

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  open() {
    launchOtherPage(this.helper, {});
  }

  reload() {
    this.vm.reload$.next();
  }
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  ionViewWillEnter() {} // 缺少 implements ViewWillEnter
}
```

### 正确示例

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage implements ViewWillEnter, ViewWillLeave, OnDestroy {
  readonly vm = new ViewModel(this);
  readonly open = () => launchOtherPage(this.helper, {});

  ionViewWillEnter() {
    this.vm.reload$.next();
  }

  ionViewWillLeave() {}
  ngOnDestroy() {}
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage implements ViewWillEnter {
  ionViewWillEnter() {}

  trackById(_index: number, item: { id: number }) {
    return item.id;
  }

  customHook() {}
}
```

```json
{
  "rules": {
    "@rdlabo/rules/no-component-method-except-lifecycle": [
      "error",
      {
        "additionalAllowedMethods": ["trackById", "customHook"]
      }
    ]
  }
}
```

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/no-component-method-except-lifecycle": [
      "error",
      {
        "additionalAllowedMethods": []
      }
    ]
  }
}
```

### `additionalAllowedMethods`

- 类型：`string[]`
- 默认值：`[]`

除了生命周期方法之外，还允许使用的一些方法名称。这些方法通常用于那些属于组件模板合约中的辅助方法，比如`trackById`这样的方法。

## 何时启用

如果项目希望组件保持精简，并由 ViewModel 承担业务逻辑，可启用此规则，并与 [`@rdlabo/rules/require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel) 配合使用。

## 另请参阅

- [`@rdlabo/rules/require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-component-method-except-lifecycle.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-component-method-except-lifecycle.ts)
