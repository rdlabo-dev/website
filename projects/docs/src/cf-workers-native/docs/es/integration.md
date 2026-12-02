---
title: "Integración con Capacitor"
sourceRevision: "1915798ff91011d23d9112d443021b39438de8d45ebbc9771d9c1ffc4423ea6c"
---
# Integra una aplicación existente de Workers con Capacitor

Si ya tienes una aplicación [iOS](native-embedding.md#ios) o [Android](native-embedding.md#android), consulta la guía de integración en aplicaciones nativas. Esta guía explica cómo usar una aplicación de Capacitor, incluida la creación de una al empezar una aplicación móvil o para utilizar los plugins de Capacitor de uso general.

Lleva las páginas de Workers a una aplicación para iOS y Android con Capacitor. Añade una compilación móvil, conecta el punto de entrada del Worker y utiliza Capacitor para la estructura nativa y los plugins. Conserva la compilación en la nube, el renderizado, las rutas, la lógica de negocio y la autenticación.

Síganse los pasos del [flujo de trabajo](#workflow) a continuación, o proporcione el [prompt de integración](#prompt-to-give-your-ai-assistant) a un asistente que tenga acceso al repositorio de su aplicación.

El criterio de éxito principal es una aplicación nativa que funcione correctamente, con un mínimo esfuerzo de integración. No se requiere una nueva arquitectura de aplicación. Se mantienen los documentos HTML comunes, los enlaces y los formularios que la aplicación utiliza. La conversión a SPA, un nuevo router de cliente, el rediseño del App Shell, la separación entre SSR/API y la adición de hydration no son requisitos previos.

## Antes de empezar

Esta ruta está destinada a un desarrollador que tiene una aplicación web de Workers y quiere agregar una versión móvil. Capacitor proporciona los proyectos nativos; cf-workers-native conecta las páginas y solicitudes existentes de Workers.

Prepara lo siguiente:

- La fuente de la aplicación y una versión funcional de la página web. Como primer ejemplo, utilice [Hono / Express Pages](../demo/rendering/README.md) o [Void + D1](../demo/void/README.md).
- La URL de un Worker de **prueba** desplegado para las páginas, los datos y la autenticación que dependen de la nube. Conserva D1 y las credenciales del servidor en ese Worker.
- Nodos y las herramientas de desarrollo de plataformas: macOS con Xcode para iOS, o el conjunto de herramientas para Android. Siga las instrucciones en [Capacitor’s environment setup](https://capacitorjs.com/docs/getting-started/environment-setup) y los requisitos de versión de su framework.
- Un nombre y una identificación para las aplicaciones móviles. Para la primera ejecución, basta con un simulador o emulador.

El primer hito es la página existente que se muestra en la aplicación, un enlace que permite el navegación, y una acción de formulario o de datos que tiene éxito. Luego, verifique todo el proceso completo, incluyendo el inicio de sesión y el manejo de la sesión, en la [lista de verificación de aceptación](#6-verify-the-existing-application-in-capacitor). La autenticación web podría requerir una configuración de llamadas de retorno desde el dispositivo móvil;

Esta guía requiere una configuración de desarrollo móvil y una configuración de proyecto nativo. La firma de documentos, la creación de cuentas de almacenamiento, la presentación y la revisión de los proyectos ocurrirán después de que la aplicación funcione correctamente.

## Instrucciones para tu asistente de IA

```text
Follow https://github.com/rdlabo-dev/cf-workers-native/blob/v0.1.8/docs/integration.md
to bring this app to iOS and Android with cf-workers-native.
Preserve its pages, routes and authentication; verify it on the target platforms.
```

Proporcione las plataformas objetivo, el ID/nombre de la aplicación, y si está disponible, la ubicación del Worker de prueba existente. El asistente debe inferir los datos relacionados con el framework y los scripts del repositorio, y solo debe solicitar las opciones de producto que no estén disponibles o que no pueda inferir por sí mismo.

## Flujo de trabajo

Siga los pasos de seguridad y verificación indicados a continuación. Las implementaciones en la nube y la publicación de aplicaciones requieren la autorización explícita del usuario.

1. Examina la aplicación y elige entre renderizado HTML nativo e integración limitada a Fetch.
2. Instale Capacitor y este paquete en la aplicación.
3. Configurar la construcción nativa y conectar el Worker existente.
4. Verifique que el comportamiento siga siendo el mismo; solucione únicamente las incompatibilidades que se han identificado.
5. Verifique la seguridad y asegúrese de que el flujo de aplicación sea correcto.

## 1. Examina la aplicación y elige el tipo de integración

Comience con el [inventario de integración del framework](build-setup.md#frameworks). La integración de Angular SSR en Workers aún no está verificada; el soporte dla herramienta de desarrollo por sí solo no garantiza la compatibilidad con el framework. En el caso de Void, siga las instrucciones y requisitos de versión que se proporcionan en su guía de integración.

Lea el contenido relacionado con el “Worker”, construya los scripts necesarios, configure el Wrangler, establezca las rutas de las páginas, el código de middleware y el código de autenticación. Anote estas decisiones en el plan de implementación, en lugar de crear un documento de progreso permanente.

- ¿Qué rutas generan archivos HTML, JSON y recursos estáticos?
- ¿Qué páginas requieren el uso de D1, otros parámetros, secretos o una sesión previa para su renderización?
- ¿Qué dependencias pueden ejecutarse localmente, y cuáles requieren que el Worker ya desplegado funcione también en ese contexto?
- ¿Qué medidas se utilizan para autenticar las llamadas a la API? ¿Dónde se aplica la autorización y la gestión de los derechos de acceso?
- ¿La navegación requiere más contenido generado por el servidor? Se deben incluir los diseños anidados, los redireccionamientos, las solicitudes de datos del framework y las mutaciones, no solo la primera página.
- ¿Qué activos y API de ejecución deben estar disponibles localmente?

Se debe preservar la versión de la aplicación que ya existe en la nube. Solo se debe agregar la integración con Vite o esbuild a la versión desarrollada con Capacitor. No se debe agregar un servidor Node HTTP, reemplazar el controlador nativo, incrustar un iframe, ni importar archivos de transporte internos de la biblioteca en el código de la aplicación.

Elija la integración más pequeña que permita mantener la funcionalidad de la aplicación.

- **Frontend existente que llama a las API del Worker:** conserva el frontend e inicializa el entorno limitado a Fetch antes de montarlo. No hace falta migrar el renderizado.
- **Workers que devuelven HTML (Hono/TSX, Workers Express, OpenNext):** Utilice la renderización nativa del documento con `render`. Preserve el mecanismo de enrutamiento y la forma en que se realiza la renderización, siempre que sea posible.
- **Solicitudes que dependen de la nube:** configura la ejecución remota e inspecciona el informe de compilación. Conserva el controlador existente. Enviar todo el Worker a ejecución remota es una alternativa de compatibilidad: los recursos del cliente aún pueden servirse en local. Cuando sea seguro, empaqueta la salida pública del cliente que genere el framework y verifica por separado las solicitudes de recursos.

## 2. Instala Capacitor y este paquete

Utiliza Capacitor 8 y los paquetes de plataforma compatibles. Sigue la [guía de instalación de Capacitor](https://capacitorjs.com/docs/getting-started) para preparar los SDK de cada plataforma. En el paquete de la aplicación, reutiliza la configuración de Capacitor si ya existe:

```sh
npm install @capacitor/core@8 @capacitor/ios@8 @capacitor/android@8
npm install -D @capacitor/cli@8 typescript
npx cap init
```

En el ejemplo de Vite que se presenta a continuación, instale `vite@7` como una dependencia de desarrollo, si aún no está presente en la lista de dependencias. Es mejor mantener el setup de esbuild ya existente, en lugar de agregar Vite.

Configura el identificador y el nombre de la aplicación y establece `webDir: "www"`. En iOS utiliza Swift Package Manager. Esta biblioteca no incluye integración con CocoaPods. Instala la versión preliminar de npm indicando la versión exacta. La etiqueta `latest` incluye las versiones preliminares 0.x:

```sh
npm install --save-exact cf-workers-native@0.1.7
```

Para obtener una versión de la fuente, cree un archivo tar con los archivos necesarios, obtenidos a partir de la copia de este repositorio.

```sh
# En la copia local del SDK:
npm install
npm pack

# En el paquete de la aplicación:
npm install /path/to/cf-workers-native/cf-workers-native-0.1.7.tgz
```

La opción `npm pack` ejecuta la construcción del SDK a través de `prepack`. Se instael archivo tar generado, en lugar del directorio de comprobación. Las instalaciones en este directorio pueden crear enlaces simbólicos hacia el árbol del SDK; esto incluye caminos recursivos cuando la aplicación se encuentra dentro de ese directorio de comprobación. El nombre del archivo tar utilizado anteriormente refleja la versión actual del código fuente.

El paquete se instala con el nombre `cf-workers-native`. El directorio de la copia local puede conservar el nombre del repositorio. La versión preliminar `workers-capacitor@0.1.1` utiliza el nombre anterior y carece de los puntos de entrada que se importan aquí. Usa las [dependencias JavaScript y nativas documentadas](native-embedding.md#dependency-setup) o, si compilas desde el código fuente, utiliza la misma revisión para todas ellas.

### Migración desde el antiguo paquete npm

Si su aplicación ya depende de `workers-capacitor`, elimínelo antes de instalar el paquete renombrado. Mantener ambas dependencias puede causar que Capacitor encuentre e registre el mismo plugin dos veces. En el paquete de la aplicación, se utiliza la versión 0.1.7.

```sh
npm uninstall workers-capacitor
npm install --save-exact cf-workers-native@0.1.7
```

Cambia las importaciones del entorno de ejecución de `workers-capacitor` a `cf-workers-native/capacitor` y utiliza el prefijo `cf-workers-native` en las demás subrutas del paquete. Vuelve a compilar los recursos web móviles con el comando habitual y ejecuta `npx cap sync` para regenerar las dependencias nativas de los plugins. Si empiezas un proyecto nuevo, sigue directamente los pasos de instalación anteriores.

Antes de compilar para una plataforma nativa, revisa los [requisitos del SDK nativo y las reglas de Gradle para los recursos en Android](development.md#capacitor-native-demo). Las reglas de recursos de Android deben estar en `android/app/build.gradle` en la aplicación.

Guarde los proyectos basados en de Capacitor dentro del paquete de la aplicación, y no en el árbol de código fuente de la biblioteca. Reutilice las dependencias y los scripts existentes, en lugar de crear una segunda aplicación innecesariamente.

## 3. Configura y compila la aplicación nativa

En el caso de una aplicación generada por Worker, agregue estos archivos junto con los archivos existentes de Worker.

```text
src/worker.ts             Existing Worker entry
capacitor/index.html     Runtime bootstrap only
capacitor/main.ts        Runtime initialization
capacitor/vite.config.ts Separate native build
capacitor.config.ts      webDir: "www"
```

```html
<!-- capacitor/index.html -->
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Application</title>
  </head>
  <body>
    <script type="module" src="/main.ts"></script>
  </body>
</html>
```

```ts
// capacitor/vite.config.ts
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";
const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
export default defineConfig({
  root: here("."),
  base: "/",
  plugins: [
    workersCapacitorPlugin({
      worker: here("../src/worker.ts"),
      workerConfig: here("../wrangler.jsonc"),
    }),
  ],
  build: { outDir: here("../www"), emptyOutDir: true, target: "es2022" },
});
```

Este ejemplo utiliza Vite. Para una construcción especificada por esbuild, utilice la opción [esbuild setup](build-setup.md#esbuild). No utilice Vite únicamente para reemplazar una construcción ya existente. La opción ESM en el navegador está disponible para JavaScript compatible con el navegador, pero no realiza automáticamente el proceso de configuración de los recursos de documento nativos.

Ajuste los caminos a la aplicación real. En el caso de OpenNext, el archivo a modificar es el `.open-next/worker.js` generado. Primero, construya ese archivo y configure explícitamente los valores de ASSETS si se utiliza. Se describe más información sobre la configuración adicional en la [guía de configuración](cloudflare-bindings.md).

```ts
// capacitor/main.ts — configuración del documento local
import { workersCapacitor } from "cf-workers-native/capacitor";
const runtime = workersCapacitor({
  baseURL: "https://your-worker.example.com/",
  render: "/",
});
await runtime.ready;
```

Para rutas remotas o ejecución remota de todo el trabajo, el destino predeterminado es `new URL(baseURL).origin`. Se debe establecer `remote.origin` solo cuando el destino desplegado diferesa de este origen lógico. Las opciones de autenticación, como `remote: { getToken: async () => getExistingSessionToken() }`, no requieren que se repita la URL; la gestión de sesiones sigue siendo responsabilidad de la aplicación.

La ruta de `baseURL` delimita las solicitudes que se interceptan. No se añade como prefijo a cada solicitud. Las compilaciones exclusivamente locales siguen ejecutándose en el dispositivo. Los destinos remotos deben usar HTTPS. Si `baseURL` contiene una URL ficticia, sustitúyela por la URL desplegada o conserva un valor explícito para `remote.origin`. Ahora, si se omite esta opción, se utiliza el origen de `baseURL`. Un valor explícito no válido produce un error. El origen de la aplicación sigue siendo `capacitor://localhost` en iOS y, normalmente, `https://localhost` en Android. Consulta el [contrato de las URL](runtime.md#url-contract).

`render` activa el renderizado nativo del documento, incluidos los enlaces y los formularios. Si ya tienes un frontend que se compila por separado, omite `render`, inicializa el entorno limitado a Fetch antes de montar la interfaz y utiliza una `baseURL` restringida a la API, como `https://your-worker.example.com/api/`. El frontend debe quedar fuera de ese ámbito. El punto de entrada del plugin debe ser el Worker de la API correspondiente. Revisa también su informe de ejecución remota.

Construir e instalar (agregar cada plataforma nativa solo una vez):

```sh
npx vite build --config capacitor/vite.config.ts
npx cap add ios
npx cap add android
npx cap sync
npx cap run ios
# O bien: npx cap run android
```

Construya antes de cada sincronización. La renderización de documentos utiliza los recursos incluidos en el paquete, y no el servidor de desarrollo de Vite. Para más información sobre el ciclo de vida y los recursos utilizados, vea [renderización nativa](native-rendering-api.md).

## 4. Conserva el comportamiento y corrige solo las incompatibilidades comprobadas

Compila y ejecuta el punto de entrada existente antes de proponer cambios en la arquitectura. Configura sus enlaces y su conexión con el Worker existente siguiendo la [guía de enlaces remotos](cloudflare-bindings.md). `remote.origin`, o el origen de `baseURL` si se omite, indica el destino. La clasificación de rutas se hace por separado: el plugin de compilación genera las reglas de envío a partir de la aplicación y su configuración.

Verifique la inicialización del cliente, así como el resultado de la ejecución del SSR. Una biblioteca de clientes que deriva un punto final HTTP(S) a partir de `window.location.origin` puede rechazar el esquema `capacitor://` en iOS antes de que se complete la procesión de datos. El [fixture flare-stack-blog](../demo/tests/upstream/flare-stack-blog/README.md) reproduce este problema con Better Auth. Si la biblioteca soporta un punto final HTTPS explícito, verifique esa configuración junto con los aspectos relacionados con la autenticación, las cookies y el enrutamiento de datos. La ejecución remota por parte del Worker no cambia el origen de la página visible. No intente falsificar el origen ni deshabilitar las verificaciones de autenticación para que la inicialización funcione correctamente.

| Aplicación existente                | Primer enfoque de integración                                                             | Se necesita verificar los límites.                                                               |
| ----------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Hono / TSX regresa a formato HTML           | Mantenga `export default app`, las plantillas, las rutas y los formularios. Utilice `render` para generar la vista de la página.                   | Los manipuladores compatibles se procesan localmente, sin necesidad de un servidor HTTP para la recepción de solicitudes.               |
| Workers Express                     | Se debe mantener la entrada de Workers Fetch Handler, así como las rutas existentes.                               | Supported Workers Express se distingue de las aplicaciones de servidor Node.js, que son de naturaleza arbitraria. |
| Consulta D1, seguida de SSR.            | Mantenga la consulta y la respuesta en formato HTML juntas. Envíe la solicitud al Worker existente. | D1 sigue siendo una opción remota. No es necesario realizar ningún reescritura del código SQL, ni crear un nuevo punto de acceso en formato JSON.      |
| Medios de transporte de sesión que protegen las páginas | Se deben mantener las sesiones gestionadas por el middleware y el servidor.                                            | Las dependencias de Cookie/shared-state pueden permitir la ejecución remota en todo el trabajo.        |
| Next.js / OpenNext                  | Construya el resultado de la operación en la nube existente y seleccione el archivo `.open-next/worker.js`.                      | Las dependencias de la nube pueden mantener en remoto todo el Worker generado                   |
| ASSETS en la nube                        | Configurar `assetsExecution: "remote"`.                                                  | ASSETS no está implementado en local. Conserva el comportamiento de los recursos en la nube.        |

El valor predeterminado `execution: "network"` mantiene el Worker existente en el servidor. No pidas al usuario una lista de rutas antes de que funcione la integración básica. Si necesitas ejecutar código en local, un array `execution` permite distribuir explícitamente en el dispositivo ciertas implementaciones de rutas y sus dependencias. Esta selección se admite para los registros de Hono y para un [perfil limitado de las compilaciones de OpenNext](opennext.md#route-execution). La compilación conserva los límites del servidor y puede mantener el Worker entero en remoto si no puede separar las rutas con certeza. Revisa `workers-capacitor-d1.json` o `workers-capacitor-server.json`. Una selección no vacía que no retenga ningún controlador local produce una advertencia.

Los patrones seleccionan registros de rutas. No se aplican a las URL entrantes. Hono utiliza sus patrones registrados y el perfil compatible de OpenNext selecciona rutas estáticas. `/app/*` incluye tanto `/app` como sus descendientes coincidentes. El patrón también puede dar permiso a futuras rutas. Revisa ese alcance antes de usar `method: "*"`. No deduzcas que se puede distribuir código a partir de un GET, una respuesta HTML, un prefijo de API REST o la ausencia de un enlace conocido. Una aplicación independiente puede seleccionar expresamente `execution: "local"` para distribuir el Worker entero sin analizar sus rutas. Respeta los límites de protección. Consulta la [configuración de ejecución](cloudflare-bindings.md#choosing-execution).

Por ejemplo, una página que autentica al usuario, realiza consultas en D1 y devuelve un HTML con información de SSR, puede conservar toda esa información en el Worker desplegado. El dispositivo procesa la respuesta y utiliza el modelo de interacción existente en la aplicación. Esto requiere conectividad; no se hace que D1 esté disponible localmente. Consulte [D1 dispatch](d1-transparent-migration.md) y el [ejemplo de OpenNext](../demo/opennext/README.md). La ejecución remota es una forma viable de preservar la aplicación, en lugar de una migración incompleta que requiera un rediseño posterior.

### Next.js: distingue el renderizado de la ejecución de operaciones sobre datos

`dynamic(..., { ssr: false })` desactiva el procesamiento en el servidor para ese componente del cliente. En su versión JavaScript, este componente se renderiza directamente en WebView. Esto no implica que se desactive todo el procesamiento en el servidor, ni que las consultas de la base de datos se realicen en el dispositivo, ni que se cree una API remota automáticamente. Para más información, vea [Next.js lazy loading](https://nextjs.org/docs/app/guides/lazy-loading).

Verifique dónde se ejecuta realmente cada consulta, antes de proponer cambios.

| Ubicación de la consulta existente                                     | Comportamiento para preservar                                                                                                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useQuery`, SWR o código del cliente que llama a una API HTTP          | WebView ejecuta el código del cliente; la API se encarga de manejar las operaciones en el servidor. Es necesario mantener el punto de acceso existente y las funciones de autenticación.                         |
| El componente Parent Server o la función `getServerSideProps` realizan consultas a D1. | La consulta sigue dependiendo del servidor, incluso cuando un componente secundario tiene la propiedad `ssr: false`. Se debe utilizar el método de envío de solicitudes remoto admitido.                             |
| Acceso directo a D1, importado en el código del cliente                  | Esto no puede ejecutarse en WebView. El valor `ssr: false` no convierte esta operación en una llamada HTTP. Es necesario identificar el límite inválido antes de realizar cualquier corrección. |

Para una aplicación que ya está estructurada como “rendimiento para el cliente → solicitud a la API → D1”, mantén esa estructura. No agregues ningún otro nivel de API, no obligues al uso de SSR, ni reemplaces su biblioteca de consultas para integrar Capacitor. Si la consulta utiliza Server Actions o otro framework de transporte, en lugar de una API HTTP normal, verifica que ese framework cumpla con los límites documentados, en lugar de asumir que tiene soporte idéntico.

Un indicador, una respuesta HTTP 200 o una cadena en el cuerpo de la respuesta no bastan para demostrar que hay SSR. Comprueba que el contenido esperado figura en los elementos del documento antes de que se ejecuten los scripts: el texto en los scripts y los datos RSC serializados no constituyen HTML renderizado. El HTML inicial tampoco distingue el prerenderizado durante la compilación del SSR en cada solicitud. Consulta los metadatos de compilación del framework para identificar rutas prerenderizadas. Para verificar el renderizado en cada solicitud, busca valores nuevos que dependan de ella en los elementos del documento. Sin esa evidencia, informa de que hay HTML inicial y que se desconoce cuándo se renderiza. A continuación, compara el resultado con JavaScript habilitado y observa las solicitudes de la API y del framework. En una misma página pueden coexistir un diseño renderizado en el servidor y zonas cuyos datos se cargan solo en el cliente. Indica el resultado por zona y por ruta probada.

Se pueden agrupar los archivos de clientes públicos en el directorio `publicDir` de Vite, o se pueden copiar en el output de esbuild antes de la construcción. El host de documentos sirve esos mismos caminos localmente, incluso cuando los manipuladores del servidor siguen siendo remotos. Solo se deben copiar los archivos que no requieren autorización del servidor o middleware; los archivos de control de recursos de Cloudflare no se aplican localmente. Consulte las configuraciones de [OpenNext](opennext.md#bundle-client-assets-alongside-remote-pages) y [Void](void.md). Asegúrese de que las versiones del servidor y de los clientes estén compatibles, incluyendo las aplicaciones instaladas con anterioridad.

El renderizado de los componentes y el lugar donde se ejecutan las solicitudes del Worker son decisiones independientes. La integración de compilación no interpreta `ssr: false` como una orden de ejecución local. Si el Worker generado por OpenNext tiene dependencias de la nube, puede seleccionarse la ejecución remota de todo el Worker para los documentos iniciales y las solicitudes de API. Revisa el informe de compilación y prueba las solicitudes reales. Una pantalla renderizada en el cliente no demuestra que se pueda iniciar en local o trabajar sin conexión.

### Cuando la configuración no basta

Reproduzca el error y determine si se debe a una configuración incorrecta, a los límites documentados de la biblioteca o a las suposiciones de la aplicación. Primero, corrija la configuración. Si es necesario realizar algún cambio en la aplicación, limite ese cambio al área donde ocurre el problema, y verifique que el comportamiento de la nube se mantenga intacto.

- **Comprobaciones CSRF únicamente relacionadas con la dirección de origen:** Los encabezados observados se conservan. En iOS, se recupera la dirección de origen solo a partir de un iniciador local verificado. Otras solicitudes pueden omitir esta verificación. Se debe mantener la protección CSRF, como la validación del token. Nunca se debe desactivar esta protección.
- **Redirecciones de autenticación externa**: El transporte remoto rechaza las redirecciones hacia otro origen. Se debe utilizar una integración explícita de autenticación con el [navegador externo](../demo/authentication/README.md), si la aplicación lo requiere. No se debe reemplazar el proveedor de identidad, solo para evitar este problema.
- **Passkeys/WebAuthn:** al renderizar HTML remoto se conserva el origen del documento local. Que la autenticación funcione en el navegador no demuestra que el registro nativo o PRF sean compatibles. Verifica el dominio de la parte que confía en la credencial, la integración de credenciales de la plataforma y la asociación entre la aplicación y el dominio. Conserva las comprobaciones de origen. El [caso de prueba pknotes](../demo/tests/upstream/pknotes/README.md) describe el alcance actual de la integración nativa.
- **Comportamiento del framework o tiempo de ejecución no soportado:** consulte el [inventario de compatibilidad](compatibility.md) y los [límites de OpenNext](opennext.md). Demuestre el problema que se presenta antes de reemplazar las dependencias o cambiar el proceso de renderización. Un éxito en la importación o en la respuesta SSR no implica que el framework sea completamente compatible.

Indica qué limitaciones siguen pendientes. No las ocultes con datos vacíos, resultados satisfactorios simulados ni reintentos automáticos que puedan duplicar escrituras.

### Optimización opcional posterior: renderizado inicial local

Solo proceder con esto cuando la aplicación requiera una ejecución local o una mejora medida después de que la integración básica funcione. El SSR existente puede ejecutarse en el Worker local, generando HTML antes de la interacción con el cliente o durante el proceso de hidratación. Vale la pena preservar el SSR; la ejecución local no implica que solo se renderice en el cliente.

Si el renderizador espera datos remotos, una posible refactorización consiste en separar un App Shell renderizado en local de las solicitudes de datos autenticadas. Ese cambio es manual y queda fuera de la integración predeterminada. Conserva las plantillas, la navegación y la autorización. Antes de afirmar que mejora el rendimiento, mide cuándo aparecen el contenido útil y los controles operativos. En Next.js, la hidratación por sí sola no elimina las dependencias del servidor. Consulta las [limitaciones de OpenNext](opennext.md). No conviertas la aplicación en una exportación estática ni añadas API solo para completar esta guía.

### Archivos declarados de uso exclusivo del servidor

Use `serverOnly` en el plugin de Capacitor Vite o esbuild, para prohibir la distribución de ciertos módulos o archivos de origen.

```ts
workersCapacitorPlugin({
  worker: "./src/worker.ts",
  execution: [{ method: "GET", path: "/public" }],
  serverOnly: ["./src/server/signing.ts", "./secrets/test-key.pem"],
  remoteBindings: ["SIGNING_KEY"],
});
```

Las declaraciones se refieren a las rutas de archivo existentes, en relación con la raíz de Vite o a `absWorkingDir` de esbuild (por defecto, cwd). También son válidas las rutas absolutas. Los directorios y los patrones no constituyen declaraciones. Los alias de enlaces simbólicos se resuelven en el mismo archivo protegido. `remoteBindings` declara los nombres de los enlaces de servidor; `serverOnly` protege los archivos que no necesitan acceder a un enlace. Ninguna de estas declaraciones contiene valores secretos ni obtiene credenciales de producción.

`network` sigue excluyendo el código de Worker. `local` falla si sus importaciones incluyen un archivo declarado. Con los permisos de ruta, una dependencia declarada mantiene que Worker sea remoto: la implementación actual conserva todo el código de Worker, en lugar de intentar separar el código dentro de ese archivo. Cuando se proporciona `serverOnly`, la optimización de generated-framework utiliza el análisis conservador general. Los permisos de ruta nunca anulan una prohibición de archivos.

Los archivos declarados no pueden incorporarse mediante importaciones directas o transitivas del cliente, `workerFiles`, copias del directorio público de Vite (incluidos los enlaces simbólicos) ni importaciones habituales de recursos de Vite o esbuild. Vite también comprueba las entradas registradas de los recursos CSS y HTML integrados y las referencias estáticas `new URL(..., import.meta.url)`, incluidos los alias. Si se intenta incluir un archivo prohibido, la compilación falla e indica la ruta, sin mostrar su contenido. La regla se aplica también al Dedicated Worker generado.

Esta restricción de distribución se aplica a las compilaciones de producción. Abarca los archivos que procesan estos plugins y las funciones de importación y gestión de recursos del empaquetador. Revisa por separado los artefactos si utilizas plugins o scripts externos que inyecten o copien datos sin registrar su archivo de origen, artefactos precompilados que ya contengan ese archivo transformado o archivos añadidos después de la compilación. Las definiciones del empaquetador y el `env` del cliente no se analizan en busca de secretos sin declarar. Se permiten las claves públicas de verificación y la configuración salvo que se declaren explícitamente. El nombre `KEY` por sí solo no hace que se rechace una variable.

El caso de prueba ejecutable en `demo/tests/build/server-only.test.ts` crea un Worker que importa un módulo privado. Se comprueba que el marcador no se encuentra en los archivos permitidos de JS/maps/files móviles. Además, se verifican las importaciones/copias rechazadas en ambos adaptadores. Después de ejecutar `npm run build`, ejecute el dispositivo con `cd demo && npx vitest run --config tests/vitest.build.config.ts tests/build/server-only.test.ts`. Guárdese las credenciales del servidor en el almacenamiento o en los enlaces del lado servidor. Las credenciales del usuario se obtienen en tiempo de ejecución a través del flujo de autenticación existente, como se describe a continuación.

## 5. Seguridad: el dispositivo queda fuera del entorno de confianza del servidor

### Qué elimina la compilación

Cuando la compilación establece el límite de ejecución remota, elimina del grafo de módulos del cliente los controladores del servidor y sus utilidades sin uso, incluido su SQL, antes de generar los mapas de código fuente. En modo de Worker remoto completo se omite toda la implementación de la aplicación. La **exclusión ocurre durante la compilación**: se conserva el código fuente original y no se filtra el SQL en tiempo de ejecución. Consulta la [eliminación de código](d1-transparent-migration.md#code-removal-and-execution-boundaries).

Esta comprobación no detecta todos los secretos incluidos en el código. Los archivos copiados manualmente a los recursos públicos, `workerFiles`, las definiciones del empaquetador, el `env` del cliente, los registros y otras importaciones del cliente todavía pueden exponer datos sensibles. Inspecciona el JavaScript empaquetado, los mapas y los recursos. No importes el módulo del servidor por separado para eludir su exclusión.

### Autenticación y autorización de operaciones remotas

En el caso de datos y escrituras privados, el Worker debe validar una sesión o token de portador, y autorizar cada operación. Se debe obtener el ID del usuario a partir de la identidad verificada, y no de un campo de solicitud no confiable. Las consultas a la base de datos deben ser realizadas por el propietario o inquilino autorizado. Se debe comprobar que el usuario A no pueda leer ni modificar los registros del usuario B.

CORS, un punto final oculto, la eliminación de SQL, una identificación proporcionada por el dispositivo y una clave de API compartida incrustada no constituyen autenticación. Se debe mantener la autenticación existente, si está disponible; esta biblioteca transmite credenciales, pero no emite identidades ni aplica políticas. Los puntos finales de lectura pública pueden permanecer públicos, con límites adecuados.

### Usuarios anónimos en aplicaciones sin pantalla de inicio de sesión

Si la aplicación carece de autenticación, Firebase Anonymous Authentication permite identificar a los invitados. Crea un UID sin pantalla de registro. Conserva la sesión existente para evitar crear una cuenta en cada arranque. Consulta la [guía de acceso anónimo de Firebase](https://firebase.google.com/docs/auth/web/anonymous-auth).

Conecte la instancia de autenticación del lado host, que ya está inicializada, mediante el método `remote.getToken`.

```ts
remote: {
  origin: "https://your-worker.example.com",
  getToken: async () => {
    const user = auth.currentUser; // La autenticación de Firebase se inicializó antes del arranque
    if (!user) throw new Error("Authentication required");
    return user.getIdToken(); // Renueva los tokens caducados mediante el SDK
  },
}
```

Este es un pseudocódigo de conexión, no un adaptador de Firebase incluido en el paquete. Úselo solo cuando la aplicación no cuenta con un sistema de autenticación existente y el acceso de usuarios invitados se ajuste a su política de acceso. Restaure la sesión existente antes de decidir si es necesario el inicio de sesión anónimo; proteja las solicitudes en función de la preparación para la autenticación y maneje las fallas de manera explícita. Si la aplicación ya tiene una pantalla de carga local pública, no es necesario bloquear la autenticación. Esto no requiere la adición de un nuevo App Shell.

Se debe mantener la recuperación de tokens en el host, y no en el Worker aislado. Las páginas de documentación nativas y el host de ejecución tienen contextos JavaScript separados; una instancia de Firebase en la página no es automáticamente la instancia del host. Android inicia el host por separado. Un token que se mantiene únicamente en la interfaz de usuario inicial no está disponible allí. Se deben restaurar las credenciales en el host, sin duplicar el proceso de inicio de sesión interactivo, o se puede intercambiar el token del proveedor por la sesión HttpOnly del Worker existente; el [ejemplo de navegador externo](../demo/authentication/README.md) demuestra este último enfoque.

El servidor debe verificar la firma, la caducidad, el emisor y el proyecto destinatario siguiendo los [requisitos de verificación de tokens de ID de Firebase](https://firebase.google.com/docs/auth/admin/verify-id-tokens), con un verificador compatible con Workers. Decodificar las declaraciones del JWT es insuficiente. Firebase Security Rules no protege D1: implementa la autorización en el Worker.

Una identidad anónima no acredita que el usuario sea una persona real, que el dispositivo sea fiable o que la aplicación sea oficial. Cualquiera puede crear una cuenta de invitado. Limita los privilegios, la frecuencia de las solicitudes y las operaciones costosas de los invitados. Si los datos deben conservarse aunque se pierdan las credenciales locales, ofrece la posibilidad de vincular una cuenta. Evalúa [App Check](https://firebase.google.com/docs/app-check) para prevenir abusos, por separado de la autenticación de usuario. Esta biblioteca no implementa atestación nativa ni validación de App Check.

[Cloudflare Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) es una alternativa para audiencias con acceso controlado, como las aplicaciones internas. No se trata de un servicio de identificación para invitados que puede utilizarse de forma gratuita. Nunca incruste una clave secreta del servicio de Cloudflare Access en una aplicación distribuida.

### Ten en cuenta que es posible extraer el código y los datos empaquetados

Los paquetes de Capacitor pueden inspeccionarse. Mantén los tokens de administración de Cloudflare, las claves privadas de cuentas de servicio, las credenciales de bases de datos y los tokens privilegiados fuera del JavaScript, el código nativo, los valores de `.env` compilados en la aplicación y los archivos empaquetados. La ofuscación no protege los secretos. Los identificadores y la configuración pública del cliente son distintos de las credenciales del servidor y no sirven como prueba de confianza.

Las credenciales de usuario deben tener una fecha de vencimiento, así como mecanismos para su revocación o cierre de sesión. Además, los datos deben almacenarse de manera adecuada para la plataforma. El almacenamiento protegido por el sistema operativo reduce el riesgo, pero eso no hace que un dispositivo comprometido sea confiable. Evite almacenar tokens y respuestas privadas; limpie los datos en caché relacionados con el usuario en caso de cambios en la cuenta. El Worker remoto debe devolver únicamente los datos a los que el llamante tiene permiso para acceder.

El HTML remoto ejecuta sus scripts clientes dentro del documento WebView de la aplicación. Las llamadas de los plugins se realizan desde allí, y no desde el Worker remoto. Es necesario verificar las llamadas de los plugins personalizados, los resultados obtenidos y la entrega de eventos nativos desde la página renderizada después de la navegación. En iOS, se crea un controlador de documento separado en Capacitor; por lo tanto, las instancias de plugins y los receptores registrados manualmente en el host original no se transfieren al nuevo documento. En Android, se mantiene el WebView de la aplicación visible. El [escenario de aceptación nativa](../demo/tests/README.md#native-plugin-calls-from-remote-pages) verifica un plugin de paquete registrado automáticamente, incluyendo los resultados de las llamadas, los eventos nativos y los errores después de la navegación y el reinicio. Los nuevos documentos registran nuevos receptores; los receptores de las páginas antiguas no se mantienen después del reemplazo del documento.

Los documentos nativos pueden acceder a los plugins de Capacitor. Escapa el contenido no fiable y evita renderizar HTML arbitrario como código de la aplicación. Si usas cookies para autenticar, conserva la protección CSRF. Se conservan las cabeceras Origin y Fetch Metadata observadas. Si un formulario del marco principal de iOS carece de Origin, el puente nativo solo lo recupera a partir de un origen de seguridad local de WebKit verificado. Los iniciadores desconocidos o aislados no reciben ese origen. Otras solicitudes nativas pueden seguir omitiendo Origin: conserva la protección CSRF y no uses Origin como autenticación. Se rechazan las redirecciones a orígenes externos. Para OAuth/SSO se necesita una integración explícita con el navegador externo. Consulta los [límites del transporte remoto](d1-transparent-migration.md).

## 6. Verifica la aplicación existente en Capacitor

La aceptación significa que las aplicaciones existentes pueden funcionar con el nuevo código y la nueva configuración, siempre y cuando cada cambio en el código de la aplicación esté justificado por una incompatibilidad demostrada. Compare el flujo de trabajo nativo con la aplicación en la nube actual; no convierta el rediseño del rendimiento o las mejoras en el rendimiento en una condición necesaria para la integración.

Pruebe las plataformas iOS y Android objetivo, utilizando un flujo de uso real.

- Inicie la aplicación y verifique la página inicial existente, los scripts, los estilos, las imágenes y la interacción entre elementos de la página. Compruebe la “hydration” solo si la aplicación la utiliza.
- Siga los enlaces, regrese a los puntos de navegación correspondientes, envíe los formularios y siga las redirecciones de mismo origen. Pruebe el comportamiento de los enlaces profundos en la aplicación, cuando sea necesario.
- Autenticar, leer datos privados, actualizar los datos una sola vez, reiniciar la sesión y salir del sistema. Verificar el estado de la base de datos y el comportamiento de la sesión, incluyendo la posibilidad de mantener la independencia con respecto a una cuenta anterior.
- Rechaza las credenciales que no están disponibles, que han expirado o que son falsas. También se debe verificar la protección contra ataques CSRF en las mutaciones que se autentican mediante cookies.
- Desconecta el backend o retrasa sus respuestas. Indica si el modo de ejecución elegido necesita conexión y comprueba que los fallos se comuniquen sin falsos éxitos ni escrituras repetidas. Si todo el Worker se ejecuta en remoto, no se exige el arranque local.
- Revisar los informes de construcción y los recursos empaquetados: el envío local/remoto coincide con la configuración seleccionada. Los servidores excluidos no utilizan SQL/helpers, y no se han incrustado credenciales de privilegios.
- Se deben ejecutar las pruebas en la nube existentes de la aplicación, para verificar que la integración no haya cambiado el comportamiento del servidor. Las pruebas en el navegador no reemplazan las pruebas de navegación/sesión nativas.

Enumera los archivos de integración añadidos, cada cambio necesario en la aplicación y su motivo, los comandos ejecutados, las plataformas probadas, los límites de ejecución y las limitaciones pendientes. Distingue las pruebas en simuladores y emuladores de las realizadas en dispositivos físicos. Distingue también la ejecución remota de la compatibilidad local. Si careces de un backend de prueba desplegado o de un SDK nativo, especifica qué has podido verificar y qué queda pendiente.

## Cómo llegan a la pantalla las páginas existentes del Worker

Con `render`, la biblioteca proporciona la respuesta del Worker como respuesta a una solicitud de documento de WebView. WebView renderiza ese HTML como una página, ejecuta sus scripts y carga sus recursos correspondientes. La aplicación no necesita insertar HTML en el DOM existente ni mostrarlo en un iframe.

```text
WebView opens /notes at the app's local origin
  → the library receives the document request
  → generated dispatch selects local or remote execution
      local:  the existing Fetch handler runs on the device
      remote: the request goes to the existing deployed Worker
  → response status, headers and HTML body return through the document bridge
  → WebView renders the page
```

Ambos caminos de ejecución utilizan el mismo mecanismo de respuesta del documento. Una página respaldada por D1 puede mantener la autenticación, así como sus consultas y SSR en el Worker remoto. Una página independiente y compatible puede ser renderizada localmente. La construcción puede seleccionar todo el Worker para la ejecución remota, cuando no sea posible una separación segura entre los diferentes runtime. Se trata de la distribución de solicitudes, y no de la movilización individual de las operaciones de D1 entre los runtime.

Al seguir un enlace normal, el mismo mecanismo solicita el siguiente documento. Los envíos de formularios compatibles y las redirecciones al mismo origen también conservan la navegación entre documentos. Los scripts existentes del cliente pueden aportar interactividad o encargarse de la hidratación si el framework la utiliza. Los recursos incluidos en el paquete se sirven sin pasar por el enrutador del Worker. Las demás solicitudes siguen sus rutas configuradas. Conserva el modelo de páginas de la aplicación antes de plantearte un rediseño.

En iOS, el puente utiliza `WKURLSchemeHandler`; en Android, utiliza un Service Worker. La página visible mantiene la URL local de la aplicación (normalmente `capacitor://localhost` en iOS y `https://localhost` en Android), mientras que el Service Worker recibe su URL HTTP(S) correspondiente. Se trata de una renderización nativa del documento, no de una pestaña del navegador remota o de un servidor HTTP local. Para más información sobre los límites relacionados con formularios, redirecciones, recursos y ciclo de vida, consulte la [guía de renderización nativa](native-rendering-api.md). Esto no garantiza que todas las funcionalidades de los navegadores o frameworks se puedan utilizar.
