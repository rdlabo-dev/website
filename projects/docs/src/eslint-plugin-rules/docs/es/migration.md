---
title: "Migración"
sourceRevision: "71a4e692cc24f3ed5efe621a086bd0c001f9c48009ea753ad50dd6d60dd5297f"
---
# Guía de migración

## De 22.0 a 22.1

La versión 22.1 activa `require-ion-error-text` en la configuración recomendada. De forma predeterminada, la regla comprueba los seis controles de Ionic compatibles con `errorText` solo cuando se vinculan a Angular Signal Forms mediante `[formField]`. Para cumplir la regla basta con un valor estático no vacío de `errorText` o con un enlace a la propiedad `[errorText]`.

Las aplicaciones que utilizan `KitIonicFormField` de `@rdlabo/ionic-angular-kit/forms` pueden optar por el procesamiento de correcciones de forma consciente del adaptador, después de cada importación relevante de componentes independientes, tanto de `FormField` de Angular como del adaptador del kit.

```js
{
  files: ['**/*.html'],
  rules: {
    '@rdlabo/rules/require-ion-error-text': ['error', { formFieldProvidesErrorText: true }],
  },
}
```

Establezca `checkAll: true` solo cuando la aplicación requiera texto de error en los controles compatibles que no vinculan a `[formField]`. Los controles de filtros y configuraciones, por otro lado, están destinados a permanecer fuera del alcance predeterminado. `ignoreReadonly: true` aplica solo con `checkAll` y solo a los atributos `readonly` de `ion-input` y `ion-textarea`. Las vinculaciones dinámicas de `[readonly]` permanecen activas.

## De 21.x a 22.x

La versión 22 está orientada a Angular 21 y 22, junto con el Framework Ionic 9. Las aplicaciones que utilizan Ionic 8 deben seguir utilizando la versión 21 de este plugin.

### Dependencias

Primero, commit los cambios que usted ha realizado en su aplicación. Luego, ejecute la herramienta oficial de Ionic, [`@ionic/migrate`](https://www.npmjs.com/package/@ionic/migrate), desde la raíz de la aplicación.

```sh
npx @ionic/migrate --dry-run
npx @ionic/migrate
```

La herramienta de migración detecta la versión principal de Ionic que está instalada, actualiza `@ionic/angular` y `@ionic/core` al mismo tiempo. También aplica los cambios seguros de la versión 8 a la 9. Además, imprime una lista de cambios que requieren una decisión manual. Revisa y prueba las diferencias antes de continuar. La versión 22 de este plugin es compatible con Angular y Angular ESLint 21 a 22.

### Importaciones de Ionic Angular

Sustituye la regla eliminada `deny-import-from-ionic-module` por `prefer-ionic-standalone`:

```diff
- '@rdlabo/rules/deny-import-from-ionic-module': 'error'
+ '@rdlabo/rules/prefer-ionic-standalone': 'error'
```

En las aplicaciones Angular, el migrador oficial mueve las importaciones de NgModule desde `@ionic/angular` a `@ionic/angular/lazy`. Además, las importaciones independientes, que provienen de `@ionic/angular/standalone`, se trasladan al nodo raíz del paquete. Esto permite mantener la arquitectura actual de la aplicación durante la actualización del framework.

Por ejemplo, la herramienta de migración aplica automáticamente este cambio seguro a las importaciones standalone:

```diff
- import { IonButton } from '@ionic/angular/standalone';
+ import { IonButton } from '@ionic/angular';
```

Este plugin solo es compatible con aplicaciones independientes de Ionic 9. El migrador oficial indica que no es posible corregir el problema relacionado con `IonicModule`, ya que convertir una aplicación basada en NgModule requiere tomar decisiones arquitectónicas. Después de ejecutar el plugin, complete la migración de Angular y importe los componentes de Ionic desde el paquete correspondiente. No reemplace mecánicamente los caminos `@ionic/angular/lazy`: primero, convierta cada NgModule en una aplicación independiente; luego, reemplace `IonicModule` con los componentes específicos de Ionic que utiliza esa aplicación.

La nueva regla rechaza el punto de entrada `@ionic/angular/lazy`, basado en NgModule, así como `IonicModule`. Es necesario migrar a un sistema de inicio independiente, utilizando `provideIonicAngular()`. Además, es preciso importar directamente los componentes de Ionic.

```diff
- platformBrowserDynamic().bootstrapModule(AppModule);
+ bootstrapApplication(AppComponent, {
+   providers: [provideIonicAngular(config)],
+ });
```

Importa `provideIonicAngular` desde `@ionic/angular`. Completa la migración de NgModule a componentes standalone de Angular antes de eliminar `IonicModule`. Una corrección automática de una sola línea dentro de un NgModule no permite sustituirlo de forma segura.

### Estructura de listas en la configuración recomendada

La versión 22 también permite el uso de `require-ion-item-group` en las plantillas recomendadas. Por lo tanto, las plantillas Ionic existentes podrían presentar nuevos errores cuando un `ion-item` dentro de `ion-list` no esté enmarcado por `ion-item-group`, `ion-reorder-group`, `ion-radio-group` o `ion-accordion` dentro de `ion-accordion-group`.

La regla solo aplica a las soluciones automáticas seguras cuando se puede determinar el límite del grupo pretendido. Los plantillas reutilizables o ambiguas se reportan sin que se modifiquen. Los componentes de envoltorio se verifican a través de sus propias plantillas; por lo tanto, un elemento personalizado que genera una lista agrupada válida no se trata como un simple `ion-item` en el contexto del llamador. Para conocer las estructuras admitidas y las restricciones de corrección, consulte [`require-ion-item-group`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-ion-item-group).

### Corrección automática de valores booleanos

Ionic 9 cambia el valor de `autocorrect` en `ion-input` y `ion-searchbar`, pasando de `'on' | 'off'` a `boolean`. La regla `ionic-attr-type-check` ahora corrige la forma de representación de los datos en formato de cadena.

```diff
- <ion-input autocorrect="off"></ion-input>
+ <ion-input [autocorrect]="false"></ion-input>
```

El módulo oficial de migración de Ionic maneja automáticamente este cambio de versión v8 a v9. Esta regla sigue siendo útil para detectar valores de cadena que ya existían en la versión anterior o que se han introducido recientemente después de la migración. Además, este módulo puede leer los tipos de componentes de Ionic 9, por lo que también se ajusta a otros cambios en los tipos de propiedades y en los valores aceptados, según lo definido en esas definiciones. Ejecute ESLint con el parámetro `--fix`. Revisar los cambios en el plantilla resultante, y luego ejecute la construcción y pruebas de Angular antes de realizar el commit.
