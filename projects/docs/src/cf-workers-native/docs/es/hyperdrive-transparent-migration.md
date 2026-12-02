---
title: "Migración transparente de Hyperdrive"
sourceRevision: "3bd74381f2f8b48f2d4bc20323a0d3d3bde1d0ff6399f26e302eb6c9271578ca"
---
# Workers con Hyperdrive en Capacitor

Se puede reutilizar la entrada de Worker existente, las rutas, el controlador de base de datos y el lenguaje SQL. La compilación de Capacitor genera solicitudes HTTP dirigidas al Worker implementado, para que realice las operaciones necesarias en el servidor.

```text
Capacitor: POST /api/orders
  → HTTPS https://existing-worker.example/api/orders
  → existing Worker authentication, authorization and validation
  → existing database driver → Hyperdrive → PostgreSQL or MySQL
  → existing HTTP response → Capacitor
```

El cliente envía la solicitud HTTP existente, y no un mensaje en formato SQL o algún protocolo de base de datos. Las configuraciones, credenciales, almacenamiento en caché y otros aspectos relacionados con Hyperdrive permanecen en Cloudflare. Este paquete no emula a Hyperdrive; en lugar de ello, conecta el dispositivo móvil a la base de datos de origen, crea un punto de acceso SQL genérico o implementa el servidor.

## Configuración inicial

Se debe mantener la configuración existente de Wrangler, incluyendo las entradas relacionadas con `hyperdrive` (incluyendo los entornos nombrados). El plugin Vite/esbuild solo lee los nombres de los enlaces; los IDs y los valores de `localConnectionString` no se copian al cliente.

```ts
// vite.config.ts de Capacitor
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";
export default {
  plugins: [workersCapacitorPlugin({ worker: "worker/src/index.ts" })],
};
```

Se utiliza la configuración Wrangler JSON, JSONC o TOML más cercana al punto de entrada del Worker. En su defecto, se busca en la raíz de compilación. Para seleccionar otro archivo, usa `workerConfig` con una ruta relativa a esa raíz. Para otras herramientas de configuración, indica `hyperdriveBindings: ["HYPERDRIVE"]`. Si se especifican `d1Bindings` o `hyperdriveBindings`, cada opción sustituye la detección automática solo de su tipo de enlace. D1 y Hyperdrive pueden coexistir. Una lista vacía desactiva la detección de ese tipo. No la desactives para enlaces de servidor que el Worker utilice.

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";
const runtime = workersCapacitor({
  baseURL: "https://local.invalid/",
  remote: {
    origin: "https://existing-worker.example",
    // Opcional: utiliza la sesión de usuario existente de la aplicación.
    getToken: () => existingSession.getToken(),
  },
});
await runtime.ready;
const response = await fetch("/api/orders", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ productId: "example", quantity: 1 }),
});
```

El Worker desplegado todavía necesita su configuración normal de Hyperdrive, además de los controladores y flags de compatibilidad correspondientes. Consulte los guías de Cloudflare para [MySQL](https://developers.cloudflare.com/hyperdrive/examples/connect-to-mysql/) y [PostgreSQL](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/). El código ORM existente sigue las mismas reglas; esto no garantiza que todas las versiones de los ORM o controladores sean compatibles.

## Ejecución y eliminación de código

El valor predeterminado `execution: "network"` mantiene que todo el Worker funcione de forma remota. Para permitir que las rutas de Hono se ejecuten de forma independiente en el dispositivo, se debe configurar un array `execution` en el plugin de construcción. Por ejemplo: `execution: [{ method: "GET", path: "/" }]`. De esta manera, el registro y sus dependencias pueden distribuirse de forma independiente. La siguiente análisis se aplica a esa selección explícita. Consulte [configuración de ejecución](cloudflare-bindings.md#choosing-execution).

Las rutas de Hono que pueden analizarse estáticamente, independientemente de las operaciones del servidor, pueden permanecer localmente siempre que también cumplan con los requisitos del [contrato de distribución](cloudflare-bindings.md#what-can-move-to-the-device). Cuando una operación requiere el uso de Hyperdrive, toda la solicitud se envía al Worker existente, antes de que se ejecuten los middlesware locales. Los ayudantes importados y las importaciones de controladores del servidor se eliminan junto con sus gestores, antes de que se generen los mapas de JavaScript del cliente y la fuente de datos. Los modos de trabajo directo y dedicado utilizan el mismo límite generado.

Un pool de conexiones de nivel superior, el estado mutable compartido, la dependencia de cookies, una inicialización desconocida o un enrutamiento incierto pueden obligar a mantener todo el Worker en remoto. Los controladores Fetch genéricos delegan la ejecución de todo el Worker. La compilación avisa de su decisión y genera `workers-capacitor-server.json` con el modo, el motivo y las rutas registradas. Las compilaciones que solo usan D1 conservan `workers-capacitor-d1.json` por compatibilidad. No se pueden declarar enlaces de Hyperdrive en `localBindings`.

Las transacciones y la limpieza de las conexiones permanecen en el controlador del servidor existente. Los errores 401 y los fallos de red no provocan reintentos automáticos ni ejecución local alternativa. Una respuesta fallida puede seguir a una escritura que ya se haya confirmado. Si la aplicación permite al usuario reintentar, aplica en el servidor la política de idempotencia que corresponda. La delegación de todo el Worker requiere conexión para cada solicitud interceptada.

## Límites de seguridad

- `remote.origin` debe ser un origen HTTPS sin credenciales, ruta, consulta ni fragmento. Las redirecciones deben mantenerse en ese origen. Los flujos externos de OAuth/SSO necesitan una integración aparte.
- El servidor debe autenticar al usuario y autorizar el acceso a cada recurso. El enrutamiento del cliente y la exclusión de SQL no constituyen controles de autorización. Mantén en el Worker los parámetros vinculados, la validación de entradas y los permisos adecuados de base de datos.
- Utiliza credenciales de usuario con el alcance correspondiente. Nunca incluyas credenciales de bases de datos ni tokens de administración de Cloudflare en el `env` del cliente, en callbacks de tokens, en registros ni en recursos públicos. La exclusión de código generada no analiza los archivos públicos copiados manualmente ni detecta secretos arbitrarios incrustados en código que por lo demás se ejecuta en local.
- Las sesiones nativas de cookies utilizan el almacén de cookies del host remoto. El host procesa `Set-Cookie` y elimina la cabecera de la respuesta enviada a la página. HttpOnly impide que los scripts lean la cookie. Un script comprometido aún puede realizar solicitudes autenticadas.
- Para la navegación existente del Worker, el adaptador reasigna las cabeceras locales `Origin` y `Referer` al origen remoto. Por tanto, el servidor no puede usar únicamente el Origin reasignado como prueba de una intención legítima. Conserva las comprobaciones de tokens CSRF de la aplicación. Restringe el contenido y la navegación del WebView y el acceso al puente nativo. Evalúa XSS y CSRF en la aplicación real. El transporte nativo no garantiza que las protecciones SameSite y CSRF sean equivalentes a las del navegador.
- Los navegadores convencionales siguen requiriendo CORS con credenciales y aplican sus políticas de cookies. No admiten el tratamiento manual de redirecciones remotas.
- Las cargas del navegador y las cargas de Fetch nativo que siguen redirecciones se almacenan en un búfer. El transporte compartido impone un límite predeterminado de 8 MiB que puedes ajustar mediante `remote.maxBufferedBodyBytes`. Los cuerpos que lo superan se rechazan antes del envío. Los modos nativos de redirección manual y de error permiten la transmisión por flujo. El límite no acota toda la memoria que usa la aplicación: aplica límites propios antes de reservar espacio para cuerpos grandes.

El transporte compartido y el comportamiento de Cookie se detallan en la [guía D1](d1-transparent-migration.md). Hyperdrive añade la capacidad de reconocimiento de las condiciones de construcción; no incluye ninguna credencial o mecanismo de transporte de red separado.

## Verificación

`npm test` cubre la detección de JSON/JSONC/TOML y de entornos nombrados. También incluye la superposición de configuraciones D1 e Hyperdrive, la rechazo de asignaciones locales, la detección de configuraciones anidadas, la eliminación del código de controladores/auxiliares/SQL, y el uso de fallbacks en el nivel superior de la configuración.

Para la integración en el navegador, construya el paquete, instale las dependencias necesarias para la demostración y proporcione una **base de datos de prueba MySQL dedicada y desechable**. El conjunto crea las filas `private_counters` y restablece las filas `alice`/`bob`; nunca se debe dirigir a datos de la aplicación. Luego, ejecute el código.

```sh
npm run build
cd demo
HYPERDRIVE_TEST_MYSQL_URL='mysql://root:hyperdrive-test-only@127.0.0.1:3306/hyperdrive_test' npm run test:hyperdrive-migration
```

El mismo componente, sin ningún tipo de modificación, es ejecutado en workerd, utilizando una conexión local a Hyperdrive y el módulo mysql2 conectado a MySQL real. Las solicitudes HTTPS del navegador son interceptadas por el framework de pruebas y enviadas al mismo Worker local. Las pruebas abarcan el uso de Vite/esbuild, Chromium/WebKit, Workers dedicados, delegación de tareas selectivas, reconstrucciones del proyecto en Vite, autorizaciones, actualizaciones de una base de datos por solicitud, métodos HEAD, rutas locales sin necesidad de red, y ausencia de marcadores de SQL/drivers/configuración en el código cliente y en los mapas de fuentes. Los informes se guardan en la carpeta `demo/artifacts/hyperdrive-integration/`. El equipo de pruebas utiliza su propio servicio de MySQL.

Se verifica el comportamiento del Hyperdrive local y de la base de datos, pero no el almacenamiento en caché de datos o la conexión HTTPS de dispositivos físicos. Las importaciones de PostgreSQL/ORM se tratan para la eliminación del compilador, pero no para las consultas de PostgreSQL en tiempo real. La aceptación nativa previa en D1 cubre el transporte compartido; no se trata de un resultado de aceptación nativa de Hyperdrive. La implementación del servidor, las credenciales de producción y los dispositivos físicos no forman parte de esta verificación.
