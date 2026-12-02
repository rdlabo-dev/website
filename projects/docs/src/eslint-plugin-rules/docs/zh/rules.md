---
title: "规则"
sourceRevision: "e8df09a9540897b1f2bbcf1723aaff57c7ba0b748c7be636bb990c88c2ab54e5"
---
# 规则

选择预设的起始策略，或启用单独的规则。[配置指南](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration)为每个入口点提供了完整的设置示例。

该包提供了 23 条规则。"Yes"表示 Ionic/Angular 的`rdlabo.configs.recommended`预设被选中。"W"表示与框架无关的`workers/recommended`预设被选中。"TZ"表示与框架无关的`workers-timezone/recommended`预设被选中。

| 规则                                                                                                                                           | 用途                                                                            | 修复方式 | 预设 |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | :-: | :----: |
| [`component-property-use-readonly`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/component-property-use-readonly)           | 要求不可变的 Angular 组件属性使用 `readonly`。                      | 是 |  是   |
| [`deny-constructor-di`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-constructor-di)                                   | 禁止通过构造函数注入依赖。此方式已弃用，建议改用 `inject()`。      | 否  |   否   |
| [`deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)                                                 | 禁用指定的 HTML 元素，例如内联 Ionic 浮层。                    | 否  |  是   |
| [`deny-overlay-create`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-overlay-create)                                   | 禁止直接调用模态框和弹出框控制器的 `.create()`。                | 否  |  是   |
| [`deny-soft-private-modifier`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-soft-private-modifier)                     | 将 TypeScript `private` 字段替换为强制私有的 `#` 字段。                         | 是 |  是   |
| [`implements-ionic-lifecycle`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/implements-ionic-lifecycle)                     | 要求为 Angular 和 Ionic 生命周期方法实现对应的接口。            | 是 |  是   |
| [`initialize-timezone-at-module-scope`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/initialize-timezone-at-module-scope)   | 要求在模块作用域内的单一明确位置初始化 workers-timezone。               | 否  |   TZ   |
| [`ionic-attr-type-check`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/ionic-attr-type-check)                               | 要求对非字符串类型的 Ionic 属性使用属性绑定。                          | 是 |  是   |
| [`no-component-method-except-lifecycle`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-method-except-lifecycle) | 禁止在 Angular 组件中定义任意方法。                                  | 否  |  是   |
| [`no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)                 | 在 ViewModel 中保留可写入的组件状态，但 Signal Forms 模型除外。 | 否  |   否   |
| [`no-implicit-timezone`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-implicit-timezone)                                 | 防止 Date 和 Intl API 隐式使用宿主时区。                 | 否  |   TZ   |
| [`no-reactive-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-reactive-forms)                                       | 禁止 Reactive Forms，改用 Angular Signal Forms。                          | 否  |   否   |
| [`no-template-driven-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-template-driven-forms)                         | 禁止模板驱动表单，但允许为互操作性显式配置的元素。        | 否  |   否   |
| [`prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)                             | 要求封装指定的事件处理程序，以防重复触发异步操作。                 | 否  |  是   |
| [`prefer-ionic-standalone`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-ionic-standalone)                           | 优先使用 Ionic 9 独立导入，禁止使用 `IonicModule`。                      | 是 |  是   |
| [`prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)                               | 仅允许在 `launch*` 函数中调用 `presentModal`。                              | 否  |  是   |
| [`require-ion-error-text`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-ion-error-text)                             | 要求 Ionic 表单验证控件提供错误文本。                                   | 否  |  是   |
| [`require-ion-item-group`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-ion-item-group)                             | 要求 iOS 26 和 Material Design 3 中的 Ionic 列表项分组。                 | 是 |  是   |
| [`ionic-list-structure`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/ionic-list-structure)                                 | 禁止只包含备注的行，以及位于列表项之后的列表标题。                               | 否  |  是   |
| [`require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)                                       | 强制执行组件所有权与 `ViewModelStore` 的职责边界。                     | 否  |  是   |
| [`restrict-try-block`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/restrict-try-block)                                     | 尽量保持`try`块的简短，并依据策略避免使用 Promise、RxJS 以及 Signal 相关的上下文。  | 否  | 是，W |
| [`signal-use-as-signal-template`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal-template)               | 要求在模板中读取 Angular Signals 时使用 `()`。                            | 否  |  是   |
| [`signal-use-as-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal)                                 | 要求在 TypeScript 中正确读写 Signal。                             | 是 |  是   |

## 规则文档

本文档中的每条规则说明都包含了相关选项，以及正确的和错误的示例。

## 需要类型信息的规则

为检查 TypeScript 类型的规则启用`parserOptions.projectService`选项。在没有类型检查的情况下，`restrict-try-block`仍然会进行语法检查，但会跳过与类型相关的 Promise 和 RxJS 相关的检测。`no-implicit-timezone`选项则需要类型检查才能生效。`initialize-timezone-at-module-scope`只是一些语法上的设置，不需要类型信息即可使用。
