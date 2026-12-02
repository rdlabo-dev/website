---
title: "Inicialización"
sourceRevision: "37ba1da1d28d1ac57abe2bf5a8227ee2f8f3b80eae8af0f65cd11f35881481fc"
---
Incorpore `addIcons` después de [Instalación](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/readme#installation). Ver también [Uso](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage).

Los entornos de desarrollo deben instalar las dependencias necesarias para el desarrollo: el código generado importa este paquete de ejecución, el cual está incluido en la aplicación.

### Configuración automática

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

El resultado debe incluir `src/use-icons.ts` y una llamada a `addIcons` en `main.ts` o en `app.config.ts`.

### Configuración manual

#### 1. Ejecuta la CLI

```bash
npx @rdlabo/ionic-angular-collect-icons
```

Se generará `src/use-icons.ts`.

#### 2. Importa el archivo generado en `main.ts` o en `app.config.ts`

```diff
+ import { initializeIonicons } from '@rdlabo/ionic-angular-collect-icons/runtime';
+ import * as useIcons from './use-icons';

  if (environment.production) {
    enableProdMode();
  }

+  void initializeIonicons(useIcons);
```

`initializeIonicons` registra los iconos recopilados de forma síncrona. En desarrollo, `isDevMode()` de Angular habilita después el catálogo completo desde un paquete independiente de carga diferida. La aplicación de producción se inicia sin descargar ese paquete.

Cuando un recolector interactivo detecta el inicializador ternario emitido en versiones anteriores, se le pide si se desea migrarlo. La respuesta predeterminada es **Sí**. Al seleccionar **No**, el inicializador se mantiene sin cambios. Las llamadas personalizadas a `addIcons(...)` también se mantienen sin cambios. Para obtener detalles sobre la previsualización, la versión no interactiva y las especificaciones correspondientes, consulte [Migración](./migration.md#upgrade-the-icon-initializer).

#### 3. Elimina las demás llamadas a `addIcons` del constructor de la clase

```diff
  @Component(/* ... */)
  export class ExampleComponent {
    constructor() {
-     addIcons(useIcons);
    }
  }
```
