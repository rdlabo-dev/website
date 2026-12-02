---
title: "Migración"
sourceRevision: "8f924038c0f47c377f5128cccef98553d2b3b58b7610939139e05e7616353501"
---
# Guía de migración

## Actualiza el inicializador de iconos

Esta sección se aplica cuando se realiza una actualización desde la versión 3.0.1 o anteriores a una versión que proporciona la función `initializeIonicons`.

Las versiones anteriores generaban una importación de espacio de nombres para todo el catálogo de Ionicons.

```ts
import { addIcons } from "ionicons";
import * as allIcons from "ionicons/icons";
import * as useIcons from "./use-icons";

addIcons(environment.production ? useIcons : allIcons);
```

Aunque la rama de producción seleccionó `useIcons` durante el tiempo de ejecución, la importación del espacio de nombres aún podía conservar todo el catálogo en los paquetes de aplicaciones optimizados. El paquete ahora proporciona un entorno de ejecución en el navegador que permite mantener el árbol de dependencias de producción, lo cual facilita su uso.

Primero, actualice el paquete. Luego, ejecute al colector en un terminal interactivo.

```bash
npm install --save-dev @rdlabo/ionic-angular-collect-icons@latest
npx @rdlabo/ionic-angular-collect-icons
```

Los entornos de desarrollo deben instalar las dependencias necesarias para el desarrollo, ya que el código de la aplicación generada importa el entorno de ejecución del navegador durante el proceso de compilación. El entorno de ejecución se incluye posteriormente en el archivo de salida de la aplicación.

Cuando detecta este inicializador generado, la CLI pregunta si quieres migrarlo. La opción predeterminada es **Yes**. Si eliges **No**, conserva el inicializador y continúa con la recopilación normal de iconos.

Para ver primero los cambios en el código, selecciona **No** y ejecuta:

```bash
npx @rdlabo/ionic-angular-collect-icons --migrate true --dry-run true
```

Para CI o cualquier otro entorno no interactivo, apruebe explícitamente la migración utilizando el parámetro `--migrate true`. Sin ese parámetro, el inicializador se mantiene sin cambios. El código resultante después de la aprobación es:

```ts
import { initializeIonicons } from "@rdlabo/ionic-angular-collect-icons/runtime";
import * as useIcons from "./use-icons";

void initializeIonicons(useIcons);
```

La función `initializeIonicons` registra los iconos recopiladas de forma sincrónica. Luego, la función `isDevMode()` de Angular carga el catálogo completo desde un bundle aislado y en modo de desarrollo. En producción, no se descarga ese bundle.

La migración confirmada solo reescribe el inicializador ternario generado por las versiones anteriores.

```ts
addIcons(environment.production ? useIcons : allIcons);
```

Las importaciones también deben coincidir con la estructura generada conocida. Se conservan las demás llamadas a `addIcons(...)` y las importaciones utilizadas por código personalizado de la aplicación. La herramienta reconoce tanto la ruta antigua sin prefijo, como `"use-icons"`, como la forma relativa canónica `"./use-icons"`. Tras la migración escribe la forma canónica. Al solicitar `--migrate true` explícitamente, también actualiza la forma convencional `addIcons(useIcons)`, pero solo si `useIcons` es la importación de espacio de nombres del archivo de iconos generado configurado. Si personalizaste el inicializador, sustituye la importación y la llamada manualmente y mantén aparte los registros personalizados.

Para revertir la integración de tiempo de ejecución, manteniendo al mismo tiempo los paquetes de producción que pueden ser eliminados o reemplazados, reemplace la importación y la llamada a:

```ts
import { addIcons } from "ionicons";
import * as useIcons from "./use-icons";

addIcons(useIcons);
```

Este rollback no registra el catálogo completo durante el desarrollo. No restaure el import de el espacio de nombres `allIcons`, ya que ese es el origen de la regresión en el paquete de producción.

Después de la migración, ejecute las pruebas de la aplicación consumidora y una versión optimizada de la producción. Las estadísticas de paquete deben contener solo los iconos exportados por `use-icons.ts` en el gráfico inicial. El catálogo completo de Ionicons puede aparecer como un bloque separado, pero en la producción no se debe descargar durante el inicio.

## Migración a Ionic Angular 9

Esta versión está diseñada para Ionic Angular 9 y sigue las [cambios drásticos del Framework Ionic 9](https://github.com/ionic-team/ionic-framework/blob/main/BREAKING.md#version-9x).

### Requisitos

- Ionic Angular 9 o posterior
- Angular 18 o posterior
- Capacitor 7 o posterior para aplicaciones nativas
- TypeScript 5.4 o posterior
- Ionicons 8 o posterior
- Node.js 22 o posterior

### Ejecuta la herramienta oficial de migración

Ionic recomienda usar su herramienta oficial de migración. Primero guarda los cambios actuales de la aplicación en un commit. La herramienta modifica los archivos existentes y requiere un árbol de trabajo de Git limpio. Así podrás revisar o deshacer sus cambios tomando el commit como referencia.

Ejecútalo desde la raíz de la aplicación Ionic:

```bash
npx @ionic/migrate
```

La herramienta de migración detecta la versión principal instalada de Ionic, actualiza las dependencias, aplica las correcciones automáticas seguras, da formato a los archivos modificados, reinstala las dependencias y enumera los cambios que requieren revisión manual.

Para previsualizar la migración sin modificar los archivos, ejecuta:

```bash
npx @ionic/migrate --dry-run
```

Después de que la migración oficial se complete, actualice este recolector y asegúrese de que las versiones de las dependencias resultantes cumplan con los requisitos mencionados anteriormente.

```bash
npm install --save-dev @rdlabo/ionic-angular-collect-icons@latest
```

Las secciones restantes explican los cambios importantes de Ionic Angular 9 que deben verificarse en el informe de diferencias generado y en la lista de verificación de revisión manual del migrador.

### Completa la migración a componentes standalone

Ionic 9 exporta componentes Angular independientes desde `@ionic/angular`. Reemplace el punto de entrada para Ionic 8 independiente:

```diff
- import { IonApp, IonIcon, provideIonicAngular } from '@ionic/angular/standalone';
+ import { IonApp, IonIcon, provideIonicAngular } from '@ionic/angular';
```

El migrador oficial puede mover las importaciones de NgModule a `@ionic/angular/lazy` para preservar la arquitectura de la aplicación durante la actualización del framework. Considere eso como un estado intermedio, no como el destino definitivo. Complete la migración independiente de Angular, y luego importe cada componente de Ionic desde `@ionic/angular`. No reescriba mecánicamente las importaciones `/lazy` antes de que sus consumidores de NgModule se hayan convertido.

### Sustituye `IonicModule` después de migrar a componentes standalone

`IonicModule` está obsoleto en Ionic 9. Sin embargo, eliminarlo requiere cambios en la arquitectura de la aplicación. Es necesario convertir la aplicación en una versión independiente, mover la configuración de Ionic a `provideIonicAngular()`, y importar los componentes de Ionic que son utilizados por cada consumidor.

```diff
- platformBrowserDynamic().bootstrapModule(AppModule);
+ bootstrapApplication(AppComponent, {
+   providers: [provideIonicAngular(config)],
+ });
```

Importa `provideIonicAngular` desde `@ionic/angular`. No reemplace `IonicModule.forRoot()` por un cambio de proveedor de una sola línea dentro del mismo NgModule; primero, termina la migración del NgModule a un formato independiente.

### Usa un sistema de resolución de módulos que tenga en cuenta exports

Ionic 9 publica los subpath de los paquetes a través de `exports`. Las aplicaciones deben utilizar el compilador predeterminado de Angular.

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2022"
  }
}
```

Sustituye las importaciones de CSS de estilo webpack que usen `~`:

```diff
- @import '~@ionic/angular/css/core.css';
+ @import '@ionic/angular/css/core.css';
```

### Ejecuta el recopilador de iconos

Inicialice el registro de la icono generada, si la aplicación aún no lo ha hecho:

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

Continúe ejecutando el recolector antes de las compilaciones de producción, como se describe en la [guía de uso](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage).

### Revisa los demás cambios de Ionic 9

El recolector detecta el uso de `ion-icon` en las plantillas de Angular y actualiza sus propios archivos de registro de iconos. No depende del comportamiento de las componentes Ionic ni del DOM interno; por lo tanto, esos cambios en Ionic 9 no requieren cambios en el código específico del recolector. Las aplicaciones que consumen este componente deben seguir revisando las notas oficiales de migración, especialmente los nuevos requisitos mínimos para navegadores y plataformas móviles, así como estos cambios.

- Las aplicaciones nativas requieren Capacitor 7 o posterior e iOS 16 o posterior.
- Los navegadores de escritorio compatibles son Chrome 89 o superior, Safari 16 o superior, Edge 89 o superior, y Firefox 75 o superior.
- `ion-input` y `ion-searchbar` ahora utilizan una propiedad `autocorrect` de tipo booleano.
- Se han eliminado los componentes de selección heredados y `PickerController`.
- El asa de los modales de tipo hoja utiliza ahora `handleBehavior="cycle"` de forma predeterminada.
- `ion-nav` ya no se integra con `ion-router`.
- `ion-select` emite `ionChange` solo al cambiar su valor.
- Ha cambiado la estructura interna del DOM de los campos de entrada, los selectores y las áreas de texto, así como los mecanismos para aplicarles estilos.
- Las aplicaciones de Angular 21 utilizan, por defecto, la detección de cambios sin zonas.

Después de la migración, ejecute las órdenes de validación, prueba y compilación de la aplicación en producción. Verifique también los estilos de los componentes Ionic personalizados visualmente.
