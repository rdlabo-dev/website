---
title: "Enlaces de Cloudflare"
sourceRevision: "d2281b85316376b091f522dc4555cec2c9a9be37939842b2f06daac4bb56a696"
---
# Enlaces de Cloudflare en Capacitor

Se trata de la distribución de solicitudes HTTP, no de una implementación de servicios de Cloudflare por parte del cliente. La construcción detecta las dependencias en la nube y envía la solicitud original al Worker ya desplegado **antes de que se ejecuten los manejadores de la aplicación local**. El Worker utiliza sus propias conexiones, credenciales, RPC, almacenamiento y ciclo de vida. No existe un proxy de conexión público genérico, ni un paquete de credenciales para el cliente, ni opciones de reintento automático, ni colas en modo fuera de línea.

## Servicios remotos

Además de D1, Hyperdrive, R2, Service Bindings y Queue Producers, los plugins Vite y esbuild también detectan estas declaraciones de Wrangler.

| Servicio                                          | Configuración que contiene el nombre del enlace               |
| ------------------------------------------------ | ------------------------------------------------------- |
| Durable Objects (incluidos los espacios de nombres de Container) | `durable_objects.bindings[].name`                       |
| Workers AI                                       | `ai.binding`                                            |
| Vectorize                                        | `vectorize[].binding`                                   |
| AI Search                                        | `ai_search[].binding`, `ai_search_namespaces[].binding` |
| Workflows                                        | `workflows[].binding`                                   |
| Analytics SQL                                    | `analytics.binding`                                     |
| Analytics Engine                                 | `analytics_engine_datasets[].binding`                   |
| Browser Run                                      | `browser.binding`                                       |
| Images                                           | `images.binding`                                        |
| Stream / Media Transformations                   | `stream.binding`, `media.binding`                       |
| Rate Limiting                                    | `ratelimits[].name`                                     |
| mTLS                                             | `mtls_certificates[].binding`                           |
| Secrets Store                                    | `secrets_store_secrets[].binding`                       |
| Envío de correos electrónicos                                    | `send_email[].name`                                     |
| Workers for Platforms                            | `dispatch_namespaces[].binding`                         |

Se soportan los formatos JSON, JSONC y TOML, así como los entornos de nombres específicos. Al igual que con los enlaces de servicio existentes, se consideran los nombres de todos los entornos de manera conservadora. El entorno en el que se ejecuta el Worker determina qué recursos se ejecutarán. La opción `remote: false` de Wrangler no hace que el servicio en la nube sea local en Capacitor. Los IDs de recursos, los nombres de modelos/index, los certificados y los valores secretos no se copian de Wrangler al cliente.

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  workerConfig: "wrangler.jsonc", // opcional si se detecta automáticamente
  remoteBindings: ["PAYMENT_SECRET", "FUTURE_SERVICE"],
});
```

La propiedad `remoteBindings` incluye nombres únicamente relacionados con el servidor, incluyendo secretos comunes que no están listados en Wrangler, así como enlaces configurados por otras herramientas. No reemplaza la detección de servicios conocidos. Un nombre no puede aparecer también en `localBindings`. Configure `baseURL` con la URL del worker HTTPS desplegado; `remote.origin` solo se utiliza para anular el origen del servidor. No se deben introducir secretos del servidor a través de `env` del cliente o de los parámetros definidos por el bundler.

Los objetos de configuración desconocidos que contienen `binding`, o las entradas `bindings` anidadas que utilizan `name` (por ejemplo, `unsafe.bindings`), fallarán en la construcción, a menos que sus nombres estén explicitamente listados en `remoteBindings`. Se trata de una detección estructural, no de una validación completa del esquema de Wrangler. Los formatos de declaración arbitrarios y los secretos configurados únicamente en el panel de control todavía requieren nombres explícitos. Los valores de `vars` y `define` no se interpretan como declaraciones de binding, ni se copian en el entorno.

Si una solicitud utiliza un enlace remoto, se ejecuta íntegramente en remoto, aun cuando el mismo controlador lea también de KV configurado como local. Toda la solicitud utiliza las instancias en la nube. La alternativa conservadora de mantener el Worker completo en remoto conserva el estado compartido, las exportaciones adicionales, el middleware y el tratamiento de errores. Consulta el informe `workers-capacitor-server.json` generado.

### Elección del modo de ejecución

Los plugins de Vite y esbuild aceptan dos formas de `execution`: un modo para todo el Worker (`"network"` o `"local"`) o un array de permisos por ruta. Configura esta opción en el plugin de compilación. La llamada `workersCapacitor()` del entorno de ejecución no la admite.

| Forma                                        | Comportamiento                                                                                                                                                        |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `execution: "network"` (por defecto)            | Ejecute todo el trabajo en el servidor donde se ha implementado. Su implementación está excluida del gráfico de trabajo del cliente.                                                  |
| `execution: [{ method: "GET", path: "/" }]` | Se permiten las implementaciones de rutas seleccionadas, así como las dependencias que se mantienen para que puedan ser enviadas al dispositivo. Las dependencias del servidor y los límites inciertos siguen manteniendo que las solicitudes sean enviadas de forma remota. |
| `execution: "local"`                        | Se permite la distribución de todo el “Worker” y sus dependencias. Está diseñado para aplicaciones independientes. No se realiza ningún análisis de división de rutas, ni se proporciona una función de fallback automática en caso de fallos.  |

Comience con la entrada existente de Worker y su URL HTTPS desplegado, que se denomina `baseURL`. No es necesario realizar ninguna clasificación de rutas para que la aplicación funcione en Capacitor. Los activos de clientes públicos pueden seguir almacenarse localmente mientras que Worker se ejecuta de forma remota. Una vez que la aplicación funcione, seleccione explícitamente las rutas que podrían distribuirse si fuera necesario ejecutar la aplicación localmente. Un prefijo REST API como `/api/` no garantiza que otras rutas no contengan datos privados.

Para un Worker independiente, cuyo total de recursos se puede enviar directamente al dispositivo:

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  execution: "local",
});
```

Esta forma funciona sin el análisis de rutas de Hono. Rechaza las conexiones configuradas únicamente para servidores, así como los requisitos relacionados con el ciclo de vida del sistema. Tampoco emula a D1 o Firebase Admin, ni verifica cada credencial no declarada, ni garantiza la compatibilidad en tiempo de ejecución.

### Selección de rutas locales

En el caso de una aplicación Hono ya existente, utilice un arreglo para permitir solo las rutas seleccionadas.

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  execution: [
    { method: "GET", path: "/" },
    { method: "*", path: "/app/*" },
  ],
});
```

La selección se realiza en el momento de la construcción, en relación con las registros de Hono, y no en relación con las URLs entrantes. El ejemplo permite estas implementaciones y las dependencias que se mantienen.

| Registro existente               | ¿Seleccionado?                                    |
| ----------------------------------- | -------------------------------------------- |
| `app.get("/", handler)`             | Sí                                          |
| `app.get("/app", handler)`          | Sí, como en Hono.                              |
| `app.get("/app/home", handler)`     | Sí                                          |
| `app.post("/app/notes", handler)`   | Sí                                          |
| `app.get("/app/news/:id", handler)` | Sí; Hono coincide con el valor real del parámetro. |
| `app.get("/application", handler)`  | No                                           |
| `app.get("/api/news", handler)`     | No                                           |

Autorizar una ruta no garantiza que se ejecute localmente. Las dependencias del servidor detectadas, el estado compartido y los handlers o middleware del servidor que se solapen pueden hacer que una ruta seleccionada siga ejecutándose en remoto. Las solicitudes desconocidas o no seleccionadas también siguen en remoto. Por eso, cuando configuras la ejecución con un array, siempre necesitas un destino remoto: un valor explícito de `remote.origin` o el origen de `baseURL`. Esto se aplica incluso si seleccionas todos los registros actuales. Un array vacío no autoriza ninguna ruta.

Revisa `remote` y `reason` en el archivo `workers-capacitor-server.json` generado, o en `workers-capacitor-d1.json` si la compilación solo utiliza D1. Se emite una advertencia si la selección no está vacía pero no hay controladores de solicitudes locales. Si en un grafo Hono analizable no coincide ningún registro admitido, la compilación falla. Si el grafo del Worker no es compatible, se ejecuta todo el Worker en remoto y se indica el motivo.

El entorno no crea rutas. `/app/missing` sigue siendo un recurso remoto, a menos que exista una registración permitida de Hono que coincida con él. Una registración de tipo “wildcard”, como `app.get("/app/*", handler)`, sigue utilizando las semánticas de solicitudes propias de Hono.

#### Sintaxis de rutas y métodos

- Una ruta registrada exacta, como `"/about"`, `"/posts/:id"` o `"/posts/:id{[0-9]+}"`, da permiso a ese registro. Hono se encarga de comprobar si la URL coincide.
- Un comodín al final de un prefijo literal, como `"/app/*"`, permite `/app` y las rutas registradas bajo `/app/`. No selecciona `/application` ni `/app-private`. Se admiten prefijos estáticos como `/v1.0/*` y `/@me/*`.
- `"*"` y `"/*"` seleccionan todas las rutas registradas compatibles.
- Una expresión `RegExp` de JavaScript, por ejemplo `{ method: "GET", path: /^\/pages\// }`, comprueba el texto registrado. Usa `^` y `$` si necesitas anclar la coincidencia. Cada búsqueda comienza en el índice cero, incluso cuando la expresión utiliza `g` o `y`. La expresión proporcionada se conserva sin cambios.
- Un método HTTP en mayúsculas selecciona los registros de ese método. `method: "*"` incluye todos los registros directos de métodos HTTP admitidos y `app.all()`, pero no concede por sí solo permiso al middleware. Hono conserva la semántica de las solicitudes, incluido el tratamiento de HEAD mediante GET cuando corresponda.

Los patrones también permiten que las registros añadidas en futuras versiones se puedan combinar con las ya existentes. El patrón `"*"` incluye las operaciones POST y DELETE en esos caminos. Se deben utilizar patrones más específicos cuando no se pretende permitir una distribución más amplia.

Hono admite la selección de rutas registradas directamente en el router exportado. OpenNext tiene un [perfil de compilación específico](opennext.md#route-execution) con restricciones de versión y rutas GET estáticas. Los permisos no se resuelven para las rutas montadas con `app.route()` ni para `basePath` o `on()`. La compilación no infiere relaciones de inclusión entre patrones arbitrarios de Hono: `"/posts/:id"` no concede permiso a un registro independiente `"/posts/:slug"` o `"/posts/123"`. Copia el patrón registrado o utiliza un comodín con prefijo literal.

#### Modo de Worker completo y selección de todas las rutas

`execution: [{ method: "*", path: "*" }]` sigue analizando y separando las rutas. Requiere una conexión remota y preserva los límites de los servidores detectados. `execution: "local"` distribuye toda la implementación de la aplicación sin realizar dicha analisis. No cambie a la opción `"local"` únicamente para evitar errores en la selección de rutas; esta opción permite distribuir toda la implementación de la aplicación de forma independiente.

#### Configuración de TypeScript

Ambos puntos de entrada de herramientas exportan los mismos tipos de datos.

```ts
import type { WorkerExecution } from "cf-workers-native/tooling/vite";

const execution = [
  { method: "GET", path: "/" },
  { method: "*", path: "/app/*" },
] as const satisfies WorkerExecution;
```

### Qué puede trasladarse al dispositivo

El propietario del dispositivo puede leer y modificar el código incluido, los mapas de fuente y los datos fijados. La ejecución de arrays es una autorización explícita para distribuir las implementaciones seleccionadas y sus dependencias conservadas. No se trata de un detector de autenticación ni de un escaneo de secretos. Un controlador que lee `settings.title` puede conservar datos privados en `settings`. Una verificación de token codificado de forma rígida puede distribuir tanto el token como los datos protegidos. Es importante mantener esas implementaciones en el servidor, en lugar de otorgarles permisos. Los métodos HTTP, la pureza, la salida HTML, `ssr: false` y el prerendering no garantizan que el código sea adecuado para su distribución.

Los enlaces de servidor, las dependencias de ejecución que no se pueden resolver, el estado mutable compartido y el enrutamiento incierto amplían el ámbito de ejecución remota. El middleware solo puede acompañar a una ruta seleccionada si siempre se limita a `await next()`. El resto del middleware se conserva en remoto junto con los controladores superpuestos. Los controladores personalizados para errores y rutas inexistentes mantienen la ejecución en remoto. La compilación elimina las implementaciones remotas y sus dependencias exclusivas antes de crear los mapas de código fuente del cliente.

Mantén los secretos fuera de `env` del cliente, las definiciones del empaquetador, `workerFiles` y los recursos públicos. Estas entradas quedan fuera de la exclusión de código fuente del Worker. Los recursos del cliente empaquetados por separado también eluden el enrutamiento y deben ser públicos. Ambas formas de ejecución siguen requiriendo autenticación y autorización en el servidor para las operaciones remotas. En modo de red, KV y ASSETS son remotos de forma predeterminada. Los demás modos requieren políticas de enlace explícitas cuando corresponda. Si la selección de rutas encuentra una estructura de Worker incompatible, recurre a la red. OpenNext cuenta con una [integración limitada de compilaciones generadas](opennext.md#route-execution). Los grafos no compatibles, incluidos los de Void, permanecen en remoto.

Las llamadas HTTP y RPC de objetos duraderos se manejan a través de este camino de despacho. **Los upgrades a WebSocket/HTTP no son compatibles con este transportador**, y son rechazados de forma explícita. Se recomienda utilizar una conexión separada con el Worker de WebSockets; esta versión no proporciona un enrutamiento automático de comunicaciones WebSocket.

Los controladores Cron, los consumidores de colas y las declaraciones `exports` de Durable Objects o Workflows que estén configurados mantienen todo el Worker en remoto, incluido su controlador HTTP. El cliente no simula eventos programados, alarmas, pasos de Workflow ni consumo de colas. Un controlador Email u otro evento de servidor sin declaración de configuración detectable no se identifica automáticamente solo por su finalidad.

## Enlace ASSETS remoto

Cuando Wrangler declara una sección `assets`, las compilaciones con selección de rutas requieren `assetsExecution: "remote"`. El modo de red lo selecciona de forma predeterminada. El Worker desplegado sigue atendiendo las solicitudes mediante el enlace ASSETS, incluido el tratamiento de HTML, el enrutamiento SPA y 404, los archivos de control, las solicitudes condicionales y por rangos y la semántica de caché. El cliente no implementa estas API.

```ts
workersCapacitorPlugin({ worker: "src/worker.ts", assetsExecution: "remote" });
```

El enrutamiento que da prioridad a los recursos o se basa en patrones, al igual que las declaraciones sin nombre de enlace, mantiene en remoto el despacho del Worker para conservar el orden de enrutamiento desplegado. Con `run_worker_first: true` y un nombre de enlace, el análisis conservador habitual puede mantener en local las rutas independientes seleccionadas explícitamente. Todos los controladores que usen `env.ASSETS` se ejecutan en remoto. El directorio de recursos no se copia automáticamente en Capacitor.

**Los activos locales no están implementados ni exportados por este cambio.** Una implementación local en el futuro debe cumplir con todos los requisitos del contrato ASSETS, incluyendo el manejo de HTML, los archivos de control, el comportamiento condicional y los aspectos relacionados con la paridad entre workerd y las versiones nativas del software. La opción `assetsExecution: "local"` falla explícitamente, en lugar de permitir una implementación parcial. Los activos documentales incluidos en el paquete son separados: el `publicDir` de Vite (o los archivos copiados antes de la construcción con esbuild) registra las rutas locales exactas, lo que permite evitar el uso de Worker Dispatch. Se debe utilizar esta opción solo para archivos públicos que no requieran de middleware del servidor, autorización o procesamiento de archivos de control por parte de Cloudflare. Los ejemplos [OpenNext](opennext.md#bundle-client-assets-alongside-remote-pages) y [Void](void.md) incluyen scripts de cliente, pero mantienen sus manipuladores de servidor de forma remota.

## Verificación y límites

El nivel de aplicación “worker” es Miniflare `5.20261012.0-beta`. La fecha de compatibilidad es `2026-10-01`. No hay ninguna otra marca de compatibilidad adicional para la aplicación. La unidad mencionada se refiere a la distribución HTTP generada por el sistema, y no a una emulación local de las API de conexión a la nube.

- `npm test` comprueba la detección de enlaces, los errores de políticas, los diagnósticos de enlaces desconocidos, la exclusión de código del servidor, la prioridad del enrutamiento remoto y el rechazo de las solicitudes de actualización de protocolo. Las pruebas de distribución inspeccionan el JavaScript minificado y los mapas de código fuente, incluidos HTML y JSON protegidos, configuración que combina datos públicos y privados, ramificaciones de funciones auxiliares, valores ignorados y rutas montadas o superpuestas.
- `npm run test:d1-migration`, en `demo`, verifica el despacho en workerd y el navegador y comprueba que las compilaciones de Vite y esbuild conservan el renderizado público independiente y excluyen los datos protegidos de todos los recursos emitidos. El caso protegido también comprueba que Hono mantenga su comportamiento: las solicitudes no autenticadas reciben 401 y las autenticadas obtienen la respuesta privada.
- `npm run test:cloudflare-bindings`, en `demo`, comprueba HTTP, RPC y el almacenamiento con un Durable Object real en workerd, el rechazo de solicitudes no autorizadas sin cambios de estado, ASSETS remoto, los artefactos de Vite y esbuild, los modos directo y Worker en Chromium y WebKit, el enrutamiento con prioridad al Worker o a los recursos y el arranque de Vite en desarrollo. Las solicitudes llegan a un servidor HTTPS local real. El servidor de prueba deshabilita la caché HTTP del navegador para observar respuestas condicionales 304. Las respuestas a solicitudes Range se comparan con las de la misma solicitud enviada directamente a workerd. Se comprueba el reenvío sin reproducir la caché de Cloudflare en el cliente.
- Cloud AI, los índices y Workflows se verifican como nombres de servicios para el envío por HTTP. Las pruebas no emulan sus API ni utilizan servicios de pago reales. Los contratos del transporte nativo se comparten con los servicios remotos existentes.

La API de Cache, HTMLRewriter y los archivos ASSETS son componentes incompletos y no completamente desarrollados. El paquete no los activa en las alias ni en las exportaciones utilizadas en la producción.

## Referencias

- [Configuración Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Activos vinculados y enrutados](https://developers.cloudflare.com/workers/static-assets/binding/)
- [Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Enlaces de búsqueda con IA](https://developers.cloudflare.com/workers/runtime-apis/bindings/ai-search/)
- [Rate Limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
