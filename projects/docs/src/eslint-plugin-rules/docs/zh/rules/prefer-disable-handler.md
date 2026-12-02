---
title: "prefer-disable-handler"
sourceRevision: "110a1351c225fb78a521e4d92a58877b800abc4a56f5a417c204369e3f96dfa7"
---
# @rdlabo/rules/prefer-disable-handler

> 需要在配置的元素/事件绑定上添加一个包装方法（默认情况下为 disableHandler($event, work）），以防止在异步操作进行期间发生重复点击的情况。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

当用户点击触发异步操作的按钮时，该控件应被禁用，直到异步操作完成。如果再次点击该按钮，则操作可以再次触发。这条规则确保了对于配置好的`(event)`绑定，能够遵循正确的调用顺序。具体的实现方式是由包装层来负责禁用用户界面，并正确处理异步操作返回的值。

## 规则详情

这条规则适用于 Angular 模板。对于每一个与配置目标相匹配的`BoundEvent`事件，处理程序表达式必须是一个调用包装方法的调用，该包装方法至少需要两个参数。

1. 事件参数（默认为 `$event`）。
2. 传给包装函数的操作表达式。

例如，`(click)="vm.disableHandler($event, vm.save())"`这种写法是正确的。而`(click)="vm.save()"`则会被视为无效。该规则并不检查第二个参数的类型，也不验证它是否返回一个 Promise。

该规则还允许直接调用一些事件处理方法，例如 `$event.stopPropagation()` 和 `$event.preventDefault()`（可以通过 `allowEventMethods` 配置来启用这些功能）。

默认检查以下事件：

- `<ion-button>` 和 `<button>` 上的 `click`
- 任意元素上的 `submit`

它会忽略 `.spec.html` 文件。

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/prefer-disable-handler": [
      "error",
      {
        "method": "disableHandler",
        "eventParam": "$event",
        "targets": [{ "events": ["click"], "elements": ["ion-button", "button"] }, { "events": ["submit"] }],
        "allowEventMethods": ["stopPropagation", "preventDefault"]
      }
    ]
  }
}
```

### `method`

- 类型：`string`
- 默认值：`"disableHandler"`

处理程序表达式中应使用的包装方法名。

### `eventParam`

- 类型：`string`
- 默认值：`"$event"`

必须传给包装方法的第一个参数。

### `targets`

- 类型：`Target[]`
- 默认值：`[{ events: ['click'], elements: ['ion-button', 'button'] }, { events: ['submit'] }]`

每个目标都指定了哪些事件和元素需要被包装器处理。`elements`选项是可选的；如果省略该选项，那么该规则将适用于所有相关元素。

### `allowEventMethods`

- 类型：`string[]`
- 默认值：`["stopPropagation", "preventDefault"]`

那些在使用了封装器之后仍然可以使用的事件处理方法。例如，`(click)="$event.stopPropagation()"`就是有效的处理方法。

## 示例

### 错误示例

```html
<ion-button (click)="vm.save()">Save</ion-button>
```

```html
<form (submit)="vm.save()"></form>
```

```html
<ion-button (click)="vm.disableHandler(vm.save())">missing $event</ion-button>
```

### 正确示例

```html
<ion-button (click)="vm.disableHandler($event, vm.save())">Save</ion-button>
```

```html
<form (submit)="vm.disableHandler($event, vm.save())">
  <ion-button type="submit">Save</ion-button>
</form>
```

```html
<ion-button (click)="$event.stopPropagation()"></ion-button>
```

### 自定义配置

```html
<ion-input (ionComplete)="vm.disableHandler($event, vm.join())"></ion-input>
```

```json
{
  "rules": {
    "@rdlabo/rules/prefer-disable-handler": [
      "error",
      {
        "targets": [{ "events": ["ionComplete"], "elements": ["ion-input"] }]
      }
    ]
  }
}
```

## 何时启用

在使用 Ionic/Angular 框架的项目中，当用户操作触发异步操作（如 API 调用、导航或模态窗口显示等）时，应启用此规则。该规则与 [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher) 和 [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element) 协同工作，从而将各种逻辑集中管理。

## 另请参阅

- [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)
- [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/prefer-disable-handler.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/prefer-disable-handler.ts)
