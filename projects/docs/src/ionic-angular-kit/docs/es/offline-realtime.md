---
title: "Trabajo sin conexión y en tiempo real"
sourceRevision: "311e46b27e22e4b25c92874e38f9b6e753020bbad7bb65dc1b51e12a6f967758"
---
## Entorno de ejecución sin conexión con ámbito propio

> **Experimental:** todo el punto de entrada `@rdlabo/ionic-angular-kit/offline` es experimental y queda fuera de la garantía de compatibilidad SemVer del kit. Hasta que se estabilice, tanto sus API públicas como el esquema de persistencia y la sincronización pueden presentar cambios incompatibles en versiones menores o de parche. Fija una versión exacta al adoptarlo y revisa la guía de migración antes de actualizar.

El punto de entrada `/offline` ofrece una réplica local por usuario y partición, una bandeja de salida persistente, la descarga incremental de cambios mediante un cursor, la reproducción de operaciones en orden para cada agregado, políticas de mutación optimista e interceptación de solicitudes según las políticas configuradas.

Utiliza `mode: 'readCacheOnly'` para las cachés HTTP o las de fuentes externas. En iOS y Android, el modo sincronizado utiliza `@capacitor-community/sqlite` con cifrado. En la web falla de inmediato porque el entorno actual no dispone de un bloqueo para sincronizar las pestañas.

### Instala y registra el entorno de ejecución

Se debe proporcionar almacenamiento Ionic una vez, para la infraestructura de almacenamiento del kit. Las instalaciones de lectura en la web también lo utilizan como repositorio fuera de línea. Las aplicaciones sincronizadas nativas también utilizan la conexión a SQLite que se pasa al kit. La instalación de SQLite y la sincronización nativa son necesarias únicamente para las aplicaciones sincronizadas para iOS y Android.

```sh
npm install @ionic/storage-angular @capacitor-community/sqlite@^8
npx cap sync
```

El complemento de SQLite debe coincidir con Capacitor: utilice `@capacitor-community/sqlite@^7` en una aplicación de Capacitor 7, y `@^8` en una aplicación de Capacitor 8.

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite';
import { IonicStorageModule } from '@ionic/storage-angular';
import { kitAuthInterceptor } from '@rdlabo/ionic-angular-kit';
import { offlineInterceptor, provideOffline } from '@rdlabo/ionic-angular-kit/offline';

const sqliteConnection = new SQLiteConnection(CapacitorSQLite);

export const appConfig = {
  providers: [
    importProvidersFrom(IonicStorageModule.forRoot({ name: '__kit_storage' })),
    provideHttpClient(withInterceptors([offlineInterceptor, kitAuthInterceptor])),
    provideOffline({
      databaseName: 'product_offline',
      replicaSchema,
      sqliteConnection,
      createEncryptionKey: () => secureKeyStore.getOrCreateOfflineKey(),
      requestPolicies: [ProductReadPolicy],
      mutationPolicies: [ProductMutationPolicy],
      commandExecutor: ProductCommandExecutor,
      replicaPuller: ProductReplicaPuller,
      aggregateIntentProjector: ProductAggregateIntentProjector,
    }),
  ],
};
```

Registra `offlineInterceptor` antes de `kitAuthInterceptor`. Los adaptadores del producto gestionan la correspondencia de las URL y los DTO, los esquemas de réplicas, el almacenamiento de claves de cifrado, los protocolos de descarga de datos y comandos del servidor y la proyección optimista. El kit gestiona la persistencia, el aislamiento de sesiones, el orden FIFO, los reintentos y la reconciliación. Usa `databaseEncryption: false` solo si has decidido almacenar en texto plano la base de datos nativa. En los demás casos, el cifrado está habilitado y exige `createEncryptionKey` en la primera apertura.

Con `mode: 'readCacheOnly'`, omite las políticas de mutación, el ejecutor de comandos, el componente que descarga réplicas y el proyector de intenciones agregadas. La web admite este modo de caché de lectura mediante Ionic Storage. El modo sincronizado no se admite en la web mientras el repositorio no proporcione bloqueo entre contextos.

```ts
provideOffline({
  mode: 'readCacheOnly',
  databaseName: 'product_cache',
  databaseEncryption: false,
  replicaSchema,
  requestPolicies: [ProductReadPolicy],
});
```

La configuración de la memoria caché de la web no importa ni pasa la información relacionada con Community SQLite. `databaseEncryption: false` se establece de forma explícita, ya que SQLCipher solo aplica a el repositorio nativo.

El acceso fuera de línea, en modo de arranque en frío, solo restaura el manifiesto vinculado a un sujeto con autenticación no nula. El trabajo remoto se realiza de acuerdo con este orden:

1. Prepara la sesión remota verificada.
2. Publica el acceso `remote`.
3. Reanuda la descarga de cambios, la reproducción de las operaciones de la bandeja de salida y las tareas en tiempo real.

La función `createOfflineAuthBridge()` conecta esta ordenación con `provideKitAuth()`, manteniendo al mismo tiempo el consentimiento, la interfaz de usuario para errores y el intercambio de credenciales en la aplicación.

```ts
import { provideKitAuth } from '@rdlabo/ionic-angular-kit';
import { createOfflineAuthBridge, isOfflineFallbackError } from '@rdlabo/ionic-angular-kit/offline';

provideKitAuth(() => ({
  authState: () => auth.state$,
  ...createOfflineAuthBridge({
    exchange: async (context) => exchangeCredential(context),
    currentAuthSubject: () => auth.currentSubject(),
    isUnavailableError: isOfflineFallbackError,
    availability: () => auth.authorityAvailable$,
  }),
  redirects,
}));
```

Al salir explícitamente de la sesión, primero se elimina `KitAuthAccessService`. Luego, se espera a que se complete la limpieza de la sesión en línea. De esta manera, las licencias en curso se anulan antes de que los datos del usuario se eliminen.

### Estrategias para las solicitudes de lectura

Un `OfflineRequestPolicy` convierte una solicitud GET correspondiente en un estado de `kind: 'read'`. Además, genera una función `readLocal()` y, opcionalmente, una función compartida `projectResponse()`. La propiedad `readStrategy` controla cómo se lleva a cabo el procesamiento de la solicitud.

| Estrategia        | Comportamiento                                                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `network-first` | Por defecto, se utiliza el transporte primero; en caso de que haya un error de transporte en línea o no se pueda utilizar el transporte, se recurrió a la respuesta local.                                   |
| `local-first`   | Comienza con el trabajo local y, posteriormente, con el trabajo a distancia. Primero se emite una respuesta local que sea útil, y luego se realiza la revalidación a distancia.                                      |
| `fastest-first` | Emite la respuesta que se encuentre disponible primero. Después de un ganador local, se realiza una validación remota. En caso de un ganador remoto, se cancela la lectura local, que es más lenta. |
| `local-only`    | Nunca se inicia el transporte HTTP. Se utiliza para identidades provisionales que no pueden existir de forma remota.                                                       |

`local-first` y `fastest-first`, que son métodos que producen resultados locales, pueden emitir dos veces. Es necesario mantener el observable HTTP suscrito mediante revalidación. `firstValueFrom()` y `take(1)` cancelan el proceso de transmisión después de la primera emisión. Se deben utilizar `offlineReadEmission()` y `shouldCommitOfflineCollection()` cuando el estado de la IU necesite distinguir entre una colección remota completa y una instantánea local incompleta.

La función `projectResponse(response, source)` se ejecuta tanto en respuestas remotas como locales. Persiste solo cuando `source === 'remote'`. Se debe establecer el valor `serializeResponseProjection: true` cuando el proyector realice operaciones de lectura únicamente, y estas operaciones deben esperar a que se produzcan las mutaciones en la réplica. No se debe activar este valor cuando el proyector inicia una mutación en la réplica; en lugar de eso, se debe utilizar la función `OfflineSyncService.runSerializedReplicaMutation()` para realizar operaciones de lectura/derivación/escritura.

### Mutaciones persistentes y altas inmediatas con identificadores generados

Las políticas de mutación preparan el objeto `HttpResponse` de forma optimista. La implementación del producto debe agregar el intent correspondiente antes de devolverlo. La función `enqueue()` genera, por defecto, un UUID. Es necesario proporcionar un `commandId` estable cuando el código del producto deba relacionar el intent con el trabajo circundante, o enviar inmediatamente una identidad recién generada. Kit preserva esa identidad incluso durante los intentos de transporte.

Si una escritura enviada en primer plano puede haber llegado al servidor, pon en la cola el contenido original con su `commandId` original y `serverCommitUnknown: true`. Si el servidor ha pedido una espera, pasa en `retryAt` la hora del siguiente intento, expresada en milisegundos desde la época Unix. Kit guarda la indicación de resultado incierto y la hora del reintento en la misma transacción que la actualización optimista.

```ts
import type { OfflineGeneratedCommandLocator } from '@rdlabo/ionic-angular-kit/offline';

const commandId = crypto.randomUUID();
const localId = crypto.randomUUID();

await offlineSync.enqueue(
  {
    commandId,
    scopeId,
    aggregateType: 'photo',
    identity: { kind: 'generated', localId },
    operation: 'create',
    payload: createPayload,
  },
  { flush: false },
);

const locator = {
  scopeId,
  sourceKey: 'photo',
  localId,
} satisfies OfflineGeneratedCommandLocator;

const remoteId = await offlineSync.sendGeneratedCommandNow(commandId, locator);
```

El segundo argumento tiene el tipo `OfflineGeneratedCommandLocator`. La función `sendGeneratedCommandNow()` está diseñada de tal manera que se limite únicamente al primer intent pendiente de un nuevo agregado generado, sin que haya una identificación remota confirmada. Se omite el proceso normal de extracción de datos antes de enviarlos, y se realiza el proceso de confirmación local de los datos enviados. Cuando se obtiene una identificación remota confirmada, se programa el proceso de reconciliación de datos en segundo plano. La función devuelve `null` cuando el transporte no está disponible o cuando no se produce ninguna identificación confirmada. Si se obtiene un resultado de tipo `blocked_auth`, `rejected` o `conflict`, se genera una excepción `OfflineImmediateCommandRejectedError`. Los agregados existentes y los intentes posteriores deben utilizar la función `flush()`, para que el mecanismo de conflicto de extracción de datos permanezca activo.

Los payloads de comandos deben ser serializables en formato JSON, sin pérdida de datos. Los IDs de los comandos asignados por el llamador deben contener de 1 a 255 caracteres, y no deben ser reutilizados durante el período de idempotencia y retención de identidades. Kit solo puede rechazar las colisiones con comandos que todavía se conservan localmente; el servidor puede, sin embargo, eliminar las ID duplicadas después de que el comando local haya sido reconciliado y eliminado.

### Alcance de las garantías de coherencia del repositorio

Trate a `OfflineSyncService` como el responsable de las mutaciones del producto. Para las operaciones de lectura, derivación o escritura de un producto, utilice `runSerializedReplicaMutation()`. En su callback, utilice únicamente el repositorio proporcionado y complete la escritura utilizando `transactReplica()` de ese repositorio. No inicie ninguna otra mutación dentro de `OfflineSyncService` ni ningún otro proceso de coordinación. Comunique las filas de réplica, las órdenes de Outbox, los cursores y los cambios relacionados con la atención al proceso de extracción de datos en esa transacción.

Para obtener una instantánea de múltiples consultas de solo lectura, utilice `repository.runReadSnapshot()`. Realice todas las consultas a través del lector proporcionado. No modifique el repositorio ni utilice otro método `runReadSnapshot()` dentro de esa función de callback. Los métodos `replaceCommand()`, `removeCommand()`, `putPullAttention()` y `removePullAttention()` ya están obsoletos; utilice los campos correspondientes `putCommands`, `removeCommandIds`, `putPullAttentions` y `removePullAttentions` de `transactReplica()`.

### Rutas autenticadas de carga diferida

Se debe utilizar `provideRouteScopedOffline()` cuando la ejecución en modo sin conexión y el esquema del producto no deben entrar en el gráfico de aplicaciones no autenticadas. A diferencia de la API `provideOffline()`, este proveedor especifico para rutas crea instancias aisladas del servicio Kit, y no las inicia automáticamente. Esto permite que el producto pueda completar la recuperación de los datos antes de abrir SQLite o IndexedDB.

```ts
import { inject } from '@angular/core';
import type { CanActivateFn, Routes } from '@angular/router';
import { OfflineRouteInitializerService, provideRouteScopedOffline } from '@rdlabo/ionic-angular-kit/offline';

const offlineReadyGuard: CanActivateFn = async () => {
  const offlineRouteInitializer = inject(OfflineRouteInitializerService);
  await recoverProductOwnedLocalReset();
  await offlineRouteInitializer.initialize();
  return true;
};

export const routes: Routes = [
  {
    path: '',
    providers: [provideRouteScopedOffline(options)],
    canActivate: [offlineReadyGuard],
    children: [
      {
        path: '',
        canActivate: [authorizedGuard],
        loadComponent: () => import('./authenticated.page').then((module) => module.AuthenticatedPage),
      },
    ],
  },
];
```

Se debe utilizar una línea de ruta de tipo “padre/hijo” cuando la autorización depende del estado inicial del puente en modo offline. No se debe confiar en el orden de los guardias declarados en el mismo array `canActivate`.

Se debe mantener la función `provideOffline()` para las instalaciones raíz existentes. Mover a un nuevo proveedor es una decisión de diseño de la aplicación; adoptar la nueva API no constituye un requisito para la migración.

### Aplaza el trabajo remoto hasta que se muestre el contenido autenticado

Las aplicaciones gestionadas por ruta solo pueden abrir el subsistema local en la ruta de activación. Después de que se haya renderizado el primer contenido útil, se reanuda el transporte de Outbox. Las aplicaciones existentes mantienen el comportamiento de bloqueo, a menos que opten por activar ambas configuraciones.

```ts
const offlineReadyGuard: CanActivateFn = async () => {
  await inject(OfflineRouteInitializerService).initialize({ remote: 'deferred' });
  return true;
};

createOfflineAuthBridge({
  exchange,
  currentAuthSubject,
  isUnavailableError,
  resumeMode: 'background',
  beforeRemoteResume: () => authenticatedContentReady.wait(),
});
```

`activate` sigue instalando la identidad verificada en remoto y comprobando la vigencia de su concesión antes de que el guard permita el acceso. Solo se aplaza `resumeRemoteSession()`. Conserva `resumeMode: 'blocking'` cuando sea necesario realizar la primera descarga o reproducir la Outbox antes de renderizar la ruta con seguridad. La promesa que señala que el contenido está listo debe tener una alternativa con un plazo limitado: un enlace profundo que no muestre el contenido principal no debe suspender indefinidamente el transporte. Llama siempre a `startRemoteRuntime()` al cruzar ese mismo límite, incluso si el intercambio de credenciales acaba recurriendo al acceso local. Así se activa la detección de red y una sesión iniciada sin conexión puede recuperarse en cuanto vuelva a haberla. Inicia el temporizador de la alternativa solo después de conceder el acceso local. Si lo inicias en el inicializador local, el entorno remoto podría arrancar mientras sigue pendiente un intercambio de credenciales lento.

## Conexión en tiempo real

Crea una subclase de `KitRealtimeConnection` para indicar cuándo debe establecerse la conexión y proporcionar destinos `{ url, protocols }`. El kit gestiona la suspensión según el estado en primer plano y la red, la reconexión por destino, los reintentos con espera exponencial, la detección mediante ping/pong, el marcado de mensajes propios devueltos por el servidor y la señal de resincronización `reconnected$`.

Use `kitRealtimeProtocols()` para transmitir la autenticación y el identificador `KIT_REALTIME_CLIENT_ID` en los subprotokolos WebSocket, en lugar de utilizar parámetros URL. Los clientes autenticados que son capaces de funcionar fuera de línea deben establecer la opción `requireRemoteAccess: true`; de lo contrario, los sockets permanecerán cerrados en los modos `none` y `local`.

## Generaciones de almacenamiento que pueden descartarse

`OfflineStorageLifecycle` es una alternativa explícita para mantener las migraciones de datos locales. No cambia el protocolo de comunicación y nunca restaura el almacenamiento en respuesta a errores generales. Los productos deben activar esta opción con `discardPendingCommands: true`. Toda la réplica configurada, los cursores, las instantáneas locales y los datos que aún no han sido enviados al destino final son considerados “disponibles para eliminación”. La autenticación y las preferencias no relacionadas permanecen fuera de los objetivos de limpieza. La repoblación requiere conectividad.

Se crea una instancia del ciclo de vida para el proceso de inicio, y se pasa esa misma instancia como `storageLifecycle` a `provideOffline` / `provideRouteScopedOffline`. Se espera a que se ejecute `prepare()` antes de construir los servicios del producto que involucan la apertura de la base de datos. Kit también gestiona la inicialización del repositorio a través de esta instancia. `reload-required` no es una autorización para abrir el repositorio: se muestra la interfaz de restauración/actualización del producto, se llama a `requestRebuildAfterBootstrap(waitUntilReady, location)`, y se resume el proceso solo después de una reinicio completo. El hook `beforeCleanup` puede confirmar que el producto está listo para la actualización en tiempo real, antes de que se realice la eliminación de los archivos. Kit no depende del plugin Live Update, ni proporciona mensajes o navegación para el producto.

El punto de entrada ligero `@rdlabo/ionic-angular-kit/offline/storage-generation` exporta la función `inspectOfflineStorageGeneration` para las protecciones de inicio, sin necesidad de cargar el tiempo de ejecución fuera de línea de forma inmediata. Los valores de generación y las claves de marcadores son propiedad del producto. SeatKeep mantiene su identidad `OFFLINE_SCHEMA_VERSION:schemaHash`; Winecode mantiene la generación `4` y sus claves existentes. Los marcadores coincidentes se aceptan sin necesidad de eliminar datos o forzar un reinicio solo en caso de migración. Los cambios en el esquema local deben modificar la generación configurada; no se deben cambiar `wireProtocol`, a menos que el contrato del servidor sea incompatible. Para mantener una generación numérica explícita, es necesario que el producto la actualice cuando cambia la forma de almacenamiento local.

La lista de destinos nativos incluye únicamente bases de datos que son compatibles con el ciclo de vida de conexión existente. El archivo `additionalCleanup` se refiere a otras bases de datos o archivos de medios. Una reinstalación pendiente puede continuar incluso si hay fallos en la eliminación de datos o en la limpieza de archivos. La finalización de la reinstalación se registra solo después de que se complete toda la limpieza. En el modo diferido, se puede realizar una instalación nueva sin necesidad de cargar nuevamente los datos, siempre y cuando no exista ninguna base de datos objetivo.

En la web se requiere Web Locks, que exige un contexto seguro. Todos los entornos participantes utilizan un bloqueo compartido por el origen para el espacio de nombres `offline:` existente. La preparación y las escrituras son exclusivas, y las lecturas pueden ser concurrentes. Dentro del bloqueo, el repositorio valida la generación y la revisión de restablecimiento. Un entorno obsoleto lanza `OfflineStorageGenerationChangedError` antes de acceder a los datos reconstruidos, incluso tras un restablecimiento manual de la misma generación. La aplicación debe volver a cargarlo. Si Web Locks no está disponible, la operación falla antes de borrar datos. No se recurre a un bloqueo inseguro por pestaña. La nueva biblioteca no puede impedir el acceso de clientes antiguos que carezcan de este protocolo: durante el despliegue hay que sustituir o recargar esas pestañas.

Comandos de validación:

- `npm test -- --project kit --include='../offline/src/lib/offline-storage-lifecycle.spec.ts'`
- `npm run test:storage-lifecycle:browser` (en modo sin interfaz gráfica, con Chromium; dos páginas de origen mismo).

La prueba en el navegador ejecuta el ciclo de vida real, utilizando Web Locks y un pequeño adaptador de localStorage. Las pruebas de integración del repositorio cubren por separado el límite de KitStorageService y las lecturas/escrituras del repositorio que son incorrectas.
