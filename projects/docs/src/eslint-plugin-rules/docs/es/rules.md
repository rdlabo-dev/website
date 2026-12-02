---
title: "Reglas"
sourceRevision: "e8df09a9540897b1f2bbcf1723aaff57c7ba0b748c7be636bb990c88c2ab54e5"
---
# Reglas

Elija una configuración predefinida para una política de inicio coherente, o active reglas individuales. La [guía de configuración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) proporciona ejemplos completos de configuración para cada punto de acceso.

El paquete incluye 23 reglas. “Sí” indica que la configuración predeterminada de Ionic/Angular es `rdlabo.configs.recommended`. “W” indica que la configuración predeterminada independiente del framework es `workers/recommended`. “TZ” indica que la configuración predeterminada independiente del framework es `workers-timezone/recommended`.

| Regla                                                                                                                                           | Finalidad                                                                            | Corrección | Configuración predefinida |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | :-: | :----: |
| [`component-property-use-readonly`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/component-property-use-readonly)           | Exige `readonly` en las propiedades inmutables de componentes Angular.                      | Sí |  Sí   |
| [`deny-constructor-di`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-constructor-di)                                   | No se permite la inyección de dependencias en el constructor. Esto está descontinuado y se recomienda utilizar `inject()`.      | No  |   No   |
| [`deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)                                                 | Rechaza los elementos HTML configurados, como los elementos superpuestos de Ionic definidos en la plantilla.                    | No  |  Sí   |
| [`deny-overlay-create`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-overlay-create)                                   | Se prohíbe realizar llamadas directas a `.create()` en los controladores de modal y popover.                | No  |  Sí   |
| [`deny-soft-private-modifier`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-soft-private-modifier)                     | Sustituye `private` de TypeScript por campos privados `#`.                         | Sí |  Sí   |
| [`implements-ionic-lifecycle`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/implements-ionic-lifecycle)                     | Se requiere que la interfaz coincida con los métodos del ciclo de vida de Angular e Ionic.            | Sí |  Sí   |
| [`initialize-timezone-at-module-scope`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/initialize-timezone-at-module-scope)   | Centraliza la inicialización de workers-timezone en un único punto del módulo.               | No  |   TZ   |
| [`ionic-attr-type-check`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/ionic-attr-type-check)                               | Exige enlazar como propiedades los atributos de Ionic que no sean cadenas.                          | Sí |  Sí   |
| [`no-component-method-except-lifecycle`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-method-except-lifecycle) | Evita definir métodos arbitrarios en los componentes Angular.                                  | No  |  Sí   |
| [`no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)                 | Mantén el estado modificable del componente en un ViewModel, salvo el modelo de Signal Forms. | No  |   No   |
| [`no-implicit-timezone`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-implicit-timezone)                                 | Evite el comportamiento implícito del tiempo de zona del host en las API de Date e Intl.                 | No  |   TZ   |
| [`no-reactive-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-reactive-forms)                                       | Exige Signal Forms de Angular y prohíbe Reactive Forms.                          | No  |   No   |
| [`no-template-driven-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-template-driven-forms)                         | Se prohíbe el uso de formularios basados en plantillas, excepto aquellos que estén configurados para permitir la interoperabilidad.        | No  |   No   |
| [`prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)                             | Envuelva los manejadores de eventos configurados para evitar acciones asincrónicas duplicadas.                 | No  |  Sí   |
| [`prefer-ionic-standalone`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-ionic-standalone)                           | Da preferencia a las importaciones standalone de Ionic 9 y prohíbe `IonicModule`.                      | Sí |  Sí   |
| [`prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)                               | Restringe las llamadas a `presentModal` a las funciones `launch*`.                              | No  |  Sí   |
| [`require-ion-error-text`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-ion-error-text)                             | Exige texto de error de Ionic en los controles con validación.                                   | No  |  Sí   |
| [`require-ion-item-group`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-ion-item-group)                             | Se requiere que los elementos de lista de Ionic estén agrupados para iOS 26 y Material Design 3.                 | Sí |  Sí   |
| [`ionic-list-structure`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/ionic-list-structure)                                 | Impide filas que solo contienen notas y cabeceras de lista situadas después de los elementos.                               | No  |  Sí   |
| [`require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)                                       | Exige que el componente sea responsable del ViewModel y respete los límites de `ViewModelStore`.                     | No  |  Sí   |
| [`restrict-try-block`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/restrict-try-block)                                     | Mantenga los bloques `try` de tamaño reducido y excluya los contextos de Promise, RxJS y Signal según las políticas establecidas.  | No  | Sí, W |
| [`signal-use-as-signal-template`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal-template)               | Exige `()` para leer Signals de Angular en las plantillas.                            | No  |  Sí   |
| [`signal-use-as-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal)                                 | Exige lecturas y escrituras correctas de Signal en TypeScript.                             | Sí |  Sí   |

## Documentación de las reglas

Cada página de regla incluye las opciones y ejemplos de código correcto e incorrecto.

## Reglas que requieren información de tipos

Habilite `parserOptions.projectService` para las reglas que inspeccionan los tipos de TypeScript. Sin la validación de tipos, `restrict-try-block` sigue realizando comprobaciones basadas en la sintaxis, pero omite las detecciones relacionadas con Promises y RxJS que dependen de los tipos. `no-implicit-timezone` requiere una validación de tipos. `initialize-timezone-at-module-scope` es solo sintáctica y no necesita información sobre los tipos.
