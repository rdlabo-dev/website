---
title: "Utilidades de JavaScript para impresoras"
sourceRevision: "a47430363f95bb9adeaae2a0268af55c3261e3615bc3290b092bfc7ee76718a4"
---
# Utilidades de JavaScript para impresoras

Estas funciones envolven la API del plugin existente, sin cambiar el comportamiento nativo del mismo. No tienen ninguna dependencia con Angular o Ionic. Las sesiones pueden recordar las conexiones a través de los métodos de almacenamiento proporcionados por la aplicación. Todos los ayudantes comparten una cola para evitar que los procesos de detección y conexión se superpongan.

## Elige un punto de entrada

Primero, complete la [instalación](/docs/installation), incluyendo la configuración del SDK y las permisos necesarios. Importe también los ayudantes que provienen del mismo paquete de plugins.

| Tarea | Punto de entrada |
| --- | --- |
| Gestionar los resultados de detección, las notificaciones y la limpieza de una pantalla de impresión | `BrotherPrinterSession` |
| Ejecutar una búsqueda independiente del ciclo de vida de la pantalla | `searchBrotherPrinters` |
| Reutilizar un destino anterior y repetir la búsqueda si no está disponible | `prepareBrotherPrinters` |
| Comprobar únicamente un destino introducido manualmente | `checkBrotherPrinterChannel` |

Para llamadas directas a los plugins, consulte [Búsqueda](/docs/search), [Impresión](/docs/print) y [Eventos](/docs/events).

## Busca sin abrir una sesión

- `searchBrotherPrinters(options, model?)` recopila los eventos de detección de impresoras en un array. Registra el listener antes de iniciar la búsqueda y lo elimina cuando termina, tanto si tiene éxito como si falla. Si no hay resultados, devuelve un array vacío. Los errores nativos se propagan.
- `prepareBrotherPrinters(options, model, previous?)` comprueba primero un canal guardado si coinciden el modelo y el puerto. Si está disponible, devuelve `[previous]`. En caso contrario, repite la detección. USB siempre utiliza el flujo nativo de permisos para detectar impresoras. Si falla la comprobación de disponibilidad, el error se propaga sin iniciar una búsqueda silenciosa.

- `checkBrotherPrinterChannel({ port, channelInfo })` comprueba una dirección seleccionada explícitamente o introducida a mano, sin requerir metadatos de detección. Devuelve un booleano y nunca inicia una búsqueda ni cambia a otra impresora. Un resultado correcto indica que hay conexión. El modelo de impresora y el papel cargado deben comprobarse por separado. Los errores nativos se propagan.

```ts
import {
  searchBrotherPrinters,
  BRLMPrinterPort, BRLMPrinterModelName,
} from '@rdlabo/capacitor-brotherprint';

const printers = await searchBrotherPrinters(
  { port: BRLMPrinterPort.wifi, searchDuration: 10 },
  BRLMPrinterModelName.QL_820NWB,
);
```


## Usa una sesión en una pantalla de impresión

1. Al abrir la pantalla, crea una sesión y registra las notificaciones de impresión.
2. Llama a `prepare` para obtener los candidatos. Si no se encuentra ninguno, muestra que la lista está vacía. Si hay varios, deja que el usuario elija uno.
3. Pasa `port` y `channelInfo` del canal seleccionado, junto con el modelo, el papel y la imagen, a `session.printImage`. Encontrarás las opciones de impresión nativas en [Imprimir](/docs/print).
4. Llama a `dispose()` en el controlador de salida de la pantalla. Puedes liberar los recursos de la pantalla sin esperar a que termine la impresión.

El siguiente ejemplo muestra cómo configurar una sesión y liberar sus recursos. Para ver juntos la selección de impresora y el envío del trabajo, consulta el [ejemplo de TypeScript](https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/examples/plain-typescript.ts).


Usa una instancia de `BrotherPrinterSession` por pantalla de impresión. Las funciones auxiliares de conexión usan directamente la plataforma Capacitor. La sesión gestiona los resultados de búsqueda, los avisos de impresión y la liberación de sus recursos. No reutilices una sesión después de cerrarla. Las funciones sin estado siguen disponibles para operaciones independientes del ciclo de vida de una pantalla.

```ts
import { BrotherPrinterSession, BRLMPrinterModelName, BRLMPrinterPort } from '@rdlabo/capacitor-brotherprint';

const session = new BrotherPrinterSession();
await session.listen({ onPrint: () => console.log('Printed') });
const printers = await session.prepare(
  { port: BRLMPrinterPort.wifi, searchDuration: 10 },
  BRLMPrinterModelName.QL_820NWB,
);
// Selecciona una impresora y llama a session.printImage con las opciones nativas existentes.
// En el controlador de salida de la pantalla:
await session.dispose();
```

### Operaciones que continúan tras cerrar la pantalla

Al cerrar la sesión, `closed` pasa inmediatamente a true y `printers` queda vacío. Se omiten las búsquedas en cola y se descartan los resultados tardíos. Los callbacks de impresión se detienen de inmediato. El cierre espera a que se eliminen los listeners de impresión de esta sesión, incluidos los que estén pendientes de registro. La detección nativa que ya esté en curso termina antes de que se inicie otra operación de conexión. No se interrumpe una impresión nativa iniciada. Tras una operación asíncrona de la aplicación, como generar imágenes, guardar datos o mostrar un diálogo, comprueba `closed` antes de presentar la interfaz. Las llamadas a `search`, `prepare` y `printImage` en una sesión cerrada no inician operaciones nativas. No se añade un reintento de impresión automático.


## Recuerda una conexión

Se deben proporcionar tres métodos de llamada para utilizar localStorage, sessionStorage, Ionic Storage u otra herramienta de almacenamiento de datos. El plugin no detecta ni depende de ninguna implementación de almacenamiento específica.

```ts
const session = new BrotherPrinterSession({
  storage: {
    get: (key) => localStorage.getItem(key),
    set: (key, value) => localStorage.setItem(key, value),
    remove: (key) => localStorage.removeItem(key),
  },
  storagePrefix: 'labels:',
});
```

Si el almacenamiento es asíncrono, pasa los mismos callbacks haciendo que devuelvan sus promesas:

```ts
const session = new BrotherPrinterSession({
  storage: {
    get: (key) => storage.get(key),
    set: (key, value) => storage.set(key, value),
    remove: (key) => storage.remove(key),
  },
});
```

### Datos guardados y reutilización

`get` devuelve una cadena, null o undefined. Los callbacks pueden ser síncronos o asíncronos. La sesión serializa los metadatos de conexión como JSON en la clave `${storagePrefix}last-printer` (por defecto, `brotherprint:last-printer`). Nunca guarda imágenes ni la configuración de fuente o papel. Utiliza el mismo prefijo en varias pantallas para reutilizar una conexión.

La función `printImage` recuerda el puerto seleccionado, la dirección y el modelo configurado antes de realizar la impresión. Esto incluye también los intentos de conexión realizados, pero no el resultado de dicha conexión. La función `prepare` se ejecuta cuando el tercer argumento se omite; verifica si el modelo y el puerto son compatibles y si está disponible el canal de comunicación. En caso contrario, se procede a buscar otro canal. El canal USB siempre se busca nuevamente. Una canalización explícita anula los datos almacenados; pasar `null` evita que se utilice la conexión guardada. Los errores en la lectura/escritura de los datos almacenados y los JSON inválidos se ignoran; los errores nativos, en cambio, se propagan. La eliminación de los datos durante una operación de almacenamiento impide que se realicen otras operaciones relacionadas con el almacenamiento.

### Olvida una conexión guardada

La llamada a `await session.clearSavedPrinter()` elimina la conexión que se ha memorizado. Los errores que se producen durante este proceso se notifican a la aplicación, lo que permite que la aplicación pueda reportar cualquier problema. Sin los llamados a los servidores de almacenamiento, las sesiones solo conservan información relacionada con la pantalla en la que se encuentra la aplicación. Los ayudantes sin estado continúan aceptando los canales previamente gestionados por la aplicación.

## Comprueba un destino introducido manualmente

En el caso de dispositivos ingresados manualmente, se debe mantener la puerta seleccionada, junto con su dirección. No se debe inferir que Bluetooth se utiliza para identificar dispositivos, ya que iOS utiliza un número de serie, mientras que BLE utiliza un nombre local del SDK. Se debe llamar a la función `checkBrotherPrinterChannel` y imprimir en ese mismo canal, siempre y cuando esté disponible. Se debe utilizar la función `prepareBrotherPrinters` para realizar el descubrimiento de dispositivos USB y obtener los permisos necesarios. La aplicación proporciona los ajustes relacionados con el modelo y la etiqueta de los dispositivos de forma independiente.


## Utilidades de conexión y de modelos

- `brotherPrinterPorts(model, isAndroid?)` devuelve los tipos de conexión admitidos por un modelo del enum existente. Si no se indica la plataforma, usa `Capacitor.getPlatform()`. USB solo se admite en Android. `wifi` abarca también Ethernet por cable. Para un modelo desconocido devuelve un array vacío.
- `resolveBrotherPrinterPort(model, saved?)` conserva la conexión guardada si es compatible. Si no, prioriza USB para QL-800 y QL-810W en Android y, en los demás casos, elige la primera conexión compatible. Si no hay ninguna, devuelve `undefined`.
- `brotherPrinterPortLabel(port)` devuelve un nombre de conexión para mostrar: Wi-Fi, Bluetooth, Bluetooth LE o USB. Si el puerto no está definido o es desconocido, devuelve una cadena vacía.
- `brotherPrinterModel(name)` busca en el enum existente el modelo correspondiente al nombre detectado. Incluye alias de producto como QL-820NWBc. Si no reconoce el nombre, devuelve `undefined`.

## Orden de búsqueda y errores

La búsqueda, la preparación y las comprobaciones explícitas de conexión comparten una cola. Cada llamada espera a que terminen la operación nativa y la eliminación de sus listeners anteriores, incluso si la llamada anterior ha fallado. Ningún tiempo de espera de búsqueda en JavaScript libera la cola antes de tiempo. No realices llamadas directas concurrentes a `BrotherPrint.search()` ni comprobaciones directas de conexión mientras utilices estas funciones: esas llamadas eluden la cola y los eventos nativos carecen de identificadores de solicitud. La impresión también queda fuera de la cola. Espera a que termine la preparación de la conexión antes de llamar a `printImage`. La detección conserva todos los resultados cuyo puerto coincide, aunque correspondan a modelos distintos. Se descartan los resultados de otros puertos y se eliminan los duplicados con el mismo puerto y dirección. El argumento de modelo opcional de `searchBrotherPrinters` y `session.search` se conserva por compatibilidad y no se utiliza. Se conservan los resultados USB incluso si el SDK devuelve el modelo o la dirección vacíos. Las opciones de conexión no amplían la compatibilidad nativa. Consulta el README y las instrucciones de instalación del SDK.

Al utilizar las funciones sin estado, la aplicación es responsable de los indicadores de carga, la interfaz de selección y el almacenamiento en caché de los datos. Se debe pasar el canal guardado a la función `prepareBrotherPrinters`. Luego, se selecciona el canal correspondiente y se llama a la función existente `BrotherPrint.printImage()`, utilizando el puerto y la dirección seleccionados. La función auxiliar no realiza intentos de impresión. Se guarda el canal seleccionado en la aplicación para el siguiente proceso de preparación.

Se puede utilizar `searchDuration: 3` para una búsqueda preliminar breve, o `10` para una búsqueda normal. Estas opciones son de elección del usuario, no son reintentos automáticos. La cancelación mediante los métodos nativos afecta a la búsqueda en curso; no elimina las llamadas auxiliares que están en espera. No es necesario utilizar ninguna instancia de controlador ni ningún método de limpieza separado.

Véase el [ejemplo de código de impresión en TypeScript](https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/examples/plain-typescript.ts). En una versión de código fuente, `npm test` realiza pruebas a los ayudantes y verifica que todo esté en orden.
