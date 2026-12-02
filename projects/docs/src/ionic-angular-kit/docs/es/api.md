---
title: "API"
sourceRevision: "d179539904ee32dc277d263f4f01a6f54bd3a81ba0b386d6f2fbb05f61b11add"
---
Puntos de entrada públicos de `@rdlabo/ionic-angular-kit` v22.0.8. Las guías específicas explican el ciclo de vida y los requisitos de integración. Aquí puedes consultar qué ruta del paquete corresponde a cada familia de API.

## Funcionalidad principal

#### `module` @rdlabo/ionic-angular-kit

| Familia de API     | Principales exportaciones                                                   | Guía                                          |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| Almacenamiento        | `KitStorageService`, `kitClearStoragePreservingKeys`                | [Almacenamiento y elementos superpuestos](/docs/storage-overlays) |
| Superposición        | `provideKitOverlay`, `KitOverlayController`, `KitLoadingController` | [Almacenamiento y elementos superpuestos](/docs/storage-overlays) |
| Autenticación | `provideKitAuth`, funciones de protección, `KitAuthAccessService`           | [Autenticación y HTTP](/docs/auth-http)     |
| HTTP           | `provideKitHttp`, `kitAuthInterceptor`, `KIT_SKIP_ERROR_NOTIFICATIONS`                              | [Autenticación y HTTP](/docs/auth-http)     |
| En tiempo real       | `KitRealtimeConnection`, `KitRealtimeLivenessWatchdog`              | [Trabajo sin conexión y en tiempo real](/docs/offline-realtime) |

`KitAuthLoginExchange` y `kitPreloadAuthLoginForNavigation` comparten las solicitudes de inicio de sesión. Consulte [Autenticación y HTTP](/docs/auth-http).

## Puntos de entrada opcionales

#### `module` @rdlabo/ionic-angular-kit/offline

Repositorio fuera de línea, réplica sincronizada, área de envío de solicitudes, políticas de solicitud, esquema, identidad y API de recuperación. Se puede utilizar `provideOffline` o sus variantes relacionadas como raíz de composición.

`OfflineStorageLifecycle` y `OfflineStorageGenerationChangedError` gestionan las generaciones de almacenamiento que pueden utilizarse de forma explícita. Consulte [Almacenamiento fuera de línea y en tiempo real](/docs/offline-realtime).

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

La función `inspectOfflineStorageGeneration` verifica los marcadores de almacenamiento durante el inicio del programa, sin cargar de forma inmediata el entorno de ejecución en modo offline.

#### `module` @rdlabo/ionic-angular-kit/forms

`KitIonicFormField`, `provideKitIonicSignalForms`, `kitDefaultSignalFormErrorMessage`, `KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER` y `KitSignalFormErrorMessageResolver` adaptan Signal Forms de Angular 22 a los controles de Ionic. Consulta [Formularios](/docs/forms).

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Proveedores de autenticación de Firebase y funciones tipadas para iniciar sesión, crear o vincular cuentas, volver a autenticarse, realizar verificaciones, gestionar contraseñas y actualizar cuentas.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Ayudas para el inicio de sesión en Apple, así como para vincular los tipos de respuestas y opciones.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Ayudas para el inicio de sesión en Facebook, la vinculación y el cierre de sesión, junto con los tipos de respuestas y opciones disponibles.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Inicio de sesión nativo en Google, vinculación de sesiones en Firebase, y herramientas para cerrar sesiones, junto con los tipos de respuestas y opciones disponibles.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**Obsoleto. Se conserva por compatibilidad.** Funciones auxiliares de autenticación social con Apple y Facebook, y tipos de sus respuestas y opciones. Usa los puntos de entrada específicos de cada proveedor. Este punto de entrada combinado requiere ambos plugins.

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate` y `KitAppUpdateService` son servicios que permiten la coordinación de las actualizaciones en el servicio Angular.

#### `module` @rdlabo/ionic-angular-kit/live-update

Se necesita definir la propiedad `provideLiveUpdateReadiness`, con el fin de coordinar el estado de preparación para el inicio del proceso de actualización en vivo.

#### `module` @rdlabo/ionic-angular-kit/printer

Diseño en formato PDF, conversión de DOM a PNG, vista previa, descarga, rotación, tamaño de papel, y herramientas de configuración para la impresión de Brother.

#### `module` @rdlabo/ionic-angular-kit/review

`kitRequestReview` y `KitRequestReviewOptions`: para los prompts de revisión nativos.

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme`, `KitThemeController`, `KitThemeConfig` y `KitThemeMode` son componentes que se utilizan para manejar la selección de temas. Estos componentes permiten que los temas sean almacenados de manera persistente.
