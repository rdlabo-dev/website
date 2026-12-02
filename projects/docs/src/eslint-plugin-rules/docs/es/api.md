---
title: "API"
sourceRevision: "fdb452ac0c028a7ba6a73d252e10cd4430ed46da42c7c77f912d8838411a5c22"
---
API pública del plugin `@rdlabo/eslint-plugin-rules` en la versión 22.1.0. La página de cada regla explica sus opciones e incluye ejemplos.

## Módulo

#### `module` @rdlabo/eslint-plugin-rules

| Exportación        | Descripción                                  |
| ------------- | -------------------------------------------- |
| **`rules`**   | Implementaciones de todas las reglas, por nombre. |
| **`configs`** | Configuraciones reutilizables del plugin.             |

## Reglas

#### `rule` Rule set

| Grupo                | Reglas                                                                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Límites de los componentes | `component-property-use-readonly`, `deny-constructor-di`, `deny-soft-private-modifier`, `no-component-method-except-lifecycle`, `no-component-writable-signal`, `require-viewmodel` |
| Ionic APIs           | `deny-element`, `deny-overlay-create`, `implements-ionic-lifecycle`, `ionic-attr-type-check`, `prefer-disable-handler`, `prefer-ionic-standalone`, `prefer-modal-launcher`, `require-ion-error-text`, `require-ion-item-group` |
| Formularios y signals    | `no-reactive-forms`, `no-template-driven-forms`, `signal-use-as-signal`, `signal-use-as-signal-template`                                                                            |
| Flujo de control         | `restrict-try-block`                                                                                                                                                                |

## Reglas de zonas horarias para Workers

`no-implicit-timezone`, `initialize-timezone-at-module-scope`
