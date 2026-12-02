---
title: "prefer-ionic-standalone"
sourceRevision: "8b3b82fe714e620b65d64a5fdcdaf20773d4b8ba55aee5e2f50e037fc23005ff"
---
# @rdlabo/rules/prefer-ionic-standalone

> Se recomienda utilizar la API independiente de Ionic 9. Se prohíbe el uso de IonicModule y de los puntos de entrada basados en NgModule, ya que estos son obsoletos.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

Ionic 9 exporta componentes Angular independientes desde `@ionic/angular`. Esta regla permite que las aplicaciones sigan funcionando a través de esa API, al rechazar los puntos de entrada obsoletos como `@ionic/angular/standalone`, el punto de entrada basado en NgModule, `@ionic/angular/lazy`, y también a `IonicModule` en sí.

## Detalles de la regla

La regla verifica las importaciones, las reexportaciones, las declaraciones “export-all”, así como el acceso a `IonicModule` a través de una importación de un espacio de nombres. El acceso al espacio de nombres se resuelve según el ámbito en el que se encuentra; por lo tanto, no se reporta el uso de una variable local con el mismo nombre.

## Ejemplos

### Incorrecto

```ts
import { IonButton } from '@ionic/angular/standalone';
import { IonInput } from '@ionic/angular/lazy';
import { IonicModule } from '@ionic/angular';
```

### Correcto

```ts
import { IonButton, IonInput, ModalController, provideIonicAngular } from '@ionic/angular';
```

Las importaciones y reexportaciones nombradas desde `/standalone` y `/lazy` se arreglan automáticamente para que sean compatibles con `@ionic/angular`. El estilo de citación original se mantiene intacto. Las importaciones de efectos secundarios, las importaciones de espacios de nombres y las declaraciones `export *` no se arreglan, ya que cambiar su punto de entrada puede alterar el comportamiento en tiempo de ejecución. El `IonicModule` también no se arregla, ya que reemplazar `IonicModule.forRoot()` y los metadatos de NgModule requiere cambios en el nivel de la aplicación.

## Opciones

Esta regla no admite opciones. Define su nivel de gravedad como `warn` o `error` en la configuración de ESLint.

## Cuándo habilitar la regla

Se debe habilitar esta regla en las aplicaciones Angular de Ionic 9, después de haber adoptado el framework Bootstrap independiente. Las aplicaciones que utilizan NgModule deben completar la migración independiente antes de habilitar esta regla, ya que `@ionic/angular/lazy` y `IonicModule` siempre se rechazan.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/prefer-ionic-standalone.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/prefer-ionic-standalone.ts)
