---
title: "API de renderizado nativo"
sourceRevision: "fb40d9796a7c86fce2b93c980a9f13be31ecdb851c3b1b43b565763b26fdbc50"
---
# Renderizado nativo de documentos con workersCapacitor

El paquete incluye la conexión nativa para Capacitor 8 (verificada con la versión 8.5.3). En iOS, se utiliza el Swift Package Manager; en Android, se utiliza Gradle. CocoaPods no está incluido en esta versión de prueba.

Para una aplicación nativa que ya existe y no cuenta con la configuración de Capacitor, consulte [incorporación de aplicaciones nativas](native-embedding.md).

## Instalación

Instale el paquete en su aplicación Capacitor, utilizando los [pasos de instalación preliminar](integration.md#2-install-capacitor-and-this-package).

Configure el Worker en el plugin Vite/esbuild. Luego, llamen a `workersCapacitor({ baseURL, render: "/" })`. Construyan los recursos web antes de sincronizarlos.

```sh
npm run build
npx cap sync
npx cap run ios # o android
```

Capacitor CLI detecta y registra el plugin nativo. La aplicación mantiene su Activity/ViewController habitual; no es necesario realizar ningún registro manual ni copiar fuentes nativas. La API de obtención de datos del navegador sigue estando disponible, sin necesidad de instalar Capacitor.

## Punto de entrada de la aplicación

```ts
import { workersCapacitor } from "cf-workers-native/capacitor";

const app = workersCapacitor({
  baseURL: "https://worker.invalid",
  render: "/",
});
await app.ready;
```

`render` es la ruta de acceso local inicial. Se puede omitir este parámetro para mantener el comportamiento actual, donde solo se realiza la consulta de datos desde la API. En el modo de documento, se requiere una **origen** HTTP(S) como `baseURL`, sin ningún prefijo de ruta de API. El Worker recibe las URL desde esa origen lógica; la página visible conserva su URL local en Capacitor: `capacitor://` en iOS, y `https://` en Android. La ejecución se puede realizar localmente o en el Worker remoto configurado, antes de invocar un controlador. Ambas rutas devuelven el documento a través del mismo puente nativo. Los errores locales no se repiten en el Worker remoto, y no se inicia ningún servidor HTTP local. Consulte [configuración de ejecución remota](integration.md#3-configure-and-build-the-native-application).

Hono y Workers Express utilizan el mismo límite de `worker.fetch(request, env, ctx)`. Los enrutadores de su aplicación devuelven HTML completo para las páginas, y JSON para las API. El adaptador no añade ningún enrutador de aplicación adicional. Los métodos existentes como `worker`, `env`, `prefer`, `drain()` y el manejo de errores en segundo plano siguen aplicándose al host de ejecución.

`ready` indica que el Worker y la conexión nativa se han inicializado. Las imágenes y los scripts aún pueden estar cargándose. `await app.dispose()` libera la conexión con el documento y el entorno de ejecución. En el modo limitado a fetch, el cierre también puede ser asíncrono mientras se liberan recursos de red, un módulo de carga diferida o un registro anterior de documentos de Android. Utiliza siempre `await app.dispose()` si la limpieza debe terminar antes de volver a inicializar. Cuando falla el arranque del documento, se restaura la implementación original de fetch. Si falla el arranque del Worker limitado a fetch, las solicitudes locales seguirán rechazándose hasta que se liberen los recursos explícitamente.

## Área segura de iOS

Cuando se omite `ios.contentInset`, las WebViews de documentos del Worker usan `automatic` como ajuste predeterminado para los márgenes de contenido. Un valor explícito en `capacitor.config.ts` o en `capacitor.config.json` tiene prioridad. Se admiten las opciones habituales de Capacitor: `automatic`, `scrollableAxes`, `never` y `always`.

Para una aplicación que maneja el uso de áreas seguras en CSS y que necesita que el contenido cubra toda la pantalla:

```ts
const config: CapacitorConfig = {
  // Otras opciones de Capacitor...
  ios: { contentInset: "never" },
};
```

Ejecute `npx cap sync ios` después de cambiar esta configuración. Esta opción predeterminada aplica a la vista de documento del Worker nativo; la vista WebView, que solo se utiliza para la obtención de datos, sigue manteniendo el comportamiento normal de Capacitor. No es necesario utilizar ninguna otra opción relacionada con `workersCapacitor`.

## Plugins nativos

Elija una función que sea útil para sus usuarios, como la posibilidad de tomar fotos, abrir la hoja de compartición o recibir comentarios después de una acción realizada. Consulte los [plugins oficiales de Capacitor](https://capacitorjs.com/docs/apis) y siga las instrucciones para instalar y configurar los permisos necesarios para el plugin seleccionado.

1. Instale una versión del plugin compatible con Capacitor 8 en su aplicación. Configure las permisos necesarios para iOS/Android. Reconstruya los archivos web necesarios y ejecute `npx cap sync`.
2. Llamar al plugin desde el JavaScript del lado del cliente, en respuesta a una acción del usuario. Evite hacer estas llamadas dentro del proceso SSR o en los manipuladores de trabajo: la función nativa pertenece al dispositivo en sí. Para una página renderizada de forma remota, incluya el JavaScript del plugin en la construcción del lado del cliente de esa página, y el paquete nativo del plugin en la aplicación Capacitor.
3. Consulte las características de cada plataforma objetivo, incluyendo la negación de permisos, la navegación hacia atrás y hacia adelante, y la reanudación de la aplicación. Regístrese como escuchador de la página cuando esta se carga, y elimínelo cuando se descarga; un nuevo documento requiere nuevos escuchadores. Si la misma página se ejecuta en la web, proporcione el comportamiento web admitido por el plugin o una interfaz alternativa.

Consulte [Uso de plugins](https://capacitorjs.com/docs/basics/using-plugins) para obtener información sobre el flujo de trabajo de Capacitor, y [límites del ciclo de vida de los plugins](integration.md#treat-packaged-code-and-data-as-extractable) para obtener más detalles sobre el host de documentos de esta biblioteca.

## Configuración de compilación

El plugin Vite o esbuild existente prepara automáticamente los recursos del documento.

```ts
workersCapacitorPlugin({
  worker: "./workers/hono.tsx", // O bien, el punto de entrada de Workers Express.
});
```

Solo `render` se encarga de renderizar el documento en tiempo de ejecución. Esto no tiene relación con si la aplicación utiliza `form[action]`. Las construcciones incluyen los pequeños recursos internos, incluso en las aplicaciones que solo utilizan Fetch. Pero no se registra ningún Service Worker ni se inicia el proceso de renderización del documento nativo, a menos que `render` esté activado.

Para el renderizado nativo, usa Vite con `base: '/'` y compila antes de copiar los recursos o sincronizarlos con Capacitor. El servidor de desarrollo de Vite sigue disponible para el modo limitado a fetch. El renderizado de documentos nativos requiere recursos empaquetados. esbuild escribe los recursos junto a `outfile` o dentro de `outdir`. Las compilaciones en memoria con `write: false` no preparan los recursos de documentos nativos. Antes de compilar, coloca en el directorio de salida los archivos estáticos copiados por separado para que figuren en el manifiesto.

El archivo `workers-capacitor-assets.json` generado identifica los recursos incluidos en el paquete, los cuales se manejan directamente sin pasar por el router de Worker. Todas las demás rutas locales llegan al Worker. Android utiliza el archivo `workers-capacitor-sw.js` para manejar las solicitudes y respuestas en el navegador, así como las redirecciones. Estos nombres de archivos son recursos de implementación, no importaciones de la aplicación. Un entorno raw-ESM debe proporcionar el archivo SW equivalente y el manifiesto de recursos; la integración automática de recursos cubre actualmente Vite y esbuild.

## Implementación nativa

- iOS conserva el controlador habitual de la aplicación. El plugin mantiene el WebView existente como host del entorno de ejecución y añade un controlador interno para el documento. Registra el controlador del esquema antes de crear el WebView del documento. El host invoca el mismo Fetch Handler a través del transporte de Worker existente de la biblioteca.
- Android conserva la Activity habitual y el WebView visible. El plugin crea un host persistente con el modo de host interno del código de arranque empaquetado. Un Service Worker reenvía las solicitudes a ese host y devuelve las respuestas mediante la navegación normal del navegador. El código de arranque vuelve a ejecutarse en el host. Evita colocar efectos secundarios propios del inicio de la aplicación junto al arranque del entorno de ejecución o después de él.
- El código nativo del paquete está en `native/`. El paquete npm incluye `Package.swift` y el proyecto de biblioteca de Android. Los puntos de medición y generación de informes se encuentran en `demo/tests/`, fuera de la implementación nativa.

No necesitas sustituir la Activity o el ViewController de la aplicación, utilizar un iframe o Turbo ni reemplazar el DOM HTML. El adaptador gestiona internamente el ciclo de vida de los dos WebView.

## Alcance y límites

Esta versión es preliminar. El renderizado de documentos solo se admite en plataformas nativas. No se ha implementado el arranque de documentos en un navegador convencional, Electron o Tauri. El modo del navegador limitado a fetch conserva su comportamiento. Los cuerpos de respuesta se obtienen a demanda en fragmentos de tamaño limitado. Las cargas de documentos continúan usando un búfer con un límite de 8 MiB. La caché HTTP se deshabilita para las respuestas del Worker y se rechazan las redirecciones externas. En iOS, el puente Fetch de la página representa los metadatos de redirección con propiedades JavaScript en lugar de los campos internos de Response del navegador. El complemento de formularios multipart en iOS cubre envíos POST locales dentro de la misma ventana. No admite destinos de ventanas con nombre ni iframes. Se conservan las cabeceras Origin y Fetch Metadata observadas. Si iOS omite el Origin de un formulario, el puente solo lo recupera a partir de un origen de seguridad local verificado del marco principal de WebKit. Los iniciadores opacos o desconocidos siguen sin ser fiables. Otras solicitudes nativas pueden seguir omitiendo Origin. Mantén la protección CSRF, por ejemplo mediante un token validado. Origin no constituye autenticación.

Se han implementado el ciclo de vida del host nativo/niño, los tiempos de espera pendientes y el desecho explícito de los recursos. La terminación/reiniciado del proceso de la aplicación, el modo de ejecución en segundo plano/primero, la reinstalación de los recursos sin eliminación de datos, y el apagado seguido de la reinicialización están cubiertos por el conjunto de pruebas nativas, incluyendo escenarios específicos de dispositivos físicos. Valide su aplicación en los dispositivos de destino; la recuperación en caso de cierre de WebView, la presión de memoria y el comportamiento del ciclo de vida de los plugins de terceros permanecen fuera de esta cobertura.

## Demostración y validación

[demo/rendering](../demo/rendering) contiene ejemplos de Hono/TSX y Workers Express en los que puedes ver el HTML de la ruta raíz, enlaces, un POST seguido de una redirección 303 y un endpoint JSON. La demostración que usa únicamente Fetch se mantiene aparte.

`tests/unit/documents.test.ts` comprueba el punto de entrada público, los fallos de arranque, la restauración, el cierre y el enrutamiento. Las pruebas de Service Worker comprueban los bytes de solicitudes POST, la correspondencia de redirecciones y los cambios en el manifiesto de recursos tras una actualización. Vite y esbuild compilan el punto de entrada público en `demo/tests/build/documents.test.ts`.

El caso de aceptación nativa empaquetado en `demo/tests/fixtures/apps/packaged-native` llama a la misma API pública. Un envoltorio del Worker, utilizado solo durante las pruebas, añade el controlador de pruebas del navegador al HTML devuelto. La prueba instala el paquete desde un archivo tar real en una aplicación de prueba independiente y utiliza `cap add` y `cap sync` sin modificar el código ni el registro nativos. Consulta los comandos en `demo/tests/README.md`.

### Cierre y límite de confianza

Al cerrar en Android o tras un fallo de arranque, se desactiva y se elimina solo el registro del Service Worker de esta biblioteca. Al arrancar el modo limitado a fetch también se elimina un registro de documento anterior. Espera a `ready` antes de utilizar la aplicación. Las páginas que ya estaban bajo control pasan a la gestión nativa de solicitudes sin esperar otra navegación. El estado desactivado se conserva aunque se detenga el Service Worker por inactividad. Los transportes antiguos que carezcan del protocolo de cierre requieren recargar la página después de eliminar el registro. En Android, `dispose()` en el modo limitado a fetch puede devolver una promesa mientras se completa la migración.

Una aplicación Service Worker que ya existe en el ámbito raíz no se sobreescribe. En cambio, el renderizado del documento indica que hay un conflicto. Otras registros de aplicaciones no se eliminan durante el proceso de limpieza.

El Worker incluido en el paquete, junto con el HTML que genera, constituyen código de aplicación confiable. Las páginas se ejecutan en la fuente local de Capacitor, y pueden acceder a los plugins nativos de la aplicación, al igual que el HTML incluido en el paquete. La renderización no sirve como un entorno de prueba para HTML no confiable; las aplicaciones deben evitar utilizar valores no confiables y no deben renderizar HTML remoto arbitrario como si fuera una página de aplicación confiable. Este modelo de confianza se aplica tanto a iOS como a Android.

### Enlaces absolutos a artículos

Los enlaces normales que van al origen `baseURL` configurado, navegan hacia la ruta local correspondiente del documento, manteniendo así la consulta y el fragmento de la URL. Cuando se generan enlaces absolutos, se hace coincidir `baseURL` con el origen del Worker de la aplicación. Los enlaces relativos, por su parte, mantienen su comportamiento normal.

El controlador respeta los clics ya gestionados por el framework, las teclas modificadoras, las descargas y los enlaces con destino distinto de la ventana actual. No reescribe orígenes externos, enlaces dentro de iframes, acciones absolutas de formularios ni navegación programática arbitraria. Para este comportamiento en Android se necesita un WebView que admita scripts al inicio del documento. iOS utiliza el script de inicio existente.
