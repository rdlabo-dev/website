---
title: "Desarrollo y pruebas"
sourceRevision: "0d229ff9f33eaa4ab26c10cea182679b9e167470679371f6562c75cbbf2c8fce"
---
# Desarrollo y pruebas

Requiere Node 22.18+ (22.x) o 24.11+, además de npm y los SDK nativos para realizar pruebas en plataformas nativas. La publicación de paquetes, la creación de pull requests y la implementación en la nube no forman parte de estas opciones.

## Pruebas de la biblioteca y del paquete

```sh
npm install
npm run build
npm run typecheck
npm test
npx playwright install chromium
npm run test:package
```

## Pruebas de la demostración y de integración

Siga la [guía de configuración de la demostración](../demo/README.md) para saber qué archivos deben configurarse y cómo se puede ejecutar la aplicación.

La demostración es un proyecto independiente de npm, ubicado en la carpeta `demo/`. Tiene su propio manifiesto de paquetes. Los archivos de bloqueo de dependencias se generan localmente y no se comprometen. Capacitor, Hono, Express, los proyectos nativos y las pruebas de integración pertenecen a ese proyecto. Consume la biblioteca compilada a través de `file:..`; no se trata de un espacio de trabajo de npm.

El diseño de la demostración separa las fuentes de datos de la aplicación de los herramientas utilizadas para su desarrollo.

```text
demo/
  src/
    main.ts         Runtime initialization and Worker HTML display
    workers/        Hono and Express application code
  tests/
    validation/     Validation page, runners, contracts and Worker entries
    fixtures/
      apps/         Runtime and build-tool test apps
      workers/      Test-only Worker handlers
    scripts/        Node.js helpers that build test apps
    ...             Automated tests and Playwright/Vitest configurations
  ios/, android/    Native projects
```

`demo/src/main.ts` inicializa el entorno de ejecución y muestra el HTML devuelto por la ruta `/` del Worker. Por defecto, se selecciona Hono; la entrada comentada de Express en `demo/vite.config.ts` muestra cómo cambiar esto. Las pruebas en el navegador generan y renderizan la misma demostración con cada Worker. La página `demo/tests/validation/` realiza comprobaciones de compatibilidad; tiene su propia construcción y se sirve por separado por parte de las pruebas en el navegador. Las fuentes de la aplicación nunca importan código de validación. Las comprobaciones HTTP compartidas se encuentran en `demo/tests/validation/contracts/http.ts` y son reutilizadas por la herramienta de construcción y las pruebas en el entorno de ejecución.

Workers de aplicación están organizados en archivos del tipo `demo/src/workers/<framework>/<scenario>.ts`. Los ejemplos con Hono y Express renderizan HTML en la ruta `/`, y exponen `/api/hello` como JSON. Este ejemplo, que solo realiza consultas a la red, inserta el HTML devuelto en la página existente. No se trata de una ruta de renderización nativa, y no proporciona funcionalidades como navegación, ejecución de scripts o manejo de formularios. Para los documentos creados con Worker en iOS/Android, `demo/rendering` utiliza `workersCapacitor({ baseURL, render: "/" })`, junto con la integración nativa. Los casos más complejos de enrutamiento y manejo de errores se encuentran en `demo/tests/fixtures/workers/{hono,express}/standard.ts`. Los datos de prueba relacionados con el tiempo de ejecución y el enlace de datos también se encuentran en `demo/tests/fixtures/workers/`.

```sh
cd demo
npm install
npm run typecheck
npm run build
npx playwright install chromium webkit
npm run test:browser
npm run test:workers
npm run test:runtime
npm run test:runtime:dev
npm run test:build-tools
```

La ejecución de `npm run test:build-tools` en `demo` comprueba que Vite y esbuild funcionan correctamente, junto con Hono y Express. Además, se verifica si el framework ESM está implementado de manera adecuada, tanto en los modos de ejecución de Chromium como de WebKit.

La prueba `test:workers` ejecuta las pruebas de Vitest en la ruta `demo/tests/workers/`, contra el **workerd local**. Para ello, se utiliza el método `createTestHarness` de Wrangler. Hono y Express cuentan con dos comprobaciones relacionadas con el Worker de demo, además de diez comprobaciones relacionadas con los contratos, que cubren el comportamiento de la API en WebView. No se trata de una implementación real en Cloudflare. Para filtrar las pruebas, se puede utilizar la opción `npm run test:workers -- -t hono`. La prueba `test:package` instala un archivo de paquete en un entorno temporal, y comproba los tipos de paquetes, así como la ejecución del framework tanto de forma directa como de forma aislada, sin necesidad de utilizar alias/polyfills.

## Desarrollo local con Cloudflare

La configuración del Cloudflare CLI se encuentra en el archivo `demo/cloudflare.config.ts`. Desde la ruta `demo/`, ejecute `npx cf build --mode hono` o `npx cf build --mode express` para compilar los Worker correspondientes. Para el desarrollo local, utilice `npx cf dev --mode hono` (o `express`). La versión instalada de `cf` es actualmente de beta. Wrangler sigue siendo una dependencia de desarrollo para el compilador y el entorno de pruebas del CLI. Las pruebas utilizan las mismas configuraciones de compatibilidad, y se comprueban tanto los Worker como los contratos.

## Void React Pages + D1

Usa Void / @void/react 1.1.12 o posterior para la navegación de Capacitor en iOS y Android. El ejemplo fija Void / @void/react 1.1.12. Las pruebas en ambas plataformas exigen que funcionen la hidratación, el envío del formulario, la persistencia en D1 y la navegación de las páginas exclusivas del cliente con los paquetes publicados, sin parches. Consulta la [integración con Void](void.md) para conocer la configuración y el alcance de las pruebas.

## OpenNext + D1

[`demo/opennext`](../demo/opennext/README.md) es una aplicación independiente de Next.js con sesiones respaldadas por D1, formularios convencionales y recursos estáticos. La compilación habitual de Capacitor envía las solicitudes al Worker existente. Otras pruebas independientes comprueban las páginas públicas en local: que funcionen en remoto no demuestra que OpenNext sea compatible en local. Consulta la [configuración y las limitaciones de OpenNext](opennext.md).

## Aplicaciones que integran la biblioteca nativa

Estos consumidores independientes verifican que una aplicación nativa existente puede utilizar el SDK, sin necesidad de realizar la configuración de la aplicación Capacitor. Primero, construya la biblioteca, y luego siga los pasos indicados.

1. [iOS: UIKit y SwiftUI para consumo](../demo/tests/native-embedding/ios/README.md).
2. [Android: Consumidor de componentes de tipo ComponentActivity, solo compatible con Maven](../demo/tests/native-embedding/android/README.md).

Verifican la navegación, las solicitudes POST, el cierre y la reapertura y los fallos de arranque. También comprueban el plazo de inicialización, la recreación de la Activity de Android y que se conserven las cookies y el comportamiento del Service Worker del host Android. Los recursos generados y las publicaciones locales son resultados de prueba, distintos de los artefactos de distribución. El flujo `Native embedding` ejecuta ambas plataformas de forma independiente del flujo de compatibilidad existente.

## Demostración nativa con Capacitor

La compilación nativa requiere Xcode 26 con Swift 6.2 o posteriores y Java 21. La delimitación de solicitudes HTTP/1.1 y el análisis de las respuestas se realizan en JavaScript/WebAssembly. El plugin nativo proporciona E/S de bytes TCP/TLS e integración con WebView. iOS utiliza Network.framework sin AsyncHTTPClient ni Swift NIO. Android utiliza Netty para TCP/TLS sin su códec HTTP. Los cuerpos de respuesta HTTPS requieren Content-Length o transferencia fragmentada: si están delimitados por EOF se produce un error explícito, ya que el puente de bytes nativo no puede distinguir un cierre autenticado de una respuesta truncada. Consulta el [alcance de la implementación nativa](compatibility.md). Para Android, añade las siguientes reglas de recursos dentro de `android {}` en el archivo `android/app/build.gradle` de tu aplicación. La demostración ya las incluye:

```groovy
packaging.resources {
    excludes += 'META-INF/INDEX.LIST'
    merges += 'META-INF/io.netty.versions.properties'
}
```

Estos elementos combinan los metadatos de dependencia de Netty. La biblioteca no modifica la configuración de Gradle de la aplicación.

Ejecute lo siguiente desde `demo/`, después de compilar sus recursos web.

```sh
npm run sync
npm run ios
npm run android
```

Android requiere Java 21 o posterior. La demo abre el ejemplo mínimo de Hono. Para probar la aplicación de validación independiente, que contiene 26 comprobaciones, ejecuta `npm run test:native:prepare -- validation` y luego los mismos comandos de sincronización, iOS y Android. Esto reemplaza los recursos generados en `dist/`. Ejecuta `npm run build` y `npm run sync` para restaurar la aplicación de ejemplo. En Capacitor no se configura `server.url` ni un servidor de desarrollo. Los resultados aparecen en la interfaz y en la consola nativa con la etiqueta `POC_RESULT`. Las pruebas en el navegador repiten además 18 comprobaciones de API con la red deshabilitada.

## Integración continua

Consulte [costo de ejecución del test](test-execution-time.md) para obtener información sobre los límites de tiempo del proceso de CI, la consolidación de los ajustes necesarios y los límites de medición.

CI ejecuta en paralelo las comprobaciones de biblioteca y de tipos, los contratos de workerd local, las integraciones con Chromium y WebKit, una instalación limpia desde el paquete npm y nueve escenarios de Android. Las pruebas con el simulador de iOS se ejecutan por separado. La guía [CI y protección de la integración](../CONTRIBUTING.md#ci-and-regression-protection) describe la comprobación `CI` necesaria para una publicación, la reutilización en main de los resultados de PR ya verificados y el alcance de las pruebas. CI no bloquea la integración de cambios.

## Publicación en Maven para Android

Utilice la [versión de publicación independiente](../scripts/android-release/README.md) para preparar y verificar el SDK de Android de forma independiente a una aplicación Capacitor. La integración nativa realiza comprobaciones de CI para un paquete firmado con una clave desechable, y genera un consumidor independiente a partir de ese repositorio Maven. La publicación Central actual requiere un espacio de nombres verificado, una clave de firma y una publicación explícita.

## Verifica un paquete publicado en npm

Ejecute la suite de análisis de consumidores independiente contra una versión del registro que sea exactamente igual a la versión original.

```sh
CONSUMER_PACKAGE=cf-workers-native@0.1.5 npm run test:package
```

Esto descarga el archivo tarball publicado, en lugar de compilar el paquete en el entorno de compilación. Las mismas verificaciones se aplican a los archivos compilados, a las importaciones de TypeScript, a Vite/esbuild, a la ejecución en el navegador y a los contratos de tiempo de ejecución compartidos. El archivo `artifacts/package-results.json` registra la dirección temporal donde se almacenan los archivos. La carpeta `node_modules/cf-workers-native` también puede pasarse como `WORKERS_NPM_PACKAGE_DIR` a los ejecutores nativos. Sin `CONSUMER_PACKAGE`, el proceso de compilación y empaquetado del paquete sigue siendo el mismo que antes.

Para verificar la integración nativa desde una instalación limpia del registro, prepara el entorno una vez y ejecuta el flujo habitual de incorporación del Worker en cada simulador o emulador iniciado:

```sh
CONSUMER_VERSION=0.1.5 npm run test:events:native:prepare --prefix demo
node demo/tests/experiments/published-package/native.mjs ios <simulator-uuid>
node demo/tests/experiments/published-package/native.mjs android <emulator-serial>
```

Ejecuta estos comandos de forma secuencial, ya que el proyecto de prueba utiliza el mismo directorio web generado para todas las operaciones. La preparación verifica la integridad SHA-512 de npm y registra el SHA-256 del archivo. La compilación nativa importa el plugin de Vite y el entorno de ejecución instalados y rechaza los módulos del SDK de la copia local del repositorio. El caso de prueba comprueba el renderizado inicial, la navegación mediante enlaces, que el formulario se envíe exactamente una vez y el flujo POST/303/GET, todo ello contra un backend local de Workers con HTTPS. No se conecta a ningún servicio de producción.

La evidencia se almacena en la carpeta `artifacts/validation/published-<version>/onboarding/`. La propiedad `elapsedFlowMs` mide el tiempo necesario para la ejecución nativa del proceso completo; no se trata de un benchmark de inicio de la aplicación. La propiedad `documentReadyMs` representa el rendimiento del documento, y `bundleBytes` incluye los archivos web generados, pero no el archivo binario de la aplicación nativa. La [herramienta published-package](../demo/tests/experiments/published-package/README.md) describe los procedimientos y los límites de verificación.
