---
title: "API"
sourceRevision: "89be634b5c3a66101563f143ed2e301d3358ab328d16322ba02c97c609f8ef8f"
---
Puntos de entrada públicos de `@rdlabo/ionic-angular-kit` v22.0.11. Las guías específicas explican el ciclo de vida y los requisitos de integración. Aquí puedes consultar qué ruta del paquete corresponde a cada familia de API.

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

En una escritura con clave, usa `isWriteOutcomeUnknown(error)` para comprobar si el servidor puede haber aplicado el cambio. `parseRetryAfterMs(error)` convierte en milisegundos la espera indicada en la cabecera `Retry-After`, ya sea en segundos o como fecha HTTP. Devuelve `null` si la cabecera falta o su valor no es válido.

## Puntos de entrada opcionales

#### `module` @rdlabo/ionic-angular-kit/offline

API para el repositorio sin conexión, la réplica sincronizada, la cola de operaciones pendientes de envío (Outbox), las políticas de solicitudes, el esquema, la identidad y la recuperación. Usa `provideOffline` o sus variantes especializadas para configurar estas dependencias.

`OfflineStorageLifecycle` y `OfflineStorageGenerationChangedError` gestionan las generaciones de almacenamiento que la aplicación declara descartables. Consulta [Almacenamiento sin conexión y en tiempo real](/docs/offline-realtime).

Para pasar una escritura en primer plano a la cola de salida, incluye el contenido y el `commandId` originales en `EnqueueOfflineCommand`. Activa `serverCommitUnknown` si el servidor puede haber aplicado la escritura. Indica en `retryAt` el primer instante en que se permite un reintento automático, en milisegundos desde la época Unix. Al reenviar el comando, `offlineCommandWithBaseRevision` conserva su revisión original si el envío está en curso o el servidor ya puede haber aplicado el cambio.

Si una escritura depende de un comando anterior de otro agregado, implementa el método opcional `OfflineCommandExecutor.blockedByEarlierCommands`. Recibe el comando que se quiere enviar, los comandos anteriores de otros agregados aún sin confirmar y un `OfflineRepositoryReader`. Usa ese lector para las consultas y devuelve true para posponer el envío. Kit comprueba las dependencias tanto al reservar un comando para su envío como al programar los reintentos.

Cuando la cola de salida lee un comando que una versión anterior había marcado como rechazado definitivamente tras un error HTTP 408, permite reintentarlo con la misma clave y considera desconocido el resultado en el servidor.

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

La función `inspectOfflineStorageGeneration` verifica los marcadores de almacenamiento durante el inicio del programa, sin cargar de forma inmediata el entorno de ejecución en modo offline.

#### `module` @rdlabo/ionic-angular-kit/forms

`KitIonicFormField`, `provideKitIonicSignalForms`, `kitDefaultSignalFormErrorMessage`, `KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER` y `KitSignalFormErrorMessageResolver` adaptan Signal Forms de Angular 22 a los controles de Ionic. Consulta [Formularios](/docs/forms).

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Proveedores de autenticación de Firebase y funciones tipadas para iniciar sesión, crear o vincular cuentas, volver a autenticarse, realizar verificaciones, gestionar contraseñas y actualizar cuentas.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Funciones auxiliares para iniciar sesión con Apple y vincular la cuenta, con sus tipos de respuesta y opciones.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Ayudas para el inicio de sesión en Facebook, la vinculación y el cierre de sesión, junto con los tipos de respuestas y opciones disponibles.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Funciones para iniciar sesión en Google mediante una ventana emergente o el flujo nativo, vincular la sesión de Firebase y cerrar sesión, con sus tipos de respuesta y opciones.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**Obsoleto. Se conserva por compatibilidad.** Funciones auxiliares de autenticación social con Apple y Facebook, y tipos de sus respuestas y opciones. Usa los puntos de entrada específicos de cada proveedor. Este punto de entrada combinado requiere ambos plugins.

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate` y `KitAppUpdateService` coordinan las actualizaciones del Service Worker de Angular.

#### `module` @rdlabo/ionic-angular-kit/live-update

`provideLiveUpdateReadiness` coordina cuándo está lista la aplicación durante el arranque de Live Update.

#### `module` @rdlabo/ionic-angular-kit/printer

Diseño en formato PDF, conversión de DOM a PNG, vista previa, descarga, rotación, tamaño de papel, y herramientas de configuración para la impresión de Brother.

#### `module` @rdlabo/ionic-angular-kit/review

Usa `kitRequestReview` para solicitar el diálogo nativo de valoración de la aplicación. `KitRequestReviewOptions` define sus opciones.

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme` y `KitThemeController` permiten guardar la selección de tema. `KitThemeConfig` y `KitThemeMode` definen los tipos de configuración y modo.
