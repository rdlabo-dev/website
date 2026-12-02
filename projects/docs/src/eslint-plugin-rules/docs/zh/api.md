---
title: "API"
sourceRevision: "fdb452ac0c028a7ba6a73d252e10cd4430ed46da42c7c77f912d8838411a5c22"
---
本页列出 `@rdlabo/eslint-plugin-rules` v22.1.0 的公共 API。各条规则的选项和示例见相应的规则文档。

## 模块

#### `module` @rdlabo/eslint-plugin-rules

| 导出项        | 说明                                  |
| ------------- | -------------------------------------------- |
| **`rules`**   | 按规则名称组织的所有规则实现。 |
| **`configs`** | 可共享的插件配置。             |

## 规则

#### `rule` Rule set

| 分组                | 规则                                                                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 组件职责边界 | `component-property-use-readonly`, `deny-constructor-di`, `deny-soft-private-modifier`, `no-component-method-except-lifecycle`, `no-component-writable-signal`, `require-viewmodel` |
| Ionic APIs           | `deny-element`, `deny-overlay-create`, `implements-ionic-lifecycle`, `ionic-attr-type-check`, `prefer-disable-handler`, `prefer-ionic-standalone`, `prefer-modal-launcher`, `require-ion-error-text`, `require-ion-item-group` |
| 表单与 signals    | `no-reactive-forms`, `no-template-driven-forms`, `signal-use-as-signal`, `signal-use-as-signal-template`                                                                            |
| 控制流         | `restrict-try-block`                                                                                                                                                                |

## Workers 时区规则

`no-implicit-timezone`, `initialize-timezone-at-module-scope`
