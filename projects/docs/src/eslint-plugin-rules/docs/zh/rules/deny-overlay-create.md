---
title: "deny-overlay-create"
sourceRevision: "01a7e4e54c7be8dccd3c476e7d60d06d23fc0c84b07f196421479f9821e7fe5a"
---
# @rdlabo/rules/deny-overlay-create

> 禁止在 ModalController 和 PopoverController 中使用 `.create()` 方法；应通过启动器来打开覆盖层。
>
> - ⭐️ 此规则包含在 Flat Config 的 [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) 预设中。

这条规则禁止通过控制器中的`.create()`方法直接创建 Ionic 覆盖层。在 rdlabo 架构中，应该通过启动器函数来打开这些覆盖层，并使用统一的`presentModal`或`presentPopover`辅助函数来处理相关逻辑。这样可以将覆盖层的逻辑集中处理，同时使调用点与控制器 API 分离。

## 规则详情

该规则会检测那些调用`.create()`方法的场景，其中接收者对象是`ModalController`或`PopoverController`（或其他已配置的控制器）。该规则会通过多种方式来解析这些控制器对象。

- `this.modalCtrl.create()`
- `modalCtrl.create()`（其中 `modalCtrl` 是 `inject(ModalController)` 的结果）
- `inject(ModalController).create()`
- 构造函数参数 `constructor(private modalCtrl: ModalController)`
- 类型为 `ModalController` 的类属性

其他类似的控制器，比如`LoadingController`、`AlertController`、`ToastController`和`ActionSheetController`，默认情况下并不会被禁用，因为它们可能会被有意地直接使用。

## 选项

```json
{
  "rules": {
    "@rdlabo/rules/deny-overlay-create": [
      "error",
      {
        "deny": ["ModalController", "PopoverController"]
      }
    ]
  }
}
```

### `deny`

- 类型：`string[]`
- 默认值：`["ModalController", "PopoverController"]`

那些包含 `.create()` 方法的控制器类名称是不允许被使用的。可以使用空数组来禁用这条规则。

## 示例

### 错误示例

```ts
export class ExamplePage {
  readonly #modalCtrl = inject(ModalController);

  async open() {
    await this.#modalCtrl.create({ component: OtherPage });
  }
}
```

```ts
export async function open(modalCtrl: ModalController) {
  await modalCtrl.create({ component: OtherPage });
}
```

```ts
export class ExamplePage {
  constructor(private modalCtrl: ModalController) {}

  async open() {
    await this.modalCtrl.create({ component: OtherPage });
  }
}
```

### 正确示例

```ts
export const launchOtherPage = (overlay: Helper, props: Props) => {
  return overlay.presentModal(OtherPage, props);
};
```

```ts
export class ExamplePage {
  readonly #loadingCtrl = inject(LoadingController);

  async showLoading() {
    await this.#loadingCtrl.create({ message: '...' });
  }
}
```

```ts
export class ExamplePage {
  readonly #modalCtrl = inject(ModalController);

  dismiss(data?: unknown) {
    this.#modalCtrl.dismiss(data);
  }
}
```

## 何时启用

在遵循“启动器模式”的 Ionic 项目中，如果使用了共享覆盖组件，那么应该启用这条规则。该规则与[`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)和[`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)协同工作。

## 另请参阅

- [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)
- [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)

## 实现

- [规则源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-overlay-create.ts)
- [测试源码](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-overlay-create.ts)
