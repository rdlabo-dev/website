---
title: "Integración en aplicaciones nativas"
sourceRevision: "6a9d6426c879d890930515839872ba93b7af21a21e49f6f7798aa44b45619112"
---
# Integra la interfaz de Workers en una aplicación nativa existente

Integra las páginas de Workers en una pantalla de tu aplicación UIKit, SwiftUI o Android. Conserva el punto de entrada, la navegación y la pantalla principal nativos. El WebView del SDK permite reutilizar las rutas y el renderizado de Workers.

Elige [iOS](#ios) o [Android](#android) para configurar la parte nativa. Ambas plataformas utilizan la [compilación web compartida](#shared-web-build) que se describe a continuación y las mismas opciones de ejecución. Para empezar una aplicación móvil nueva o utilizar plugins nativos de carácter general, usa la [integración con Capacitor](integration.md).

Compila los recursos web en tu proyecto web, añade el SDK nativo a tu aplicación y utiliza su API nativa para abrir y cerrar una pantalla de Workers. El SDK resuelve internamente su dependencia de Capacitor. La aplicación nativa no necesita configuración de Capacitor ni comandos de su CLI.

**0.1.7:** instala `cf-workers-native@0.1.7` con las [dependencias nativas correspondientes](#dependency-setup). Android requiere un WebView compatible con `MULTI_PROFILE`. Utiliza la misma versión para JavaScript y el SDK nativo.

## Compilación web compartida

La aplicación de Workers utiliza el mismo código fuente del Worker, las mismas opciones y la misma [configuración de compilación con Vite o esbuild](build-setup.md) que cf-workers-native. Selecciona el punto de entrada de la plataforma de destino:

```ts
import { workersIOS } from "cf-workers-native/ios";

const app = workersIOS({
  baseURL: "https://worker.invalid",
  render: "/",
});
await app.ready;
```

En Android, importa `workersAndroid` desde `cf-workers-native/android` con las mismas opciones. Ambos puntos de entrada devuelven `ready`, `execution`, `drain()` y `dispose()`. Al cerrarse la pantalla nativa, ambos liberan los recursos del Worker. Conserva el directorio generado completo, incluidos los manifiestos y los fragmentos del entorno de ejecución. Compila los recursos web en el proyecto web o en CI. El proyecto nativo no necesita npm, `node_modules`, los comandos de Capacitor CLI ni `capacitor.config.*`.

Cree una pequeña entrada web para cada destino. Por ejemplo, utilice la inicialización de `workersIOS` mencionada anteriormente en `src/main.ts`, y este archivo `index.html` como punto de partida.

```html
<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

Utiliza una configuración de Vite independiente para la versión móvil:

```ts
// vite.mobile.config.ts
import { defineConfig } from "vite";
import { workersCapacitorPlugin } from "cf-workers-native/tooling/vite";

export default defineConfig({
  plugins: [workersCapacitorPlugin({ worker: "./src/worker.ts" })],
  build: { outDir: "dist-mobile" },
});
```

Ejecuta `npx vite build --config vite.mobile.config.ts` en el proyecto web. El plugin se llama `workersCapacitorPlugin` en las tres plataformas. Con la política de ejecución predeterminada, el Worker se mantiene en remoto. Sustituye `https://worker.invalid` por el origen del Worker desplegado. Consulta en la [guía de frameworks](build-setup.md#frameworks) los puntos de entrada generados del Worker y los recursos públicos. En el punto de entrada de la compilación para Android, usa `workersAndroid`. Mantén separada la salida de cada plataforma.

Empaqueta el directorio de salida **completo**, incluido `index.html`, en la aplicación nativa. Usa un destino diferente del de la compilación que se despliega en la nube y evita añadir este plugin a la compilación de Cloudflare. Los permisos de las rutas locales y las opciones de autenticación remota son los mismos que en [Capacitor](integration.md). El SDK arranca el punto de entrada empaquetado. `render: "/"` selecciona la página inicial del Worker. `ready` indica que el entorno se ha inicializado. Las imágenes y los scripts de la página aún pueden estar cargándose.

## Configuración de dependencias

Existe un único paquete en npm: `cf-workers-native`. Las entradas `/ios`, `/android` y `/capacitor` son importaciones de subdirecciones, y no son paquetes separados en npm. No existe ninguna entrada de tipo “runtime” que represente el paquete completo. `WorkersIOS` es un producto de SwiftPM; `io.github.rdlabo:cf-workers-native-android` es un artefact de Android Maven.

Instala en el proyecto web la versión preliminar publicada en npm. La etiqueta `latest` incluye las versiones preliminares 0.x:

```sh
npm install --save-exact cf-workers-native@0.1.7
```

Utiliza las dependencias indicadas a continuación. La versión 0.1.7 de npm y la etiqueta `v0.1.7` de SwiftPM corresponden al mismo commit. Para Capacitor, el paquete npm incluye la implementación nativa de Android correspondiente. El SDK independiente de Android se publica por separado en Maven Central con la misma versión:

| Componentes  | Dependencia                                         |
| ---------- | -------------------------------------------------- |
| JavaScript | `cf-workers-native@0.1.7`                          |
| iOS        | Etiqueta SwiftPM: `v0.1.7`. Producto: `WorkersIOS`.         |
| Android    | `io.github.rdlabo:cf-workers-native-android:0.1.7` |

Para el desarrollo de SDK locales, cree un archivo tarball de JavaScript a partir de la versión correspondiente del repositorio de código.

```sh
# En la copia local del SDK:
npm install
npm pack

# En el proyecto web:
npm install /path/to/cf-workers-native/cf-workers-native-0.1.7.tgz
```

`npm pack` ejecuta la compilación mediante `prepack`. El nombre de archivo anterior incluye la versión actual del código fuente. Instala el archivo empaquetado para evitar un enlace simbólico al directorio del SDK: en las aplicaciones que estén dentro de ese directorio, el enlace podría generar rutas recursivas. Utiliza la misma revisión de Git para el paquete Swift de iOS y la publicación de Android. La versión publicada `workers-capacitor@0.1.1` no ofrece estos puntos de entrada.

Si migras desde el antiguo paquete npm, elimina la dependencia `workers-capacitor` antes de instalar `cf-workers-native`. Consulta los [pasos de migración](integration.md#migrating-from-the-old-npm-package). En el proyecto web debe quedar solo el paquete con el nombre nuevo.

El proyecto nativo solo consume los activos generados y las dependencias nativas. Las herramientas de npm y de construcción que se encuentran en la copia de origen pertenecen a la construcción web o al proceso de control de versiones.

## iOS

Añada `https://github.com/rdlabo-dev/cf-workers-native` como un paquete Swift, asignándole la etiqueta `v0.1.7`. Esto se aplica a la versión 0.1.7 de npm (o a la versión correspondiente de la construcción de fuente). Seleccione el producto `WorkersIOS`. La etiqueta `v0.1.2` ya existe, pero se utiliza para versiones anteriores del paquete. Para esta versión, utilice `v0.1.7`. Es necesario utilizar Xcode 26/Swift 6.2 o una versión superior, según lo requiera la herramienta de dependencias nativas. Añada los archivos generados como recursos en una carpeta, por ejemplo, `WorkerWeb`. Luego, cree el controlador desde esa carpeta en el actor principal.

```swift
import WorkersIOS

let assets = Bundle.main.resourceURL!.appendingPathComponent("WorkerWeb")
let workers = try WorkersViewController(assets: assets)
workers.onStartupError = { message in
    // Muestra el error en la pantalla nativa existente.
    print(message)
}
```

Integra el controlador como controlador hijo de UIKit o preséntalo desde la pantalla actual. Antes de retirarlo o descartarlo, espera a que termine el cierre:

```swift
try await workers.close()
```

La cerración libera los recursos, incluso cuando falel proceso de eliminación de JavaScript. Informe ese error, según sea necesario, en su aplicación. Un controlador cerrado ya no es útil. Cree un nuevo controlador cuando vuelva a abrir la pantalla de Workers.

En SwiftUI, es importante mantener el controlador durante toda la vida del view. Además, se debe incrustar `WorkersView(controller: workers)` en el view. El componente representable cierra su controlador cuando se desmonta. El SDK proporciona su propia configuración para Capacitor y registra el plugin Workers; su aplicación no necesita registrar ningún plugin ni reemplazar su delegado de aplicación.

Si el Worker no arranca, se libera el entorno de ejecución integrado y se informa del fallo mediante `startupError` y `onStartupError`. El SDK conserva la navegación nativa de tu aplicación. Cuando el controlador aparece por primera vez, el arranque debe completarse en 30 segundos. Este límite permite detectar scripts de entrada ausentes o dañados que no pueden informar del error desde JavaScript. Si cierras la pantalla de forma explícita, se cancela la notificación de arranque pendiente.

## Android

Añade a las dependencias de la aplicación el SDK de Android publicado en Maven e incluye el directorio web generado en `src/main/assets/`, por ejemplo con el nombre `worker-web`. El artefacto de Maven resuelve Capacitor y las demás dependencias nativas. Utiliza `io.github.rdlabo:cf-workers-native-android:0.1.7` con npm 0.1.7. Los artefactos de Maven anteriores no sustituyen al puente nativo de esa versión. Si desarrollas el SDK en local, elige la revisión correspondiente y utiliza el [proceso de publicación local](development.md#android-maven-publication). Utiliza Java 21 y Android SDK 36, y configura `ANDROID_HOME` para que apunte al SDK instalado. Incluye `google()` y `mavenCentral()` en los repositorios de dependencias de la aplicación. La dependencia en Groovy es:

```groovy
dependencies {
    implementation 'io.github.rdlabo:cf-workers-native-android:0.1.7'
}
android {
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_21
        targetCompatibility JavaVersion.VERSION_21
    }
    packaging.resources {
        excludes += 'META-INF/INDEX.LIST'
        merges += 'META-INF/io.netty.versions.properties'
    }
}
```

Las reglas de recursos combinan los metadatos relacionados con las dependencias de red nativas. Para el desarrollo del SDK local o para la verificación de lanzamientos, consulte la sección [Android Consumer](../demo/tests/native-embedding/android/README.md). Mantenga el directorio generado en `src/main/assets/worker-web/`, con su archivo `index.html` dentro de ese directorio.

Abra la pantalla que pertenece al SDK, desde su actividad existente.

```java
import jp.rdlabo.workerscapacitor.WorkersNative;

if (WorkersNative.isSupported()) {
    WorkersNative.open(this, "worker-web");
} else {
    // Show an unsupported-WebView message in your existing native UI.
}
```

La actividad existente puede seguir siendo una ComponentActivity. El SDK se encarga de manejar su AppCompatActivity y WebView; la aplicación no necesita cambiar su clase superior, inicializar un puente Capacitor, ni registrar el plugin Workers.

El WebView instalado en Android debe admitir `MULTI_PROFILE` de AndroidX WebKit. Si desconoces la compatibilidad del WebView del dispositivo, consulta `WorkersNative.isSupported()` antes de ofrecer la pantalla. Si la función no está disponible, `open()` lanza `UnsupportedOperationException`. Actualizar el WebView podría habilitarla.

El SDK utiliza un perfil de WebView dedicado para almacenar las cookies y gestionar el enrutamiento de los Service Workers. Las cookies de sesión del host, el Java `CookieHandler` y el cliente de Service Workers del host permanecen sin cambios. Las cookies del SDK son separadas de las cookies del host y se mantienen incluso después de que se abren las pantallas del SDK. Los plugins centrales de Capacitor, que son utilizados en toda la aplicación, no están registrados en este host.

Solo puede estar activa una pantalla del SDK a la vez. Al recrearse la Activity, se espera a que el entorno anterior libere los recursos antes de iniciar el nuevo. El arranque debe completarse en 30 segundos. Si falla o no se completa, se cierra la pantalla del SDK y se vuelve a la Activity existente.

## Compatibilidad

Utiliza la combinación compatible de dependencias JavaScript y nativas indicada arriba. Si compilas desde el código fuente, elige revisiones coincidentes. Los hosts nuevos comparten el entorno de ejecución y las herramientas de compilación de cf-workers-native existentes. No modifican las entradas del despliegue en Cloudflare ni añaden un despliegue remoto del Worker.

Para los plugins nativos en general, utilice la integración existente con [Capacitor](native-rendering-api.md). Estos hosts de embebimiento proporcionan la interfaz de usuario de Workers y la conexión necesaria para su ejecución.

## Verificación

Prueba un flujo real en la aplicación anfitriona: apertura, navegación, envío de formularios, autenticación, cierre y reapertura. En iOS prueba la retirada del controlador UIKit o el desmontaje de la vista SwiftUI. En Android, incluye la rotación y la recreación de la Activity. Verifica que las sesiones existentes de la aplicación y los flujos de WebView siguen funcionando. El SDK de Android mantiene sus cookies en otro perfil: no des por hecho que una sesión iniciada en el WebView de la aplicación se transfiera al SDK. Conserva la autenticación y la autorización del Worker. Consulta las [indicaciones de seguridad](integration.md#5-security-the-device-is-not-a-trusted-server).

La [aplicación de prueba para iOS](../demo/tests/native-embedding/ios/README.md) y la [de Android](../demo/tests/native-embedding/android/README.md) permiten repetir las pruebas de aceptación del SDK, incluidos los fallos de arranque, la ausencia de scripts de entrada y el funcionamiento normal una vez superado el plazo de arranque. Las pruebas se ejecutan en simuladores y emuladores. El comportamiento en dispositivos físicos y la liberación efectiva de memoria del WebView quedan fuera de su alcance. Los resultados de los distintos frameworks en las demos de Capacitor se limitan a esas demos: no todos esos flujos se han probado en estas aplicaciones anfitrionas.
