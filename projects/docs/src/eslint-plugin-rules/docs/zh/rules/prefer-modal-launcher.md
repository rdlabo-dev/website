---
title: "prefer-modal-launcher"
sourceRevision: "45b82441f56f83eac4ac2ab1424b2b591d51448727383b87d51c2f851fa5c0e1"
---
# @rdlabo/rules/prefer-modal-launcher

> 要求在 `launch*` 启动函数中调用 `presentModal`。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

模态窗口和页面应通过目标页面中提供的专用启动功能来显示。这样，调用点就可以与模态窗口的构造细节分离，同时还能确保应用中模态窗口的接口风格保持一致。这条规则意味着，`presentModal`函数以及其他配置好的展示方法，只能在被命名为符合特定启动模式的函数内部被调用。

## 规则详情

该规则会检查`CallExpression`节点中是否存在类似`presentModal`、`helper.presentModal(...)`或`overlay.presentSheet(...)`这样的调用。如果某个调用并不在某个启动函数内部，那么就会被记录下来。

“启动器”功能指的是那些名称符合已配置正则表达式的组件（默认形式为`^launch`）。该规则的检查内容包括：

- `function launchXxx(...)`
- `const launchXxx = (...)`
- `class Foo { launchXxx = (...) }`
- `class Foo { launchXxx() {} }`。检查范围也包括嵌套函数，例如允许在 `launchExamplePage` 中定义 `run` 箭头函数。

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/prefer-modal-launcher": [
      "error",
      {
        "presentMethodNames": ["presentModal"],
        "launcherNamePattern": "^launch"
      }
    ]
  }
}
```

### `presentMethodNames`

- 类型：`string[]`
- 默认值：`["presentModal"]`

要限制调用的呈现方法名称。

### `launcherNamePattern`

- 类型：`string`
- 默认值：`"^launch"`

这是一个正则表达式字符串。所有需要调用的方法都必须位于一个符合该模式的函数内部。

## 示例

### 错误示例

```ts
export class ExamplePage {
  readonly helper = inject(HelperService);

  async open() {
    await this.helper.presentModal(OtherPage, {}); // 不在启动器中
  }
}
```

```ts
export class ExamplePage {
  readonly launchOtherPage = this.helper.presentModal(OtherPage, {}); // 不是函数
}
```

```ts
export async function openModal(overlay: Helper) {
  await overlay.presentModal(ExamplePage, {}); // 名称与 ^launch 不匹配
}
```

### 正确示例

```ts
export const launchExamplePage = (overlay: Helper, props: Props) => {
  return overlay.presentModal(ExamplePage, props);
};
```

```ts
export function launchExamplePage(overlay: Helper, props: Props) {
  return overlay.presentModal(ExamplePage, props);
}
```

```ts
export const launchExamplePage = (overlay: Helper, props: Props) => {
  const run = () => overlay.presentModal(ExamplePage, props);
  return run();
};
```

### 自定义配置

```ts
export const openSheet = (overlay: Helper) => {
  return overlay.presentSheet(SheetPage, {});
};
```

```json
{
  "rules": {
    "@rdlabo/rules/prefer-modal-launcher": [
      "error",
      {
        "presentMethodNames": ["presentSheet"],
        "launcherNamePattern": "^(launch|open)"
      }
    ]
  }
}
```

## 何时启用

在使用启动器模式来创建模态框、表格以及其他界面元素的 Ionic/Angular 项目中，应启用此规则。该规则与[`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)和[`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)协同工作。

## 另请参阅

- [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)
- [`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/prefer-modal-launcher.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/prefer-modal-launcher.ts)
