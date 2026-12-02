---
title: "Comportamiento en tiempo de ejecución"
sourceRevision: "3d5fb004c7011cd527e3a2e1bce736421505572bfb659489f3ed289a083bb45d"
---
# Comportamiento en tiempo de ejecución

El despacho según los enlaces de la nube determina si una solicitud se ejecuta en local o en remoto. La opción `prefer` elige qué entorno JavaScript local utilizar. Un Dedicated Web Worker local se ejecuta en el dispositivo, fuera de Cloudflare.

## Integración limitada a fetch

Para un frontend ya existente que utiliza las API de Worker, configure el Worker en la versión [Capacitor](build-setup.md). Deje de lado la opción `render`. Inicialice el Worker antes de montar la interfaz del usuario.

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";

const runtime = workersCapacitor({
  baseURL: "https://api.example.com/api/",
});
await runtime.ready;

const response = await fetch("/api/hello");
```

La interfaz mantiene sus llamadas habituales a Fetch. Las solicitudes coincidentes utilizan el Worker local o remoto configurado. Las que quedan fuera del ámbito conservan el comportamiento normal de Fetch. Para las rutas que dependen de la nube, configura los enlaces y el origen remoto siguiendo la [guía de integración](integration.md).

## Preferencia de ejecución

El valor predeterminado `prefer: "worker"` activa el uso del Worker dedicado cuando este esté disponible. En este caso, el `env` contiene solo datos simples. Si el Worker no está disponible, su constructor genera un error de tipo SecurityError/NotSupportedError. De lo contrario, si el `env` contiene métodos/prototipos/accessadores personalizados (como enlaces de tipo KV locales), se seleccionará la ejecución directa antes de procesar cualquier solicitud. El valor `prefer: "direct"` carga el módulo directamente, sin crear un Worker. La ejecución directa siempre es la opción disponible; un error en un módulo o en la aplicación no significa que el módulo no esté disponible.

Espera a `runtime.ready` y consulta `runtime.execution` (`"worker"` o `"direct"`) para conocer el modo elegido. El código de ejecución directa solo se importa dinámicamente cuando se selecciona ese modo. La selección se hace una vez. Los fallos del script de arranque y los errores de las solicitudes se notifican sin repetir la operación en el otro entorno. No se detectan automáticamente todas las API de Workers incompatibles. Los cambios posteriores en `env` no alteran la selección. El modo Worker acepta de forma conservadora valores primitivos, objetos ordinarios y arrays, incluso con ciclos, sin propiedades personalizadas no enumerables ni prototipos nulos. Otros tipos compatibles con la clonación estructurada también seleccionan actualmente el modo directo.

## Inicialización y liberación de recursos

Durante la instalación se intercepta fetch de forma síncrona. En modo Worker las solicitudes esperan el arranque. Las solicitudes coincidentes que lleguen mientras se carga el módulo directo se rechazan explícitamente para evitar interbloqueos por un await en el nivel superior. Espera a `runtime.ready` antes de iniciar las solicitudes de la interfaz. Mientras se carga el módulo directo, se rechazan tanto las llamadas de inicialización como las simultáneas de la interfaz: el entorno no puede distinguirlas. `await runtime.ready` permite saber si el arranque ha funcionado antes de mostrar la interfaz. `await workersCapacitor(...)` **no** espera al arranque del Worker.

Se admite solo una instalación; `await runtime.dispose()` restaura la operación de búsqueda, termina el Worker Dedicado y espera a que se realice la limpieza asincrónica cuando sea necesario. La terminación rechaza las llamadas locales o la lectura de datos que aún no se han completado, y libera el seguimiento en segundo plano.

## Fuentes explícitas del Worker

Se admiten las importaciones de manejadores de datos explícitos, así como las fábricas estándar `new Worker(new URL(...), { type: "module" })`. La opción `prefer` requiere que la configuración del plugin esté definida, o que se especifique una fuente explícita que contenga tanto `createWorker` como `loadDirect`. No es posible crear un segundo candidato a partir de un solo manejador o fábrica.

Las importaciones directas siguen siendo posibles: `import worker from "./worker"` proporciona un objeto que contiene la función `fetch`, y se ejecuta en el ámbito global de la interfaz de usuario. En este modo, Hono no necesita ningún plugin de compilación; sin embargo, Workers Express todavía necesita el plugin de compatibilidad. Las subsolicitudes de Worker permanecen fuera de la interfaz de usuario, solo cuando `runtime.execution` es `"worker"`. El fallback directo comparte el entorno global de la interfaz de usuario.

Si el Worker o cualquier dependencia utiliza las extensiones de Workers (por ejemplo, `Headers.getAll("set-cookie")` o `Request.cf`) durante la evaluación del módulo, configure la opción `worker` en el plugin de Vite/esbuild, como se indica en la [guía de configuración de construcción](build-setup.md). En ambos modos de ejecución, el tiempo de ejecución instala sus API web antes de cargar esa entrada y sus dependencias. Con una importación directa de módulos, la evaluación del módulo ocurre antes de que `workersCapacitor()` pueda inicializar esos API. Solo las llamadas realizadas después de la inicialización utilizan las implementaciones instaladas. En el caso de JavaScript tradicional, utilice la fuente [`loadDirect`](build-setup.md#browser-es-modules-no-bundler) cuando la inicialización deba preceder a la evaluación del módulo.

## Contrato de las URL

### Cómo se seleccionan las solicitudes locales

El adaptador resuelve la URL solicitada, y luego verifica tanto la dirección como la ruta del recurso.

1. La URL debe corresponder ya sea al **protocolo y al host** de la aplicación en ejecución (incluyendo la puerta de enlace), o al origen configurado en `baseURL`.
2. El camino que sigue debe ser igual al límite de camino de `baseURL`, o debe estar por debajo de él. En este caso, `/api/`, `/api` y `/api/hello` coinciden; `/apiary` no lo hace.

Las solicitudes de asignación de recursos generalmente se ejecutan en el Worker local. Con la integración de construcción basada en la nube, el selector generado puede enviarse al Worker ya desplegado, antes de que se ejecute en el entorno local. El adaptador reemplaza la dirección de origen por `baseURL`, manteniendo al mismo tiempo la ruta y la consulta. El protocolo por sí solo no determina si se debe ejecutar en el entorno local o no: `capacitor://other-host/api/hello` no corresponde a una aplicación que se ejecuta en `capacitor://localhost`.

Con la configuración predeterminada de Capacitor, `fetch("/api/hello")` sigue estas rutas, suponiendo que no se redefine `<base>` y que se usa `baseURL: "https://api.example.com/api/"`:

| Plataforma | URL de la solicitud de la aplicación resuelta          | URL recibido por el Worker local    |
| -------- | --------------------------------- | ----------------------------------- |
| iOS      | `capacitor://localhost/api/hello` | `https://api.example.com/api/hello` |
| Android  | `https://localhost/api/hello`     | `https://api.example.com/api/hello` |

El adaptador utiliza la URL de la aplicación en ejecución, de modo que la misma comparación sirve para esquemas o nombres de host personalizados. Sin un límite remoto generado, las llamadas de ambos ejemplos se ejecutan en JavaScript local y no envían solicitudes HTTP a `api.example.com`. Las solicitudes que se seleccionan para ejecución remota utilizan `remote.origin`. Si se omite, utilizan el origen de `baseURL`. Puedes indicar opciones remotas como `getToken` sin especificar el origen. Un origen explícito debe ser HTTPS y válido. Si la validación falla, la solicitud se rechaza.

### Ejemplos de endpoints

Para `baseURL: "https://api.example.com/api/"` y una aplicación alojada en `https://localhost/` (sin ningún override de `<base>`):

| La URL se pasa a la función `fetch()`.             | Punto final de solicitud                           | Gestionado por     |
| ----------------------------------- | ------------------------------------------ | -------------- |
| `/api/hello?name=A`                 | `https://api.example.com/api/hello?name=A` | Worker local   |
| `https://api.example.com/api/hello` | `https://api.example.com/api/hello`        | Worker local   |
| `/api`                              | `https://api.example.com/api`              | Worker local   |
| `/apiary`                           | `https://localhost/apiary`                 | Búsqueda original |
| `/outside.txt`                      | `https://localhost/outside.txt`            | Búsqueda original |
| `https://other.example/api/hello`   | `https://other.example/api/hello`          | Búsqueda original |

Para la ejecución local, el punto final es la URL que recibe el Handler de obtención de datos del Worker. No se envía ninguna solicitud HTTP al servidor correspondiente.

La ruta de `baseURL` delimita la interceptación. **No se añade** a las rutas solicitadas. Las rutas relativas se resuelven primero respecto de `document.baseURI` (incluido `<base href>`). Sin un documento, se usa location. Las URL de la misma aplicación que quedan dentro del ámbito, incluido `capacitor://localhost` en iOS, se reasignan al origen base. Un error local 404, 500 o una excepción no se reintentan a través de la red. En el modo limitado a fetch, el adaptador no intercepta la navegación de la interfaz, XHR, imágenes ni otros WebView. Con `render`, un [puente nativo de documentos](native-rendering-api.md) independiente gestiona la navegación, los formularios y las solicitudes de recursos admitidos.

## Compatibilidad y limitaciones

### Comportamiento verificado de las API

- Cobertura: Hono y Workers Express manejan operaciones GET/POST/HEAD, parámetros de consulta y rutas de envío de datos. También incluye cuerpos JSON, middleware, manejo de errores como 404/500, manejo de solicitudes concurrente, entrada de datos de la solicitud, y URLs lógicos.
- La opción `env` inyecta valores del llamador en el segundo argumento del controlador fetch. En el modo aislado se clonan por llamada. No puedes pasar funciones ni objetos de plugins nativos, y no se conserva la identidad de los objetos. No se importan los secretos de Wrangler ni los objetos de enlaces de la nube. Los plugins leen la configuración de enlaces para elegir la ejecución local o remota. La exportación `env` de `cloudflare:workers` es un adaptador parcial. El transporte aislado actualiza un proxy compartido por todo el entorno antes del despacho. La ejecución directa no lo rellena, y el módulo se inicializa antes del primer despacho. Para acceder de forma portable, usa el argumento `env` del controlador. El proxy no aísla las solicitudes entre sí.
- `ctx.waitUntil()` monitorea las promesas sin retrasar la respuesta; `runtime.drain()` espera a que se complete el proceso. Los errores se manejan en el método opcional `onBackgroundError` (por defecto: console). La suspensión o terminación del sistema puede interrumpir el trabajo en curso.
- “Fetch abort” rechaza al llamante y propaga una señal de error. No puede detener forzosamente las operaciones de la aplicación. Las cookies, los redireccionamientos, la asignación de valores a `Response.url`, las credenciales/políticas de caché y la implementación de CORS no se emulan en las llamadas locales.

Consulte [compatibilidades y limitaciones](compatibility.md) para obtener información sobre los módulos de Node.js incompletos, las API de Workers, los servicios en la nube y las restricciones de transporte nativo. Los [limites de integración de aplicaciones](compatibility.md#application-integration-limits) también abarcan el uso de Better Auth en iOS, las claves de acceso externas, OAuth en navegadores externos, la ruta de transporte de Void, el análisis en tiempo real y la distinción entre las verificaciones realizadas en simuladores y en dispositivos físicos.

### Límites de los frameworks y las plataformas

- La transmisión de solicitudes HTTP y respuestas, así como el uso de TCP nativo, están cubiertos por contratos compartidos. El servicio de archivos, WebSockets, otros módulos de Node.js y la propagación del contexto asincrónico requieren su propio trabajo de compatibilidad. Los registros de inventario indican el estado de cada componente. El nivel de compatibilidad no es un entorno de ejecución general de Node.js.
- Las funciones `passThroughOnException`, WorkerEntrypoint/RPC y Service Worker no son compatibles con este formato. Los campos de tipo “Request” específicos para Workers son cubiertos únicamente en los casos en que se indica en el inventario de compatibilidad. El campo `Request.cf` se conserva localmente y no se rellena con metadatos de la red de Cloudflare. La evaluación de Workers no debe obtener sus propios puntos de acceso locales antes de la instalación.
- La versión de CapacitorHttp no ha sido probada; por lo tanto, deje esta función desactivada durante esta versión preliminar. El paquete incluye un transporte TCP/TLS nativo y las fuentes de integración de documentos (iOS SPM / Android Gradle). Para la renderización de documentos en un navegador común, se utiliza Fetch del navegador; para la renderización nativa de documentos, se necesita Capacitor.

### Límites de seguridad y de red

- Trate todo lo que está disponible en la aplicación como si fuera algo que los usuarios pudieran leer fácilmente. No incluya credenciales de bases de datos, tokens de servicio u otros secretos de servidor en la aplicación.
- En el caso de detectar límites de ejecución remota, la compilación elimina las implementaciones en el servidor, incluyendo su código SQL, del paquete de clientes. Esto no es un escáner de secretos general: consulte el informe de compilación generado y los archivos cargados antes de enviar el producto.
- Se deben autenticar y autorizar las solicitudes en el Worker desplegado. La función `remote.getToken` puede proporcionar las credenciales existentes, y el renderizado nativo admite sesiones de cookies gestionadas por el servidor. La biblioteca no proporciona un sistema de autenticación. Una URL configurada en `remote.origin` no protege el punto final del servicio.
- El HTML generado por el Worker tiene acceso a los plugins de Capacitor de la aplicación. Renderiza únicamente contenido de confianza de tu aplicación. Evita usar esta integración para mostrar páginas externas arbitrarias.

Consulte las [instrucciones de seguridad de integración](integration.md) para obtener información sobre los límites entre el cliente y el servidor, así como sobre los controles relacionados con la migración.

Con una importación directa de un Worker, las sub-solicitudes correspondientes a ese Worker pueden volver a entrar en el controlador de UI. En Capacitor, las solicitudes HTTP(S) salientes utilizan el transporte nativo empaquetado, incluso cuando se envían desde un Worker dedicado. Este transporte maneja encabezados, redirecciones y bytes de respuesta, sin tener que recurrir a las restricciones de CORS del navegador. En un navegador tradicional, las solicitudes salientes utilizan Fetch del navegador y quedan sujetas a sus restricciones de CORS y de encabezados. Ninguno de los modos de ejecución es capaz de aislarse de otro Workerd.

### Transporte del Worker y ciclo de vida de los recursos

El transporte aislado transmite las cargas y las respuestas a demanda mediante fragmentos de MessagePort. Las cargas se dividen en fragmentos de 64 KiB. Los controladores pueden empezar antes de EOF y la cancelación libera el lector de carga. Se conservan status, statusText, las cabeceras, la cancelación del cuerpo, la interrupción tras recibir las cabeceras y la finalización en segundo plano. Se rechazan las respuestas no válidas, usadas o bloqueadas, y las respuestas opacas o de error con estado 0. Los errores conservan el nombre y el mensaje, sin su identidad ni la traza de pila. Los motivos personalizados de interrupción o cancelación no se transmiten al Worker. El cuerpo de una respuesta conserva recursos hasta que se consume, se cancela o se liberan sus recursos. `drain()` supervisa el trabajo en segundo plano y no espera a que se consuma el cuerpo.

## Entorno de ejecución y contexto asíncrono

El controlador original del Worker sigue siendo el punto de entrada de Cloudflare. Instala el plugin de Vite o esbuild solo en la compilación de Capacitor o del navegador. Sus alias seleccionan las implementaciones locales de las API. La compilación para Cloudflare conserva las implementaciones nativas de `node:*` y `cloudflare:*`. `getExecutionEnvironment()`, disponible también desde `cf-workers-native/environment`, distingue Cloudflare Workers, los hosts nativos de Capacitor, los workers del navegador, los navegadores y los entornos desconocidos. Un Dedicated Worker del navegador es distinto de Cloudflare Workers. Si intentas instalar el entorno de ejecución de Capacitor en Cloudflare Workers, la instalación falla antes de modificar los valores globales.

Las compilaciones de Capacitor transforman las funciones asíncronas y los generadores y conservan `await` en el nivel del módulo. Así se restauran inmediatamente los ámbitos de AsyncLocalStorage y las continuaciones de Promise conservan sus propios almacenes. No es necesario modificar los controladores. Se rechazan como callbacks de ámbito ALS los callbacks asíncronos nativos creados fuera de este proceso de compilación, por ejemplo mediante `eval`. Cloudflare sigue usando su implementación nativa del contexto asíncrono.

En iOS y Android se obtienen las respuestas de documentos de forma incremental. Las cargas de documentos nativos siguen pasando por un búfer y se rechazan antes de la concatenación si superan 8 MiB. Para transmitir cargas por flujo, utiliza el entorno limitado a fetch. Las lecturas por flujo de KV basado en localStorage decodifican de forma diferida fragmentos de tamaño limitado. La propia API de almacenamiento devuelve necesariamente el registro codificado completo. Siguen aplicándose sus límites de almacenamiento síncrono y de cuota.
