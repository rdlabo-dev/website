---
title: "Void"
sourceRevision: "95de7c234db503cdd1ba352d442e207d89418332047b8da48ad67fe26da4dcfb"
---
# Void React Pages

[Void](https://void.cloud/) compila aplicaciones full-stack y genera un Worker de Cloudflare y los recursos del cliente. Esta integración utiliza **Void / @void/react 1.1.12, React Pages y D1**, los recursos del cliente empaquetados y el Worker remoto existente. Con permisos explícitos de ruta también puedes distribuir en el dispositivo los controladores GET públicos compatibles.

## Lleva tu aplicación de Void a dispositivos móviles

Siga desarrollando su aplicación utilizando Void. Añada también una versión para iOS y Android para sus usuarios. Esta guía conecta los recursos generados por Void, tanto en el nivel de Worker como en el de cliente, con la construcción de la aplicación para dispositivos móviles.

Si esta es tu primera aplicación móvil, comienza con la configuración de [Capacitor](integration.md#2-install-capacitor-and-this-package). Luego, utiliza la configuración de compilación de Void en la versión móvil correspondiente. ¿Ya tienes una aplicación nativa? Sigue la [guía de incrustación para iOS o Android](native-embedding.md) y selecciona la entrada de tiempo de ejecución correspondiente a ese host, con la misma configuración de compilación.

La información de aceptación que se presenta a continuación abarca la integración de Capacitor. Al incrustar Void en una aplicación nativa ya existente, es necesario verificar los flujos de trabajo de dicha aplicación.

## Compilación y conexión

Primero, construya la aplicación Void de manera normal, utilizando Node **24.21.0 o una versión más reciente**. Mantenga sin cambios las configuraciones de `voidPlugin()` y `voidReact()`. Void emite los archivos `dist/ssr/index.js`, `dist/ssr/wrangler.json` y `dist/client/`.

En la configuración separada de Capacitor Vite 7, utilice los archivos que se hayan generado. Mantenga la configuración y la versión de Vite propias de Void sin cambiarlas.

```ts
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default defineConfig({
  publicDir: "../dist/client",
  plugins: [
    workersCapacitorPlugin({
      worker: "../dist/ssr/index.js",
      workerConfig: "../dist/ssr/wrangler.json",
      assetsExecution: "remote",
    }),
  ],
  build: { outDir: "../www", emptyOutDir: true },
});
```

Estos caminos asumen que la raíz de construcción de Capacitor es un subdirectorio de aplicaciones, como por ejemplo `capacitor/`. Es importante mantener su salida separada de la carpeta `dist/` de Void. La configuración generada proporciona los valores de D1 y ASSETS; no es necesario analizar el archivo `void.config.ts` ni duplicar manualmente los nombres de los valores asignados. Utilice el archivo `workers-capacitor-server.json` generado por Capacitor para verificar que el modo de ejecución sea `worker`.

La entrada relacionada con Capacitor utiliza la API pública habitual.

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";

const runtime = workersCapacitor({
  baseURL: "https://worker.invalid/",
  remote: { origin: "https://your-deployed-worker.example" },
  render: "/",
});
await runtime.ready;
```

El Worker existente gestiona las solicitudes de páginas, los cargadores y las acciones. El acceso a D1 sigue en ese Worker. `publicDir` copia los recursos generados del cliente en la aplicación nativa. El host de documentos los sirve localmente en las mismas rutas, de modo que la hidratación y las interacciones usan el JavaScript y CSS empaquetados. `assetsExecution: "remote"` mantiene en remoto el enlace ASSETS del Worker y permite seguir sirviendo los archivos empaquetados. En el informe, `mode: "worker"` describe la ejecución del servidor. El host de documentos de la biblioteca muestra la respuesta como documento. Consulta la [guía de integración](integration.md) para instalar Capacitor y configurar la autenticación y el renderizado. La prueba nativa utiliza esta misma configuración.

## Ejecución de rutas GET públicas

Los plugins de compilación reconocen específicamente la salida de Void 1.1.12 cuando `execution` contiene permisos explícitos para rutas GET. Pueden aislar controladores HTTP públicos estáticos y React Pages sin dependencias del servidor. Las rutas que utilizan D1, las mutaciones, las solicitudes con cabeceras Cookie o Authorization, las rutas dinámicas y las internas del framework siguen siendo remotas. La presencia de middleware, diseños o configuraciones de cabecera personalizados impide esta optimización. Las rutas que no se reconozcan se rechazan para evitar descartar su middleware.

Añade permisos al plugin de compilación de Capacitor, por ejemplo `execution: [{ method: "GET", path: "/about" }, { method: "GET", path: "/api/hello" }]`. Revisa `workers-capacitor-server.json`: `mode: "routes"` y el indicador `remote` de cada ruta explican el resultado. El permiso autoriza la distribución del controlador y de los datos fijos que conserva. Debes comprobar por separado si esos datos son públicos. Usa como `baseURL` la URL HTTPS del Worker desplegado para las demás solicitudes. Puedes especificar otro destino mediante `remote.origin`.

La prueba de aceptación en el navegador comprueba Vite y esbuild en Chromium y WebKit: ejecución pública de SSR y API, selección de ejecución remota y exclusión del código de base de datos del JavaScript y los mapas de código fuente. Compila la biblioteca y ejecuta `npm --prefix demo run test:void:routes` para reproducirla. Las pruebas nativas utilizan Vite en un simulador con iOS 26.1 y un emulador con Android API 36.1. Comprueban SSR público local, una actualización del estado de React después de la hidratación, acceso local a la API, selección remota autenticada, inserción en D1 desde un formulario con comprobación en la base de datos y navegación a una página exclusiva del cliente. Ejecuta las plataformas de una en una:

```sh
VOID_ROUTES=1 UPSTREAM_PLATFORM=ios UPSTREAM_DEVICE=<simulator-UUID> node --test demo/tests/void/native.test.mjs
VOID_ROUTES=1 UPSTREAM_PLATFORM=android UPSTREAM_DEVICE=<emulator-serial> node --test demo/tests/void/native.test.mjs
```

Este perfil abarca un conjunto concreto de rutas generadas. No supone que todo el entorno de ejecución de Void sea compatible con la ejecución local. Si el generador no se reconoce o la configuración de rutas no es compatible, se mantiene la ejecución remota del Worker.

## SSR y páginas que se renderizan solo en el cliente

`export const ssr = false` suprime el HTML generado en el servidor por parte de la componente de página. Esto **no** hace que el cargador basado en D1 sea seguro para ejecutarse en el dispositivo. Es importante mantener que la solicitud se realice de forma remota: Void obtiene los datos del cargador en el Worker, y el navegador renderiza la componente. Las páginas SSR normales reciben el HTML inicial y se hidratan con los recursos del cliente de Void. En ninguno de los casos es necesario convertir la aplicación existente en una SPA o reemplazar sus formularios con llamadas de API personalizadas.

## Alcance de la verificación

El [ejemplo independiente](../demo/void/README.md) y sus pruebas cubren el Worker generado en workerd local con D1, la compilación remota de Capacitor, el transporte fetch, el HTML inicial de SSR, la hidratación de React y una acción de formulario cuyo efecto en la base de datos se verifica en Chromium y WebKit. Una página exclusiva del cliente reutiliza el mismo cargador D1 y aparece solo después del renderizado en el cliente. Las pruebas verifican también que el esquema del servidor y el SQL queden fuera de la compilación del dispositivo. Los componentes del cliente sí se incluyen.

La prueba del navegador usa workerd local para atender las solicitudes de red. La prueba nativa (`demo/tests/void/native.test.mjs`) utiliza HTTPS y la API pública de documentos para verificar SSR con D1, hidratación, inserción desde un formulario con comprobación en la base de datos y renderizado exclusivo del cliente en un simulador de iOS 26.1 y un emulador con Android API 36.

Utiliza la **versión 1.1.12 o posterior** para la navegación en Capacitor en iOS. [Void 1.1.12](https://github.com/voidzero-dev/void/releases/tag/v1.1.12) incorpora nuestra [corrección de la navegación con Capacitor en el proyecto original](https://github.com/voidzero-dev/void/pull/485). Las pruebas utilizan los paquetes 1.1.12 publicados sin modificar el router ni el origen predeterminado `capacitor://localhost` de Capacitor. Las versiones anteriores rechazan ese esquema. Que se reciba el HTML inicial no demuestra que funcione la navegación.

La aceptación de dispositivos físicos específicos para Void, la integración con Cloudflare, la autenticación en producción, los eventos de los plugins nativos, Vue, Svelte, Solid, así como otras conexiones de Void y la ejecución local en worker completos, no han sido verificados.

Construya los archivos de los Worker y Capacitor desde la misma aplicación. La implementación de diferentes versiones de cliente/servidor de forma independiente puede causar problemas en la carga de datos o en las acciones realizadas por los Worker. Una aplicación instalada con versiones anteriores debe seguir siendo compatible con el Worker que se ha implementado. Los caminos que no están en el paquete seguirán dirigidos al Worker.

Solo se deben incluir archivos públicos que puedan evitar la autenticación de Worker, los middleware y las reglas de respuesta de headers. Capacitor no aplica los parámetros `_headers` ni `_redirects` de Cloudflare a los archivos incluidos en el paquete. Vite tampoco toma en consideración los archivos que cumplen con las reglas de `.assetsignore` generados por Void. La inclusión de archivos como `.dev.vars` o `wrangler.json` en esa lista no excluye esos archivos del paquete público. Revisa `dist/client` antes de copiarlo. Si contiene archivos excluidos de la entrega por parte de Cloudflare, solo se deben incluir los archivos públicos en un directorio separado, y ese directorio se utilizará como `publicDir`. No se deben incluir datos privados, salidas del servidor, `_headers` ni `_redirects` en los archivos copiados. El HTML prerendido no se selecciona automáticamente para la renderización local. Esta configuración todavía requiere una conexión para las páginas iniciales y las operaciones D1; no se trata de una solución de SSR sin conexión.

La autenticación y autorización siguen siendo responsabilidades de la aplicación. El ejemplo no cuenta con autenticación y no debe ser implementado como punto de acceso de datos en producción. La eliminación del código del servidor no es un método para detectar secretos; nunca se deben incrustar credenciales en las páginas del cliente, variables públicas o en la configuración de Capacitor.
