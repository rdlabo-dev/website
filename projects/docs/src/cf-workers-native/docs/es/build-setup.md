---
title: "Configuración de la compilación"
sourceRevision: "08294f510fa4d9d608db9bc8a9964cb5c51842fed830c5fe8cca31ff55592e0f"
---
# Configuración de la compilación

Elige primero el framework de tu aplicación y luego configura la herramienta de compilación que vayas a utilizar para iOS, Android o Capacitor. La guía del framework identifica el punto de entrada del Worker y los límites de ejecución. El plugin de la herramienta conecta ese punto de entrada a la aplicación móvil. Mantén separada la compilación existente de Cloudflare.

Usa una configuración y un directorio de salida independientes para la compilación móvil. El plugin lee el punto de entrada del servidor y la configuración de despliegue para generar una copia móvil sin modificar los originales. Vite rechaza los entornos SSR o de servidor y las configuraciones con el plugin de Cloudflare para Vite. Ambas herramientas rechazan directorios de salida con archivos de entrada conocidos del servidor y enlaces existentes en el directorio de salida, para evitar escribir a través de ellos. Evita reutilizar un directorio de despliegue arbitrario de Cloudflare como salida móvil: el plugin no puede identificar todos los directorios de compilación personalizados. OpenNext compila las rutas en un directorio temporal dentro de `node_modules/.cache/workers-capacitor/opennext`, fuera de `.next` y `.open-next`.

Esta separación de las compilaciones conserva el despliegue existente en Cloudflare. Opciones explícitas del cliente como la ejecución local, el origen remoto y `getToken` controlan qué solicitudes llegan al despliegue y cómo se autentica el cliente. No modifican las rutas del servidor, su lógica de autorización ni sus enlaces.

## Elige el punto de entrada del entorno de ejecución

En todos los hosts se utiliza el mismo plugin del empaquetador, `workersCapacitorPlugin`. Solo cambia la importación del entorno de ejecución en la aplicación. El código del Worker y las opciones de ejecución son comunes.

| Anfitrión      | Importación en tiempo de ejecución                                        | Configuración nativa                                        |
| --------- | ----------------------------------------------------- | --------------------------------------------------- |
| iOS       | `workersIOS` de `cf-workers-native/ios`             | [UIKit / SwiftUI](native-embedding.md#ios)          |
| Android   | `workersAndroid` de `cf-workers-native/android`     | [Aplicación Android existente](native-embedding.md#android) |
| Capacitor | `workersCapacitor` de `cf-workers-native/capacitor` | [Capacitor app](integration.md)                     |

Se debe utilizar `cf-workers-native@0.1.7`, junto con las dependencias nativas correspondientes. Para más información, consulte [configuración de dependencias](native-embedding.md#dependency-setup). Se debe compilar la entrada correspondiente para cada destino, y luego empaquetar todo el directorio de salida. Los ejemplos existentes de Capacitor utilizan `workersCapacitor`; las mismas opciones se aplican a `workersIOS` y `workersAndroid` en sus hosts de SDK.

## Frameworks

En la primera versión móvil, mantenga la ejecución de la red por defecto y configure la URL HTTPS del Worker desplegado. Las API de servidores no compatibles pueden seguir utilizando ese Worker; no es necesario que tengan complementos locales para su funcionamiento. Una biblioteca del lado del cliente que rechaza el origen de WebView antes de enviar una solicitud, todavía necesita una modificación en su integración. El envío remoto no corrige este tipo de errores de inicialización del cliente.

La ejecución en red requiere conectividad. Una mutación fallida se reporta al llamador, sin que haya una reproducción automática. La selección de la ruta ocurre antes de que se ejecute el manejador local; una excepción local nunca hace que la solicitud sea reejecutada de forma remota. Si una ruta local opcional no puede dividirse de manera segura, se mantiene todo el Worker de forma remota e se inspecciona el informe de asignación generado. El atributo `execution: "local"` requiere su propio perfil de API compatible y no se incluye en este recurso alternativo.

Las siguientes integraciones incluyen ejemplos y pruebas. La compatibilidad abarca las formas de ejecución descritas aquí. Consulta las restricciones de las API y de las aplicaciones en [límites de compatibilidad](compatibility.md).

| Marco/Contexto          | Ejecución y alcance verificado                                                                                                                                                                                    | Configuración inicial                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Hono               | Los controladores locales de búsqueda y las páginas HTML; el enrutamiento de solicitudes, los formularios y el comportamiento de respuesta a las solicitudes se prueban en los dispositivos Hono. Las solicitudes que dependen de la nube utilizan un envío remoto.                                             | [Entrada de Hono](#hono), [ejemplo de renderizado nativo](../demo/rendering)                       |
| Workers Express    | Ejecución local a través de `cloudflare:node`; herramientas para la renderización de API y HTML. Las solicitudes que dependen del servicio en la nube se realizan de forma remota.                                                                                       | [Punto de entrada de Workers Express](#workers-express), [ejemplo de renderizado nativo](../demo/rendering) |
| Void React Pages   | SSR, cargadores y acciones en el Worker remoto; procesamiento de datos por parte del cliente y formularios en WebView. Se debe utilizar Void / @void/react 1.1.12 o una versión más reciente. Los paquetes publicados con esta versión pasan la prueba en el simulador de iOS y en el emulador de Android. | [Configuración y verificación de Void](void.md)                                                   |
| Next.js / OpenNext | La ejecución en red es la opción predeterminada. Las compilaciones generadas pueden utilizar rutas GET estáticas a nivel local, mientras que las solicitudes del protocolo D1, middleware y Next se mantienen en modo remoto. Consulte los límites de versión y configuración aplicables.     | [Configuración y límites de OpenNext](opennext.md)                                                 |

### Hono

Conecte el controlador de Fetch existente de la aplicación. Por ejemplo:

```ts
import { Hono } from "hono";

const app = new Hono();
app.get("/", (c) => c.html("<h1>Hello from Hono</h1>"));
app.get("/api/hello", (c) => c.json({ hello: "world" }));
export default app;
```

En el plugin de [Vite](#vite) o [esbuild](#esbuild), haz que la opción `worker` apunte a este punto de entrada. Usa `render: "/"` para las páginas gestionadas por el Worker. Al integrar un frontend existente con la API, omite `render`. Sigue la [guía de integración de aplicaciones](integration.md) para configurar Capacitor, los enlaces con la nube y la autenticación.

Empieza con la opción predeterminada `execution: "network"` y asigna a `baseURL` la URL HTTPS del Worker desplegado. Las solicitudes remotas usan su origen salvo que indiques otro origen desplegado mediante `remote.origin`. Para permitir la distribución de ciertas implementaciones en el dispositivo, asigna a `execution` un array de rutas. Se admiten patrones de Hono como `/app/*`. El permiso incluye los datos de las dependencias retenidas y respeta los límites del servidor detectados. Consulta la [selección de rutas locales](cloudflare-bindings.md#selecting-local-routes).

### Workers Express

El ejemplo utiliza el paquete real `express` y el estilo de entrada de Workers.

```ts
import express from "express";
import { httpServerHandler } from "cloudflare:node";

const app = express();
app.use(express.json());
app.get("/api/hello", (_req, res) => res.json({ hello: "world" }));
app.listen(3000);
export default httpServerHandler({ port: 3000 });
```

Se debe utilizar los plugins [Vite](#vite) o [esbuild](#esbuild) únicamente en la construcción del proyecto para dispositivos móviles o en navegadores. Nunca se debe utilizar la construcción realizada con Cloudflare. Este plugin proporciona adaptadores `node:http` y `node:net` compatibles con Workers, además de polyfills para navegadores. El [inventario de compatibilidad](compatibility.md) registra los módulos y las versiones verificadas. `listen(3000)` regresa un manejo de datos en memoria, no un puerto TCP activo. El plugin es compatible tanto con Hono como con Workers Express; el código del framework se mantiene sin cambios.

La opción predeterminada, `execution: "network"`, mantiene que el Worker funcione de forma completamente remota. Para configurar esto, se debe establecer `baseURL` en `workersCapacitor()`, utilizando la URL HTTPS del Worker desplegado. La opción `remote.origin` debe utilizarse únicamente cuando el origen remoto debe diferir del origen indicado en `baseURL`. Si se trata de una aplicación Express que funciona de forma independiente, se debe agregar la opción `execution: "local"` a las opciones del plugin Vite o esbuild. Esto permite que toda la implementación del Worker y los datos fijos se envíen al dispositivo. No se debe utilizar esta opción con secretos del servidor. Las configuraciones de conexión al servidor pueden hacer que la opción `local` no funcione correctamente. Para más información, consulte [políticas de ejecución](cloudflare-bindings.md#choosing-execution).

#### Tipos de TypeScript

El paquete proporciona el tipo `cloudflare:node` para el adaptador `httpServerHandler` que admite. Para una compilación de navegador sin declaraciones de tipos de Workers, añádelo a `compilerOptions.types` en `tsconfig.json`:

```json
{ "compilerOptions": { "types": ["cf-workers-native/cloudflare/apis/types"] } }
```

Guarde cualquier otro tipo que su proyecto ya utilice. Se trata de una entrada que solo incluye el tipo del elemento; no sea necesario importarla durante el tiempo de ejecución. Los proyectos que utilizan tipos de Workers generados deben mantener esas declaraciones. No es necesario utilizar archivos `cloudflare.d.ts` o `client.d.ts` que pertenezcan a la aplicación.

### Angular en Workers

Esta integración está pendiente de verificación. Su objetivo es llevar a Capacitor una **aplicación Angular SSR que ya esté desplegada en Cloudflare Workers**, conservando su renderizado, enrutamiento e hidratación. Antes de poder anunciar la compatibilidad hacen falta una configuración específica del punto de entrada del Worker y un ejemplo que supere las pruebas de aceptación.

El soporte de Vite o Esbuild por sí solo no garantiza el soporte para Angular SSR. La integración de un frontend separado, que solo utiliza la función Fetch, representa un caso de uso diferente.

## Herramientas

Estas versiones describen la compilación móvil independiente. La construcción en la nube de un framework puede utilizar herramientas o versiones diferentes. Es importante mantenerla sin cambios y conectar el Worker generado, tal como se describe en la guía del framework.

| Construir              | Configuración inicial                                      | Entrada                                                                              |
| ------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| Vite 7             | Plugin `cf-workers-native/tooling/vite`    | Entradas relacionadas con TypeScript/JavaScript Worker, incluyendo el resultado de la ejecución del framework, como se describió anteriormente. |
| esbuild 0.28       | Plugin `cf-workers-native/tooling/esbuild` | Entradas relacionadas con TypeScript/JavaScript Worker, incluyendo el resultado de la ejecución del framework, como se describió anteriormente. |
| Módulos ES de navegadores | Código fuente del Worker indicado explícitamente más abajo               | JavaScript compatible con los navegadores.                                                 |

Otros paquetes no son compatibles en este momento. Por favor, agregue estos plugins únicamente a la versión para dispositivos móviles o en el navegador; nunca a la versión de Cloudflare.

### Vite

Añada el plugin a la configuración de Vite para dispositivos móviles/navegadores:

```ts
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default defineConfig({
  plugins: [workersCapacitorPlugin({ worker: "./src/worker.ts" })],
});
```

`src/worker.ts` es la entrada de la aplicación que ya existe, y que exporta un manejo de solicitudes de tipo Fetch (por ejemplo, el `export default app` de Hono). No se trata de un módulo de transporte de bibliotecas. La ruta del plugin `worker` es relativa al nodo raíz de Vite; también se pueden utilizar caminos absolutos. El plugin conecta esa entrada con la importación normal de paquetes. No es necesario utilizar ninguna importación especial o archivo de código generado en el código de la aplicación.

### esbuild

En el caso de esbuild, utilice el mismo código de aplicación con esta configuración de compilación.

```js
import { build } from "esbuild";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/esbuild";

await build({
  entryPoints: ["src/main.ts"],
  outdir: "www",
  bundle: true,
  format: "esm",
  platform: "browser",
  plugins: [workersCapacitorPlugin({ worker: "./src/worker.ts" })],
});
```

La ruta de acceso es relativa a `absWorkingDir` (o al directorio actual). Se debe servir todo el directorio de salida, incluyendo los archivos de assets generados por los Worker y los módulos directos. La compilación de los Worker utiliza las transformaciones de compatibilidad del plugin; los plugins adicionales de la aplicación no se aplican al paquete de los Worker. Se requiere que el output ESM del navegador se haga con `outdir` o `outfile`. Los archivos de Worker deben estar compilados en un único archivo de JavaScript; no se admiten archivos CSS o archivos separados.

### Módulos ES del navegador sin empaquetador

Este camino está destinado únicamente para la integración con Fetch. No prepara automáticamente los archivos de documentos nativos. Sin un bundler, copie la carpeta `dist` del paquete en su carpeta pública `lib`. Luego, utilice las importaciones de módulos ES normales y relativas.

```js
// main.js (cargado con <script type="module">)
import { workersCapacitor } from "./lib/index.js";

const runtime = workersCapacitor({
  baseURL: "https://api.example.com/api/",
  worker: {
    createWorker: () =>
      new Worker(new URL("./worker-entry.js", import.meta.url), {
        type: "module",
      }),
    loadDirect: async () => (await import("./worker.js")).default,
  },
});
await runtime.ready;
```

```js
// worker-entry.js
import { serve } from "./lib/browser/isolated/transport.js";
import worker from "./worker.js";
serve(worker);
```

El archivo `worker.js` exporta el controlador de solicitudes de tipo Fetch. Todas sus dependencias deben ser módulos ES que sean compatibles con navegadores, y cuyas URLs sean resoluble. Este camino no transforma código en TypeScript, ni importaciones desde npm, ni API de Node.js, ni importaciones de tipo `cloudflare:*`. El equivalente público del archivo `lib/browser/isolated/transport.js` es `cf-workers-native/browser/isolated`.
