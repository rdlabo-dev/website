---
title: "Primeros pasos"
sourceRevision: "a94e05c74443cfc8ea6e072bf44de0b92e19f89efbcd45e46492e0f544e2a943"
---
# @rdlabo/ionic-angular-kit

`@rdlabo/ionic-angular-kit` ofrece almacenamiento y componentes superpuestos con comprobación de tipos, además de adaptadores de Ionic Signal Forms para aplicaciones de Ionic Angular. La aplicación que consume el paquete se encarga de las pantallas específicas del producto, las políticas de dominio y las traducciones.

```sh
npm install @rdlabo/ionic-angular-kit
```

## Primera prueba: guarda una preferencia

En una aplicación Ionic Angular ya existente, integre el proveedor de almacenamiento de Ionic en la configuración de la aplicación. No reemplace a los demás proveedores.

```ts
import { importProvidersFrom, type ApplicationConfig } from '@angular/core';
import { IonicStorageModule } from '@ionic/storage-angular';

export const appConfig: ApplicationConfig = {
  providers: [importProvidersFrom(IonicStorageModule.forRoot({ name: '__mydb' }))],
};
```

Luego, agregue este componente independiente:

```ts
import { Component, inject, signal } from '@angular/core';
import { IonButton } from '@ionic/angular';
import { disableHandler, KitStorageService } from '@rdlabo/ionic-angular-kit';

@Component({
  selector: 'app-preferences-demo',
  imports: [IonButton],
  template: `<ion-button type="button" (click)="disableHandler($event, save())">Save preference</ion-button>
    <p>{{ result() }}</p>`,
})
export class PreferencesDemo {
  private readonly storage = inject(KitStorageService);
  readonly result = signal('');
  readonly disableHandler = disableHandler;

  async save(): Promise<void> {
    await this.storage.set('theme', 'dark');
    this.result.set((await this.storage.get<string>('theme')) ?? '');
  }
}
```

Muestra `<app-preferences-demo>` en una página existente. Si la página es standalone, añade `PreferencesDemo` a sus `imports`. Pulsa «Save preference» para que aparezca `dark`. `KitStorageService` inicializa el almacenamiento automáticamente.

## Requisitos

| Paquete                                         | Versión compatible |
| ----------------------------------------------- | ----------------- |
| Angular                                         | 21.x–22.x         |
| Ionic Angular                                   | 9.x               |
| RxJS                                            | 7.8.x             |
| Capacitor Core, App, Haptics, Keyboard, Network | 7.x–8.x           |
| Versión mínima de iOS/iPadOS                    | 16.4 o posterior     |

El paquete central declara `@ionic/storage-angular`, así como Capacitor Core, App, Haptics, Keyboard y Network como pares necesarios. Es importante mantener versiones compatibles instaladas, incluso cuando una aplicación utiliza solo una parte de los componentes del paquete central. Las aplicaciones nativas que utilizan `/offline` deben instalar y configurar además `@capacitor-community/sqlite`, de manera que coincida con la versión principal de Capacitor. Este componente es propiedad de la aplicación, y no es instalado por el kit.

Firebase, el inicio de sesión con proveedores externos, Live Update, Preferences, Status Bar, las reseñas en la aplicación y las funciones de impresión y PDF tienen dependencias pares opcionales. Instala solo las que correspondan a los puntos de entrada secundarios que utilices y respeta el intervalo de versiones compatible con cada plugin. Algunos plugins opcionales solo admiten Capacitor 8.

El punto de entrada `/auth-firebase/google` utiliza `@capawesome/capacitor-google-sign-in` 0.1.x. Por lo tanto, requiere que Capacitor esté en la versión 8. Las aplicaciones que todavía utilizan Capacitor 7 pueden seguir utilizando el conjunto de herramientas básicas y otros puntos de entrada compatibles, pero no pueden utilizar este punto de entrada de Google.

Instala solo el plugin nativo que corresponda al punto de entrada del proveedor que importes. `/auth-firebase/social` está obsoleto pero se conserva por compatibilidad: reexporta los proveedores de Apple y Facebook y por ello requiere ambos plugins. Puedes migrar las importaciones a `/auth-firebase/apple` y `/auth-firebase/facebook` cuando te convenga. Esta versión no elimina el punto de entrada anterior. `/auth-firebase/internal` es la implementación compartida independiente del proveedor que emplean esos puntos de entrada. No forma parte de la API admitida para las aplicaciones.

Los callbacks de inicio de sesión con proveedores externos fijan la identidad de la solicitud mediante el `user` autenticado incluido en el resultado correcto. Los fallos de `before` o `success` (y de `exchange` en Google) se notifican a `error`, devuelven `{ status: false }` y siempre ejecutan `finally`. Si falla el propio `error` o `finally`, la llamada se rechaza. La implementación nativa de Apple se ejecuta solo en iOS. En la web se utiliza la ventana emergente de Firebase. Una cancelación solo se clasifica como tal si el adaptador nativo conserva el código de cancelación. Los errores nativos desconocidos se clasifican como `other`. No deduzcas que se canceló la operación a partir del mensaje traducido.

## Puntos de entrada

| Importación                                             | Responsabilidad                                                                     |
| -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-kit`                        | Almacenamiento, superposiciones, seguridad, HTTP, tiempo real, directivas, teclado y utilidades.     |
| `@rdlabo/ionic-angular-kit/offline`                | **Experimental.** Replicación local de alcance limitado, salida de correo electrónico, pull, reproducción y políticas de solicitud. |
| `@rdlabo/ionic-angular-kit/theme`                  | Se mantiene el tema de luz/oscuridad y la sincronización de la barra de estado nativa.                              |
| `@rdlabo/ionic-angular-kit/forms`                  | Texto de error Ionic y clases de estado para Angular Signal Forms                        |
| `@rdlabo/ionic-angular-kit/review`                 | Se restringen las solicitudes de revisión dentro de la aplicación.                                            |
| `@rdlabo/ionic-angular-kit/printer`                | DOM a PNG, etiquetas para hermanos, y ayudas para PDF                                         |
| `@rdlabo/ionic-angular-kit/auth-firebase`          | Configuración de dependencias de Firebase y flujos de autenticación                                |
| `@rdlabo/ionic-angular-kit/auth-firebase/apple`    | Inicio de sesión/link de Apple (solo con el plugin propio de Apple).                                         |
| `@rdlabo/ionic-angular-kit/auth-firebase/facebook` | Inicio de sesión en Facebook, enlace para iniciar sesión o salida de la cuenta (solo con el plugin de Facebook propio).                              |
| `@rdlabo/ionic-angular-kit/auth-firebase/google`   | Inicio de sesión nativo en Google, vinculación de sesiones en Firebase, y salida del sistema.                  |
| `@rdlabo/ionic-angular-kit/auth-firebase/social`   | **Desactivado; se mantiene por motivos de compatibilidad.** Ayudas de Apple/Facebook.                 |
| `@rdlabo/ionic-angular-kit/app-update`             | Las actualizaciones de Atomic Angular en el servicio-worker tienen efectos temporales.                                   |
| `@rdlabo/ionic-angular-kit/live-update`            | Proveedor de señal de preparación para Capawesome Live Update                                          |

Los puntos de entrada secundarios permiten aislar las dependencias nativas y las dependencias del SDK, de los archivos principales del software.

Todo el punto de entrada `/offline` es de carácter experimental y no está cubierto por la garantía de compatibilidad SemVer del kit. Sus API públicas, esquema de persistencia y comportamiento de sincronización pueden cambiar de manera incompatible en una versión menor o de actualización, antes de que se estabilice el sistema. Es importante fijar el kit a una versión específica al adoptarlo, y revisar la guía de migración antes de cada actualización.

## Configura solo lo que vayas a usar

La mayoría de las funciones exponen un proveedor, cuyas llamadas de retorno mantienen las rutas, las credenciales y los efectos secundarios del lado de la aplicación, fuera del kit. Comience por [Almacenamiento y Superposiciones](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/storage-overlays) y [Formularios](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms).

## Documentación

- [Almacenamiento y elementos superpuestos](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/storage-overlays)
- [Formularios](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms)
- [Comprueba la integración del kit con ESLint](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/eslint)
- [Autenticación y HTTP](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/auth-http)
- [Trabajo sin conexión y en tiempo real](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/offline-realtime)
- [Funciones opcionales](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/optional-features)

<!-- rdlabo-docs-omit -->

**Documentación completa:** [https://docs.rdlabo.dev/projects/ionic-angular-kit](https://docs.rdlabo.dev/projects/ionic-angular-kit)

<!-- /rdlabo-docs-omit -->
