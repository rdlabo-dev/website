---
title: "Next.js / OpenNext"
sourceRevision: "480fa53a9a952f620a11d1e5dc698108c9148bc7ed06f06c14c3ea8ae9568c83"
---
# Compatibilidad con OpenNext y vinext

OpenNext y vinext utilizan el perfil de compatibilidad de Workers. La compatibilidad depende de dónde se ejecute la solicitud. El renderizado en remoto no demuestra la compatibilidad del framework en local. El [ejemplo independiente de OpenNext](../demo/opennext/README.md) separa las dos modalidades y mantiene los controladores de prueba fuera de la aplicación.

El ejemplo predeterminado utiliza Next.js 16.4.2. La división de rutas también mantiene la compatibilidad exacta con Next.js 15.5.28, junto con OpenNext 1.20.12. Esto no extiende el período de mantenimiento de la versión anterior, Next.js 15. Para esa versión, se debe utilizar `next build` y `opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion`. La separación de rutas aplica la misma excepción de soporte únicamente a 15.5.28. Para 16.4.2, se debe utilizar `next build --webpack`; la comprobación de soporte permanece activa. Los middleware de Node.js y los formatos de construcción no reconocidos siguen siendo completamente remotos.

## Ejecución y configuración

### Ejecución de rutas

En OpenNext 1.20.12, con Next.js 16.4.2, la salida del App Router se genera utilizando `next build --webpack`. En este caso, los plugins de Vite y esbuild permiten separar las rutas estáticas GET seleccionadas de manera explícita. Se debe dirigir a `worker` al archivo Worker generado por el sistema; no es necesario utilizar ningún otro script de preparación o contenedor para el Worker.

```ts
workersCapacitorPlugin({
  worker: "../.open-next/worker.js",
  assetsExecution: "remote",
  execution: [
    { method: "GET", path: "/" },
    { method: "GET", path: "/api/message" },
  ],
});
```

El plugin utiliza los datos de salida `.next` y `.open-next` existentes para generar una entrada local separada. No ejecuta la operación `next build`, ni sobrescribe el Worker ya desplegado. Las permisos se aplican a las rutas de registro de rutas; la selección de wildcard y RegExp sigue las mismas reglas que las permisos de Hono. El proceso de coincidencia de solicitudes sigue siendo exacto para las rutas estáticas compatibles.

Las rutas que coinciden con los middleware, las rutas dinámicas/agrupadas, las rutas no seleccionadas, los métodos que no son GET, las solicitudes que contienen credenciales y las solicitudes del protocolo Next permanecen en modo remoto. La navegación RSC, las acciones del servidor y la ejecución de middleware locales no son compatibles con este método de división de rutas. El informe de compilación explica qué registros permanecen en modo remoto. Si la salida seleccionada todavía necesita un entorno de Cloudflare, toda la selección permanece en modo remoto.

Esta integración acepta la configuración estándar de `defineCloudflareConfig`, donde `incrementalCache`, `tagCache` y `queue` se establecen en `"dummy"`. Otras versiones, configuraciones personalizadas de OpenNext, reescrituras de Next, encabezados y redirecciones personalizadas, así como datos de entorno generados de forma no pública, permanecen en la versión remota. Se debe mantener el Worker original desplegado, y configurar `remote.origin` del entorno de ejecución como de costumbre. Los archivos de ejecución generados deben permanecer junto al archivo correspondiente al Worker.

La autorización de la ruta incluye la implementación seleccionada y las dependencias que se han mantenido. No se trata de una detección secreta: se debe revisar el código compartido y los datos corregidos antes de permitir la distribución. El plugin aísla las claves de previsualización/acción generadas por Next en la salida local; esto no sanitiza las credenciales de la aplicación. Los archivos `workerFiles` y los activos públicos copiados siguen siendo responsabilidad de la aplicación.

El [caso de prueba de ejecución de rutas](../demo/tests/opennext/split/README.md) cubre Vite y esbuild en Chromium y WebKit. Las pruebas nativas de separación de rutas cubren iOS 26.1 y Android API 36.1. Incluyen hidratación, navegación RSC al Worker remoto, eventos de plugins nativos, sesiones HttpOnly, actualizaciones mediante formularios D1, rechazo por CSRF, sesiones caducadas, persistencia tras reiniciar y cierre de sesión. El escenario con ruta HTTPS pública también se verificó en un iPhone 15 Pro Max con iOS 27.0.1 y un Worker y una base D1 dedicados. La caducidad se comprueba en los escenarios con workerd local. Activa `OPENNEXT_SPLIT=1` en el ejecutor nativo. El [caso de prueba con versiones diferentes](../demo/tests/opennext/releases/README.md) prepara compilaciones separadas para el cliente y el Worker y prueba un despliegue compatible con HTTP y formularios. Esto no demuestra compatibilidad con cierres de Server Action conservados ni con cambios incompatibles de API o esquema.

### Ejecución del Worker completo

- Con D1 y el enrutamiento que da prioridad a los recursos, el Worker generado por OpenNext se ejecuta íntegramente en remoto para las solicitudes que no se atienden con recursos empaquetados. Configura `worker: ".open-next/worker.js"`, `assetsExecution: "remote"` y el `remote.origin` HTTPS del despliegue. La aplicación del servidor queda fuera del paquete del dispositivo. Deja `workerFiles` sin configurar: los archivos seleccionados de forma explícita sí se distribuyen y aquí no son necesarios.
- La ejecución local utiliza el Worker generado dentro de un Dedicated Worker. El perfil del ejemplo, destinado solo a pruebas, cubre páginas públicas con SSR, la hidratación del cliente, imágenes y CSS estáticos, enlaces de Next.js y middleware. No proporciona D1 ni ASSETS local. La prueba demuestra que el código se ejecuta, pero no garantiza que sea seguro distribuir el AppShell: el JavaScript generado del servidor aún puede contener código exclusivo del servidor y claves generadas por Next. Eliminar los metadatos del sistema de archivos no hace que sea seguro distribuir ese JavaScript.
- El plugin de Vite transforma las llamadas integradas a `require()` dentro de los archivos ESM `.mjs` generados. Este ajuste pertenece a la compilación de Capacitor. La de Cloudflare es independiente.

### Empaqueta los recursos del cliente junto con las páginas remotas

En la configuración Capacitor Vite, establezca `publicDir` en el destino de salida del archivo OpenNext existente. El ejemplo utiliza una ruta absoluta, que se resuelve en relación con el archivo de configuración correspondiente.

```ts
export default defineConfig({
  root: here("."),
  publicDir: here("../.open-next/assets"),
  plugins: [
    workersCapacitorPlugin({
      worker: here("../.open-next/worker.js"),
      assetsExecution: "remote",
    }),
  ],
  build: { outDir: here("../www"), emptyOutDir: true },
});
```

Consulta las importaciones y el valor de `here` en la [configuración completa](../demo/opennext/capacitor/vite.config.ts). Capacitor sirve el JavaScript de `/_next/static/`, el CSS y las imágenes públicas empaquetadas. El HTML, la navegación RSC, el middleware, las sesiones, las operaciones D1 y `/_next/image` permanecen en el Worker. La hidratación y los eventos del cliente se ejecutan en el WebView con los scripts empaquetados. En el informe de compilación, `mode: "worker"` describe el controlador del servidor. Los recursos pueden seguir siendo locales.

Utiliza la misma compilación para el Worker desplegado y los recursos empaquetados. Al desplegar actualizaciones, mantén la compatibilidad con las versiones anteriores ya instaladas. Las rutas de recursos ausentes se resuelven en el Worker. Copia solo recursos públicos que puedan servirse sin autenticación del servidor ni reglas de cabeceras de respuesta. Capacitor no aplica `_headers` ni `_redirects` de Cloudflare a los archivos empaquetados. Ni `publicDir` de Vite ni la copia simple de esbuild respetan `.assetsignore`. Comprueba que el resultado contiene solo archivos públicos. Si incluye archivos excluidos de Cloudflare, prepara un directorio separado con los recursos que deben ser públicos. No copies funciones del servidor ni la caché de prerenderizado a `publicDir`. Una página prerenderizada aún puede necesitar middleware, redirecciones o revalidación: el hecho de prerenderizarla no implica que se seleccione para ejecutarla en local. La primera solicitud de página sigue necesitando conexión.

Con esbuild, copie los archivos publicados al directorio de salida de Capacitor **antes** de llamar a `build()`, utilizando el parámetro `workersCapacitorPlugin`. El complemento incluye los archivos existentes en el manifiesto de recursos del documento. Mantenga el archivo `index.html` separado de las páginas del framework, y evite colisiones de caminos. No es necesario utilizar ninguna API adicional para gestionar los recursos.

Consulte la [lista de inventario de nodos](compatibility.md) para conocer las restricciones relacionadas con el tiempo de ejecución restante.

## Qué ofrece el entorno de ejecución

| Superficie                              | Implementación                                                                                                                                                                                                                           |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cloudflare:workers` `env`           | El transporte aislado instala un proxy en todo el entorno de ejecución antes de `worker.fetch`. El despacho directo no lo instala. El proxy se comparte entre solicitudes y no está disponible durante la evaluación inicial del módulo. Siempre que sea posible, utiliza el argumento del controlador.             |
| `cloudflare:workers` `DurableObject` | Clase base que permite resolver e instanciar las subclases de DO exportadas por OpenNext (cola, caché de etiquetas y purga de caché). No proporciona almacenamiento de DO. Configura `open-next.config` con `incrementalCache: "dummy"`, `tagCache: "dummy"` y `queue: "dummy"` para excluirlas. |
| `node:async_hooks`                   | Aproximación de alcance de ALS (ver contexto asincrónico más adelante).                                                                                                                                                                                      |
| `node:fs` / `node:fs/promises`       | Sistema de archivos virtual de solo lectura en memoria. Admite `readFile(Sync)`, `readdir(Sync)`, `existsSync`, `stat(Sync)`, `lstat(Sync)`, `realpathSync` y `promises.{readFile,readdir,stat,lstat,realpath,access}`. Las escrituras lanzan una excepción.                            |
| `node:module`                        | `builtinModules`, `isBuiltin`, `createRequire` (Solo aplicable a archivos `.json` respaldados por VFS; los módulos ejecutables generan excepciones).                                                                                                                                      |
| `node:stream/web`                    | Adaptador de flujo propio, con un fallback de flujo de bytes cuando el host no lo cuenta; la paridad completa del flujo de Workers aún no está verificada.                                                                                                         |
| `node:util`                          | Se trata de implementaciones propias de los módulos, así como de contratos compartidos. Los restantes gaps en cuanto a exportación/engines se detallan en el inventario.                                                                                                                        |
| Otros `node:*`                       | Las implementaciones propiedad del módulo, junto con los mecanismos de fallback de dependencias; la tabla de alias actual es `src/tooling/shared.ts`. La capacidad de importación no implica la aceptación completa del módulo; consulte el inventario de Node.                                                        |

## Archivos explícitos del entorno de ejecución (`workerFiles`)

Los directorios de construcción del servidor no se copian en el sistema de archivos del dispositivo. La extensión `.json` no indica que un archivo sea público. Los manifiestos de Next.js pueden contener claves y configuraciones generadas por el servidor. El renderizador local probado no necesita que estos archivos se copien junto con su código incluido en el paquete.

Los datos de la aplicación pública, leídos a través de `node:fs`, pueden seleccionarse mediante `workerFiles`, utilizando caminos individuales (y no directorios). Estos archivos se distribuyen tal como están, sin ningún tipo de procesamiento adicional. Solo se seleccionan los datos que son de uso común para todos los usuarios de la aplicación.

```ts
workersCapacitorPlugin({
  worker: "./src/worker.ts",
  execution: "local", // Solo para código y dependencias permitidos en todos los dispositivos.
  // Datos públicos que lee este Worker local:
  workerFiles: ["./templates/email.txt"],
});
```

Las búsquedas realizadas por VFS normalizan los separadores y las coincidencias de sufijos. De este modo, los caminos absolutos se resuelven de manera independiente del directorio utilizado durante el proceso de compilación del paquete.

## Contexto asíncrono y sus límites

- Los plugins de Capacitor para Vite y esbuild transforman las funciones asíncronas y los generadores en continuaciones de Promise y conservan `await` en el nivel superior. La implementación de compatibilidad captura el contexto al registrar el callback y lo restaura tras cada ámbito síncrono. Los ámbitos asíncronos concurrentes y anidados usan almacenes independientes, de modo que el contrato ALS compartido ya no requiere serializar el despacho.
- Los callbacks asíncronos nativos sin transformar que se pasan a `run` o `exit` se rechazan antes de ejecutarse. Así se evita filtrar inadvertidamente el almacén de otra solicitud. El código dinámico y los módulos compilados por separado deben pasar por la misma transformación.
- Aplica las transformaciones y los alias solo en la compilación de Capacitor. Cloudflare conserva su `node:async_hooks` nativo y el código fuente de la aplicación Worker permanece intacto.
- En modo directo los parches también afectan al entorno de la interfaz. Para aplicaciones que dependan de ALS, utiliza preferiblemente un Worker aislado. La validación nativa completa de OpenNext es independiente del contrato ALS compartido.

## Pruebas de aceptación con la aplicación de origen

El [caso de aceptación oficial de App Router](../demo/tests/upstream/opennext/README.md) fija una aplicación de OpenNext del proyecto original y conserva su código y configuración. Comprueba las Server Actions tras la hidratación, las acciones de formularios con redirecciones y parámetros de consulta y el SSR diferido con contenido de carga de Suspense. Las pruebas nativas comprueban la ejecución en el Worker remoto y la hidratación del WebView a través de la API pública. No demuestran compatibilidad con Server Actions locales. La prueba de referencia del navegador se ejecuta por separado en CI. Consulta en el caso de prueba los comandos y el alcance de las comprobaciones de proxy y streaming.

## Limitaciones actuales

- Los escenarios nativos del ejemplo cubren páginas públicas y flujos remotos con D1 y sesiones. Su alcance no incluye aplicaciones Next.js arbitrarias ni el rendimiento de compilaciones de distribución.
- **Enlaces:** usa la [configuración de enlaces remotos](cloudflare-bindings.md) para los servicios en la nube o configura expresamente KV local en el modo directo. ASSETS solo está disponible en remoto. Estas integraciones generales no demuestran la compatibilidad de los enlaces y la caché de OpenNext: la prueba básica utiliza cachés simuladas.
- `createRequire` solo carga archivos `.json`. Los archivos ejecutables descubiertos durante el rastreo ya deben estar empaquetados por OpenNext, como sucede en este ejemplo.
- La ruta `/_next/image` utiliza el enlace IMAGES del Worker remoto. La herramienta `/images` verifica la transformación de archivos PNG a WebP y las dimensiones de salida del archivo, mediante renderización nativa. En el escenario de conexión pública-HTTPS, también se verifica si el enlace IMAGES de Cloudflare funciona correctamente en un iPhone 15 Pro Max con iOS 27.0.1, sin necesidad de instalar ninguna autoridad de certificación para probar el funcionamiento del enlace. Los cargadores `cdn-cgi` personalizados aún no han sido verificados.
- El host del documento conserva la cabecera Origin y las cabeceras Fetch Metadata observadas. Si falta la cabecera Origin de un formulario, iOS solo la recupera cuando puede verificar que la solicitud se originó en el marco principal local. Los iniciadores opacos o desconocidos siguen sin ser de confianza. Mantén la validación CSRF. El ejemplo utiliza un token aleatorio y una cookie con el prefijo `__Host-` y los atributos Secure y HttpOnly.
- Las comprobaciones de aceptación nativa evalúan el comportamiento funcional. Las mediciones de tiempo de depuración, el tamaño del paquete y los artefactos RSS del proceso host eran medidas exploratorias, no presupuestos de regresión; el dispositivo de prueba funcional ya no los recopila. Las distribuciones de inicio y la memoria máxima en la versión de lanzamiento aún no han sido verificadas.
