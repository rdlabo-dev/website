---
title: "Ciclo de vida del lector"
code: ["reader-lifecycle/reader-lifecycle.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"reader-lifecycle.ts":[1,1]}},{"id":"escucha-las-actualizaciones-de-software","activeLine":{"reader-lifecycle.ts":[2,35]}},{"id":"escucha-los-eventos-de-estado-y-de-entrada","activeLine":{"reader-lifecycle.ts":[35,63]}},{"id":"configura-la-pantalla-del-lector","activeLine":{"reader-lifecycle.ts":[63,78]}},{"id":"cancela-la-búsqueda","activeLine":{"reader-lifecycle.ts":[78,80]}},{"id":"desconexión-y-reconexión","activeLine":{"reader-lifecycle.ts":[80,112]}},{"id":"gestión-de-errores","activeLine":{"reader-lifecycle.ts":[112,119]}}]
sourceRevision: "c0445e582e658702f633046abd82122b3502fad7909f9f90e9125a4537ad1fd7"
---
Es importante mantener los actualizaciones del software del lector, así como el estado de los mismos, bajo control. De esta manera, las operaciones en el terminal no se interrumpirán.

## Escucha las actualizaciones de software

El lector puede comenzar a actualizarse cuando sea necesario. Debe estar atento a las actualizaciones disponibles, instalarlas o cancelarlas, y ver los avances en el proceso de instalación.

Restricciones:

- Llama a `setSimulatorConfiguration` **antes** de `discoverReaders` si necesitas simular una actualización (`SimulateReaderUpdate.UpdateAvailable` o `Required`). En la web, `setSimulatorConfiguration` no tiene efecto.
- `StartInstallingUpdate`, `ReaderSoftwareUpdateProgress` y `FinishInstallingUpdate` corresponden a lectores Bluetooth y USB. Si en la primera conexión hay una actualización **obligatoria**, se instala automáticamente **antes** de `ConnectedReader` y de que se resuelva `connectReader()`. El orden es `StartInstallingUpdate` → `ReaderSoftwareUpdateProgress` (varias veces) → `FinishInstallingUpdate` → `ConnectedReader` → resolución de `connectReader()`. Muestra el progreso para que una conexión lenta no parezca bloqueada.
- `ReportAvailableUpdate` indica que hay una actualización opcional disponible. Llama a `installAvailableUpdate` cuando el comerciante pueda esperar. No inicies una instalación opcional mientras se procesa un pago.
- `progress` es un número en coma flotante entre `0` y `1`.
- La función `cancelInstallUpdate` cancela una instalación que está en curso, siempre que el SDK lo permita. Los métodos de instalación/cancelación en la web no son necesarios.
- iOS Tap to Pay también informa sobre el inicio, el progreso o el final de la instalación, a través del delegate del lector de información de Tap to Pay. La experiencia de usuario de Android Tap to Pay es independiente; para más información, vea [Tap to Pay](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/tap-to-pay).

<!-- !::installAvailableUpdate:: -->

<!-- !::cancelInstallUpdate:: -->

<!-- !::setSimulatorConfiguration:: -->

## Escucha los eventos de estado y de entrada

Para los lectores que no cuentan con una pantalla para mostrar los datos, se puede obtener información sobre el nivel de batería, los eventos relacionados con el lector, los mensajes que se muestran y las instrucciones de ingreso, utilizando dispositivos de escucha. Todo esto se puede mostrar en el dispositivo móvil.

Las propiedades `BatteryLevel`, `ReaderEvent`, `RequestDisplayMessage` y `RequestReaderInput` se aplican a los lectores Bluetooth y USB. Las actualizaciones relacionadas con la batería se emiten al conectarse al dispositivo, y cada 10 minutos.

## Configura la pantalla del lector

En los dispositivos que cuentan con una pantalla para mostrar el contenido del carrito, se debe mostrar ese contenido antes de que se realice el proceso de `collectPaymentMethod`. Borre la pantalla cuando haya terminado. Los lectores de Internet en la web también soportan estos métodos de visualización.

<!-- !::setReaderDisplay:: -->

<!-- !::clearReaderDisplay:: -->

<!-- !::Cart:: -->

<!-- !::CartLineItem:: -->

## Cancela la búsqueda

Se debe llamar a la función `cancelDiscoverReaders` cuando el usuario deje la pantalla de escaneo, o después de que se exceda el tiempo establecido. En caso de éxito, las plataformas nativas emiten la notificación `CancelDiscoveredReaders`. Si no hay ningún proceso en curso, la promesa se resuelve de todos modos.

La búsqueda Bluetooth en iOS puede prolongarse y seguir emitiendo `DiscoveredReaders`. Combina la cancelación con `bluetoothScanWaitTime` o con un tiempo de espera propio. En la web, `cancelDiscoverReaders` no realiza ninguna acción.

<!-- !::cancelDiscoverReaders:: -->

## Desconexión y reconexión

`disconnectReader` desconecta al lector actual. Si no hay ningún lector conectado, la promesa se resuelve.

Comportamiento de `DisconnectedReader`:

- Todos los tipos de lector lo emiten en respuesta a `disconnectReader()` **sin** incluir `reason`.
- Los lectores Bluetooth y USB emiten además otro evento **con** `reason` al terminar de desconectarse. Por tanto, una desconexión iniciada por el usuario produce **dos** eventos: el acuse de recibo y, después, la desconexión con su motivo.

**No** interpretes `ConnectionStatusChange` como una desconexión inesperada. Para avisar al usuario, utiliza `UnexpectedReaderDisconnect`. Puedes volver a llamar a `discoverReaders` para reconectar, pero ofrece siempre un tiempo de espera o la opción de llamar a `cancelDiscoverReaders`.

Establece `autoReconnectOnUnexpectedDisconnect: true` en `connectReader`, tanto para Tap to Pay como para Bluetooth. Esto hará que el SDK intente conectarse nuevamente en caso de que se produzca una desconexión inesperada. Luego, espere a que ocurra algo…

- `ReaderReconnectStarted`: incluye `reader` y `reason`
- `ReaderReconnectSucceeded`
- `ReaderReconnectFailed`

`cancelReaderReconnection` cancela una reconexión en curso. En la web, ni `rebootReader` ni `cancelReaderReconnection` realizan ninguna acción.

<!-- !::getConnectedReader:: -->

<!-- !::rebootReader:: -->

<!-- !::cancelReaderReconnection:: -->

## Gestión de errores

`Failed` se emite cuando falla la obtención del método de pago o la confirmación del pago. Si el SDK nativo proporciona `message`, `code` y `declineCode`, la promesa correspondiente se rechaza con esos mismos valores.

`UnexpectedReaderDisconnect` indica que Terminal perdió la conexión con el lector sin que se llamara a `disconnectReader()`. Para Bluetooth y USB, consulta `DisconnectReason` en `DisconnectedReader` para conocer el motivo (`POWERED_OFF`, `BLUETOOTH_DISABLED`, `CRITICALLY_LOW_BATTERY`, entre otros).
