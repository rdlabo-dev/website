---
title: "Enlaces a servicios remotos"
sourceRevision: "de0a93fe79897195ebe6ca890158ab77d1b318b2dde7d93619ff17cc28cd532d"
---
# Envío de solicitudes a enlaces de servicios remotos

## Unidad de ejecución y estado

La unidad de ejecución es el controlador fetch del Worker existente: la compilación genera el envío por HTTP cuando usa R2, KV configurado como remoto, Service Bindings o productores de colas. Las solicitudes exclusivas de KV utilizan almacenamiento local solo si su ruta se ha seleccionado para ejecución local y la política de enlace es local. En el Worker desplegado se ejecutan los métodos de los enlaces remotos sin cambios. No se instala R2 local, sincronización de KV, un proxy RPC para el cliente ni un consumidor de colas en Capacitor.

La integración con workerd toma como referencia Miniflare `5.20261012.0-beta` y la fecha de compatibilidad `2026-10-01`. La integración en el navegador proporciona evidencia complementaria, pero no certifica el transporte nativo.

Consulta los [enlaces adicionales de Cloudflare y ASSETS remoto](cloudflare-bindings.md) para configurar Durable Objects, AI, Workflows, nombres remotos genéricos y políticas de ejecución de recursos.

## Configuración

Utilice la entrada de Worker existente y su configuración Wrangler, ya sea con el plugin Vite o esbuild.

```ts
workersCapacitorPlugin({
  worker: "src/worker.ts",
  execution: [{ method: "*", path: "/settings/*" }],
  kvExecution: { SETTINGS: "local", SHARED: "remote" },
});
```

El ejemplo supone que existen registros en la ruta `/settings/`, cuyas implementaciones y dependencias se pueden transferir al dispositivo. Ajuste la selección según las necesidades de la aplicación. Para más información, consulte [configuración de ejecución](cloudflare-bindings.md#choosing-execution).

El compilador detecta los valores `r2_buckets[].binding`, `kv_namespaces[].binding`, `services[].binding` y `queues.producers[].binding`. También se tienen en cuenta los entornos Wrangler nombrados. Se admiten los formatos JSON, JSONC y TOML. Las asociaciones D1 y Hyperdrive existentes siguen siendo compatibles. Solo los nombres son considerados en el análisis de compilación; los IDs de recursos, credenciales y cadenas de conexión no forman parte de la configuración del cliente en tiempo de ejecución.

En los lugares donde no existe una configuración estándar, se debe proporcionar el archivo `workerConfig`. Los arreglos explícitos de `r2Bindings`, `kvBindings`, `serviceBindings` y `queueBindings` solo se aplican a los tipos de datos correspondientes. Si se utiliza un arreglo de selección de rutas o si se ejecuta todo en el mismo trabajo, se debe establecer `kvExecution` en `local` o `remote` para cada nombre de KV que se haya detectado (o que esté listado explícitamente). Las políticas que faltan, los nombres desconocidos y los valores inválidos causarán que la construcción fallara. La ejecución en red por defecto mantiene todas las solicitudes en modo remoto, y las políticas de KV se establecen como remotos por defecto. `kvBindings` lista los nombres, mientras que `kvExecution` determina su ubicación. R2, Service Bindings, Queue producers, D1 e Hyperdrive requieren que el servidor esté presente. Un nombre compartido entre KV y un enlace de servidor se considera únicamente como un enlace de servidor.

La ubicación de ejecución determina la instancia de binding correspondiente.

- Si seleccionas expresamente una ruta ejecutable en local que solo usa KV y sus enlaces están configurados como `local`, se utiliza `env` del entorno de ejecución. Las rutas sin seleccionar siguen siendo remotas.
- Si una ruta solo usa KV y alguno de sus enlaces KV está configurado como `remote`, se envía al Worker existente. Todas las operaciones de esa solicitud usan el entorno remoto.
- Una ruta que utiliza R2 y KV se envía como una sola solicitud. Ambos enlaces se ejecutan en el Worker original y usan KV en la nube. Ninguna parte del controlador se ejecuta en local.
- Si se adopta la alternativa conservadora de mantener el Worker entero en remoto, todas las rutas se ejecutan en remoto, incluso las que solo usan KV. Consulta la decisión en el informe de compilación.

Proporciona KV local a través de la API de funciones existente y utiliza el mismo nombre de enlace que en Wrangler. La compilación detecta nombres, no instancias de almacenamiento del dispositivo. Si falta la configuración de `env`, no se cambia de forma silenciosa a KV en la nube. No hay sincronización entre el dispositivo y la nube. `localBindings` sigue disponible para otros enlaces locales proporcionados explícitamente. Para KV se utiliza `kvExecution`. Declarar un nombre de KV remoto en `localBindings` provoca un error de compilación. Una política `local` permite la ejecución local, pero no anula otra dependencia de servidor ni el modo alternativo de Worker remoto completo.

```ts
import { openFeature } from "cf-workers-native/shared/contracts";
import { LocalStorageKV } from "cf-workers-native/cloudflare/bindings/kv";
const kv = await openFeature(new LocalStorageKV("my-app-settings"));
// Pasa env: { SETTINGS: kv.api } a workersCapacitor. SETTINGS debe coincidir con el nombre en Wrangler.
// Al cerrar: await runtime.dispose(); await kv.dispose();
```

Los enlaces que contienen funciones usan la ejecución directa incluso con `prefer: "worker"`. Es el [contrato de ejecución de KV local](kv.md) existente. No se realizan llamadas RPC al enlace desde un Dedicated Worker. La selección de solicitudes remotas sigue ocurriendo antes de la ejecución local. Estas solicitudes utilizan los enlaces propios del Worker desplegado y nunca la instancia `env` local.

```ts
const runtime = workersCapacitor({
  baseURL: "https://local.invalid/",
  prefer: "worker", // un env local que contiene funciones selecciona la ejecución directa
  env: { SETTINGS: kv.api }, // usa el nombre del enlace declarado en Wrangler
  remote: {
    origin: "https://your-existing-worker.example",
    getToken: () => existingSession.accessToken,
    maxBufferedBodyBytes: 8 * 1024 * 1024,
  },
});
```

Las solicitudes seleccionadas se envían a este origen, con el mismo camino, consulta, método y cuerpo originales antes de la ejecución local. Las rutas independientes que estén permitidas explícitamente pueden permanecer en modo local. Si no se puede demostrar que la partición es segura, todo el Worker se envía de forma remota. Consulte el archivo `workers-capacitor-server.json` para tomar una decisión al respecto. La configuración del consumidor de cola Wrangler impone el envío completo del Worker, incluyendo los proyectos que solo utilizan consumidores; los manejadores de cola deben permanecer en el servidor. La entrega de cola nunca se inicia dentro de la aplicación.

## Carga de archivos y memoria

Los navegadores y las solicitudes de redireccionamiento nativas almacenan datos en búferes de hasta 8 MiB por defecto. La propiedad `maxBufferedBodyBytes` acepta un número entero no negativo en bytes; cero permite el almacenamiento de únicamente cuerpos vacíos. Los flujos de datos de tamaño excesivo se cancelan y se rechazan antes de ser transportados. Los bytes almacenados en los búferes se copian en un almacenamiento creciente, sin que se retengan los búferes de respaldo que podrían ser más grandes. Los modos de redireccionamiento manual/error nativos utilizan flujos de datos en lugar de búferes para la reproducción.

Este límite limita el buffer de transporte, pero no la memoria total de la aplicación, las solicitudes concurrente, los blobs asignados por el llamador o el puente del Dedicated Worker. Aplique los límites de tamaño de la aplicación y de concurrencia antes de asignar los cuerpos. Para objetos R2 de gran tamaño, implemente extremos multipart en el Worker existente y mantenga las solicitudes individuales dentro del presupuesto. El adaptador no divide automáticamente las cargas, intenta nuevamente las escrituras fallidas, cancela las sesiones multipart abandonadas o anula los efectos de una solicitud abortada.

## Seguridad y semántica

Se debe mantener la autenticación, la propiedad de los inquilinos/objetos, la validación, los límites de tarifas y las operaciones permitidas en el Worker desplegado. El selector de clientes es un mecanismo de optimización y separación de código, no una frontera de autorización. El acceso y los llamados RPC se realizan dentro de ese Worker; esta función no crea un punto de acceso público genérico. Los llamados RPC de servicio son invocados por el gestor HTTP existente, utilizando su autoridad correspondiente.

Las cookies nativas y las redirecciones utilizan el transporte compartido. Conserva las comprobaciones CSRF. Los valores reasignados de Origin y Referer, por sí solos, no demuestran una intención legítima. HttpOnly no impide que un script comprometido envíe solicitudes autenticadas. Consulta el [contrato de seguridad de D1](d1-transparent-migration.md#shared-transport-security-and-upload-limits).

Cloud KV mantiene su modelo de consistencia en la nube. Las colas aseguran que los mensajes se entreguen al menos una vez: los consumidores deben manejar los mensajes duplicados de manera idempotente. Una respuesta HTTP exitosa al realizar una inserción no significa que el procesamiento descendente haya terminado. Las fallas en la red o los cancelaciones no demuestran que la escritura o la inserción no hayan ocurrido. El cliente no cuenta con opciones de reintento automático ni de escritura fuera de línea.

## Verificación

Ejecuta `npm run build`, `npm test` y después `npm run test:service-bindings` dentro de `demo`. El último comando prueba un bucket de R2, espacios de nombres de KV, un servicio HTTP/RPC y un consumidor de colas reales en workerd. Combina Chromium y WebKit, Vite y esbuild, ejecución directa y en un Dedicated Worker, y compilaciones selectivas y completas del Worker (16 combinaciones). Comprueba el estado del servidor, los rangos, condiciones, HEAD, operaciones multiparte y eliminaciones de R2, los metadatos de KV, el servicio HTTP/RPC, las entregas individuales y por lotes de la cola, el rechazo de solicitudes no autorizadas, los límites de carga antes del envío, las rutas locales sin conexión y la exclusión de archivos de la compilación del cliente. Los resultados se guardan en `demo/artifacts/service-bindings/report.json`.

Estas pruebas en navegadores interceptan las solicitudes HTTPS y las dirigen a la instancia local de workerd. Al iniciarse el entorno de desarrollo de Vite, también se comprueban las rutas locales y las rutas HTTP/RPC, tanto en modo directo como en modo Worker.

Se puede reproducir utilizando el sistema de control nativo existente.

```sh
node demo/tests/experiments/d1/native-server.mjs --services
# En otra terminal, con el servidor en ejecución:
node demo/tests/experiments/d1/native-prepare.mjs --services
node demo/tests/experiments/d1/native-run.mjs ios <simulator-id> --services
node demo/tests/experiments/d1/native-run.mjs android <emulator-id> --services
```

Use la opción `--refresh` junto con un consumidor nativo de servicios existente, para poder reutilizar los directorios de compilación nativos mientras se instala un nuevo archivo tarball. El harness reutiliza el ID de la aplicación de prueba D1; no se debe ejecutar D1 y las pruebas nativas de los servicios simultáneamente en el mismo dispositivo.

## Referencias de las plataformas

- [Configuración Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)
- [Comportamiento de Cloud KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
- [Servicio HTTP](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/)
- [Servicio de RPC](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/rpc/)
- [Garantía de entrega en cola](https://developers.cloudflare.com/queues/reference/delivery-guarantees/)
