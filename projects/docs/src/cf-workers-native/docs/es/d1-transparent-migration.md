---
title: "Migración transparente de D1"
sourceRevision: "93a65f3c1256094521c9e0115aea10abd629dd04532ed5ee91e8001d239b18dd"
---
# Workers con D1 en Capacitor

Se utiliza la entrada de Worker existente y sus rutas HTTP correspondientes. La integración de construcción mantiene las operaciones del servidor en el Worker desplegado, y genera el envío de datos al cliente. Los desarrolladores de aplicaciones no necesitan escribir ningún nuevo API REST, ni reemplazar las llamadas D1 con métodos como fetch. Además, no es necesario mantener un segundo router.

## Configuración inicial

```ts
// vite.config.ts — solo para la compilación de Capacitor
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default {
  plugins: [workersCapacitorPlugin({ worker: "worker/src/index.ts" })],
};
```

El plugin lee `d1_databases` del archivo de configuración Wrangler JSON, JSONC o TOML más cercano al punto de entrada del Worker o, en su defecto, de la raíz de compilación. Incluye los nombres de enlaces de los entornos con nombre. Los secretos de configuración y los identificadores de las bases de datos no se copian en el cliente generado. La ruta explícita `workerConfig` es relativa a la raíz de compilación. Para otras herramientas de configuración, proporciona `d1Bindings: ["DB"]`. El plugin de esbuild acepta las mismas opciones.

```ts
// Arranque de la aplicación: se conserva el Worker que ejecuta la lógica de negocio
import { workersCapacitor } from "cf-workers-native/capacitor";

const runtime = workersCapacitor({
  baseURL: "https://local.invalid/",
  remote: {
    origin: "https://existing-worker.example.com",
    // Opcional: conecta una sesión existente si las solicitudes aún no
    // incluyen su propia cabecera Authorization. Se reutiliza el sistema de inicio de sesión existente.
    getToken: () => existingSession.getToken(),
  },
});
await runtime.ready;

// Se conservan la URL y el contrato HTTP existentes.
const response = await fetch("/api/counters/alice");
```

El Worker desplegado conserva todas las características de autenticación, autorización, validación de datos de entrada, operaciones comerciales y conexiones con D1. No existe ningún punto final de consulta en SQL, ni implementación de D1 para el cliente, ni API para la migración de esquemas, ni token de gestión de Cloudflare en el cliente. El desplegamiento del servidor sigue siendo una acción independiente.

## Cómo se elige el modo de ejecución

El valor predeterminado `execution: "network"` mantiene que todo el Worker funcione de forma remota. Para permitir que las rutas de Hono se ejecuten de forma independiente en el dispositivo, se debe configurar un array `execution` en el plugin de construcción. Por ejemplo: `execution: [{ method: "GET", path: "/" }]`. De esta manera, el registro y sus dependencias pueden distribuirse de forma independiente. La siguiente análisis se aplica a esa selección explícita. Consulte [configuración de ejecución](cloudflare-bindings.md#choosing-execution).

En las aplicaciones Hono que pueden ser analizadas estáticamente, el compilador sigue las importaciones y exportaciones de módulos locales, los ayudantes, los enrutadores montados, las registros en cadena y los middleware. Genera un selector que sigue las mismas reglas de coincidencia de Hono. Si alguna operación de coincidencia requiere ejecución en el servidor, toda la solicitud se envía al Worker existente **antes de que se ejecute cualquier middleware o controlador de la aplicación local**. Esto también se aplica a las rutas de fallthrough y las rutas superpuestas. Los candidatos locales también deben cumplir con el [contrato de distribución](cloudflare-bindings.md#what-can-move-to-the-device). Una función pura no es automáticamente pública: los controladores y dependencias protegidos fuera de ese contrato se excluyen del código generado por el cliente.

Las asociaciones D1, los valores del `env` del servidor, el comportamiento de las dependencias desconocidas, el acceso a propiedades dinámicas y el estado mutable compartido con las operaciones del servidor, todo esto amplía los límites del servidor. Una asociación `env` puede mantenerse localmente utilizando la opción de compilación `localBindings: ["LABEL"]`, siempre que se proporcione a través de `workersCapacitor({ env })`. Una asociación D1 no puede declararse como local. La inicialización de nivel superior desconocida, el despacho interno del router, el estado global ambiental y el estado de las cookies/cabeceras también hacen que todo el Worker permanezca en el servidor. El análisis es deliberadamente conservador; puede enviar más trabajo al servidor de lo que una persona podría separar de manera segura.

Cuando la división no puede preservar la semántica de la distribución, el cliente generado **envía todas las solicitudes al Worker existente**, y no contiene ninguna implementación propia de la aplicación. Esto incluye los manejadores generales de Fetch y Workers Express. La construcción informa el motivo, en lugar de requerir que los usuarios reescriban su Worker. Este modo requiere conectividad para cada solicitud interceptada; no hace que la aplicación existente esté disponible sin conexión. Nunca se selecciona este modo al detectar un error D1 después de ejecutar parcialmente una operación.

En las construcciones que solo se utilizan en D1, ambas integraciones emiten el archivo `workers-capacitor-d1.json`, que describe el modo seleccionado y las registros de las rutas/medias interiores. Este informe contiene metadatos de diagnóstico, y no representa un segundo router gestionado por los autores de las aplicaciones.

## Eliminación de código y límites de ejecución

El compilador genera el grafo local antes de que el empaquetador cree los mapas de código fuente del cliente. Los controladores excluidos y sus utilidades sin uso quedan fuera del código generado, incluido `sourcesContent`. El mismo grafo se usa para la ejecución directa y en Dedicated Worker. Se rechazan las importaciones por separado de los módulos originales del Worker en el cliente porque eludirían la exclusión. No copies manualmente el código fuente del servidor, los archivos SQL o de migración ni los mapas del servidor en los recursos públicos. Esos archivos no pertenecen al grafo generado de módulos. Empaqueta desde un directorio de salida limpio.

La selección y la conexión se ejecutan en el host en los dos modos. Los callbacks de sesión permanecen en el host y no se copian mediante clonación estructurada a un Dedicated Worker. La solicitud utiliza directamente el transporte de salida existente, aun cuando el origen remoto coincida con la URL de interceptación local. No se llama a fetch de forma recursiva. Las solicitudes nativas utilizan el transporte TCP/TLS existente y los ámbitos propietarios de sus sockets. Las del navegador mantienen CORS y almacenan las cargas en un búfer para la compatibilidad con WebKit y HTTP/1. Las solicitudes de documentos nativas en modo manual se transmiten por flujo. En el modo de seguimiento de redirecciones de Fetch, la carga se almacena en un búfer para reenviar el cuerpo tras un 307 o 308 al mismo origen.

El camino, la consulta, el método, el cuerpo de la solicitud y el estado de la respuesta se conservan. El encabezado de autorización ya existente se reutiliza, a menos que se proporcione la función `getToken`. En ese caso, el token actual reemplaza ese encabezado en cada solicitud; si no hay token, las credenciales de tipo “bearer” se eliminan.

En Capacitor nativo, las sesiones de cookies gestionadas por el servidor utilizan el almacén de cookies del sistema operativo para el host remoto. El host procesa Set-Cookie antes de redirigir. El documento renderizado no tiene acceso a las cookies HttpOnly. Se conservan las rutas, la caducidad y el comportamiento de las cookies persistentes al cerrar la sesión. Las cookies del documento local no se reenvían de forma indiscriminada. Los Workers que dependen de cookies se ejecutan íntegramente en el Worker desplegado: el inicio de sesión, el perfil y el cierre de sesión comparten la misma sesión. Los usuarios acceden desde la página de inicio de sesión existente. No se importan las cookies de otro navegador de escritorio. Utiliza `render: "/"` junto con `remote: { origin }` para renderizar la interfaz existente del Worker.

Las redirecciones nativas dentro del origen remoto configurado respetan la semántica HTTP. El código 303 cambia POST a GET. Los códigos 307 y 308 conservan método y cuerpo. Las redirecciones manuales del documento se traducen de nuevo al origen lógico de la aplicación. Las cadenas de redirecciones tienen un límite. Las redirecciones a otro origen se rechazan antes de enviar credenciales. Los flujos externos OAuth/SSO requieren una integración específica con el navegador externo que este paquete no incluye. Tampoco se proporciona un puente para los scripts que necesitan leer cookies remotas sin HttpOnly mediante el `document.cookie` local.

En los navegadores convencionales, las solicitudes remotas utilizan `credentials: "include"`. Las respuestas CORS del Worker desplegado deben permitir el Origin real de la aplicación y las credenciales. El comodín de Access-Control-Allow-Origin no basta. Siguen aplicándose las reglas de privacidad de cookies del navegador y SameSite. Los navegadores ocultan el destino de las redirecciones manuales, por lo que las redirecciones remotas devuelven un error explícito de operación no compatible en ese entorno. Las pruebas de documentos nativos deben ejecutarse en iOS y Android. Las pruebas de API en el navegador no las sustituyen.

Se devuelven los códigos de error 401 y los fallos en la red, sin que se realicen intentos automáticos ni se utilice algún mecanismo de respaldo local. La cancelación del proceso de ejecución del programa se produce antes de que se realice la búsqueda de credenciales o el transporte de datos. Un token enviado después de la cancelación no puede ser utilizado. La eliminación de datos relacionados con SQL reduce la exposición de información sobre la implementación del servidor.

## Seguridad del transporte compartido y límites de carga

Para la navegación existente del Worker, las cabeceras locales `Origin` y `Referer` se reasignan al origen remoto. El Origin reescrito no acredita por sí solo una intención legítima del usuario. Conserva las comprobaciones de tokens CSRF que utilice la aplicación y restringe el contenido y la navegación del WebView y el acceso al puente nativo. HttpOnly oculta las cookies a los scripts. Un script comprometido aún puede enviar solicitudes autenticadas. El transporte nativo de cookies no garantiza protecciones SameSite o CSRF equivalentes a las del navegador.

Los archivos cargados por el navegador y los archivos cargados mediante Fetch seguirán el mismo procedimiento, pero se almacenarán en búfer hasta 8 MiB por defecto. Configure `remote.maxBufferedBodyBytes` con un número entero no negativo. Si se excede este límite, el proceso de carga se cancelará y se rechazará el archivo antes de su envío a la red; si se establece cero, solo se permitirán archivos vacíos. Los modos de redirección manual/error mantienen la transmisión de datos. Esto limita el almacenamiento en búfer, pero no afecta el uso total de la memoria o los archivos ya asignados por los llamadores. Aplique límites a la aplicación antes de asignar archivos de gran tamaño; utilice los archivos multipart de R2 para objetos de mayor tamaño.

Hyperdrive utiliza el mismo sistema de transporte. Para obtener información sobre cómo configurar las conexiones y los límites adicionales de la base de datos, consulte la [guía de Hyperdrive](hyperdrive-transparent-migration.md).

## Verificación

El comando `npm test` incluye pruebas de compilación/configuración y pruebas en tiempo remoto. Después de compilar la aplicación y instalar las dependencias necesarias, ejecute el comando mencionado.

```sh
cd demo
npm run test:d1-migration
```

La integración utiliza un Hono Worker ordinario, sin cambios, y un workerd local D1. Se verifica el inicio de la aplicación a través de Vite/esbuild, Chromium/WebKit, así como la ejecución directa e aislada, tanto en modo selectivo como en modo completo. Las comprobaciones incluyen el comportamiento de lectura/escritura en la base de datos, el estado de la base de datos, la autorización, el 401 sin intentos de reanudación, HEAD, rutas locales sin necesidad de red, y la eliminación de marcadores SQL/helper de JavaScript y mapas. El conjunto también verifica el inicio de desarrollo con Vite, la rechazo de fuentes originales y la recompilación después de una edición de archivos. Esto está incluido en la tarea de compatibilidad de CI.

La verificación nativa reproducible utiliza un nuevo consumidor de archivos npm, un ID de aplicación independiente, un servidor de prueba HTTPS local, y un certificado de prueba que solo es confiable para el simulador/consumidor de depuración.

```sh
node demo/tests/experiments/d1/native-server.mjs
# En otra consola, después de ejecutar npm run build:
node demo/tests/experiments/d1/native-prepare.mjs
node demo/tests/experiments/d1/native-run.mjs ios <simulator-uuid>
node demo/tests/experiments/d1/native-run.mjs android <emulator-serial>
```

Se deben ejecutar las plataformas de forma secuencial, ya que la base de datos de prueba está compartida entre ellas. Android utiliza Java 21 desde Android Studio por defecto; `D1_JAVA_HOME` puede anular este valor. La opción `native-prepare.mjs --refresh` recompila los archivos y actualiza los mismos componentes utilizados en la aplicación. Los informes, registros, la integridad del paquete y las instantáneas de la base de datos en el lado del servidor se encuentran en `demo/artifacts/d1-native/`. Los informes del navegador y los archivos inspeccionados se encuentran en `demo/artifacts/d1-integration/`.

Para mostrar el consentimiento de la sesión de cookies, utilice los mismos scripts, pero con el parámetro `--ui`.

```sh
node demo/tests/experiments/d1/native-server.mjs --ui
node demo/tests/experiments/d1/native-prepare.mjs --ui
node demo/tests/experiments/d1/native-run.mjs ios <simulator-uuid> --ui
node demo/tests/experiments/d1/native-run.mjs android <emulator-serial> --ui
```

La aplicación de prueba independiente usa `render: "/ui/account"` y un Worker normal que no importa Capacitor. Un controlador DOM de prueba rellena los campos y activa formularios y enlaces reales en el WebView renderizado, sin sustituir la navegación por llamadas a la API. El mismo Worker se ejecuta en workerd. Las pruebas comprueban los recursos CSS y JS, el inicio de sesión, una única escritura D1 mediante POST/303/GET, la navegación a los detalles, la persistencia de la sesión tras reiniciar el proceso y que, tras cerrar sesión, esta permanezca cerrada en el siguiente reinicio. Las instantáneas de D1 tomadas en el servidor, las capturas de pantalla y los informes se guardan en `demo/artifacts/d1-native-ui/`. Ejecuta las plataformas de una en una. `native-prepare.mjs --ui --refresh` actualiza la aplicación de prueba con un nuevo paquete tar.
