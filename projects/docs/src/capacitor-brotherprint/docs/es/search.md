---
title: "Búsqueda"
sourceRevision: "66e07f7b0a82ececde7b70dd8a6384bb8afd47d69828de846b4b41dc5b785f74"
---
# Búsqueda

La búsqueda encuentra impresoras cercanas. Los resultados se reciben en `onPrinterAvailable`. Llamar a este método después de [Installation](/docs/installation). Registre el escuchador antes de `search`. Guarde los datos obtenidos de los `BRLMChannelResult` (especialmente `channelInfo` y `port`). Luego, continúe hacia [Imprimir](/docs/print). Lista completa de eventos: [Eventos](/docs/events).

## search

Registra el listener de `onPrinterAvailable`, conserva el canal descubierto e inicia la búsqueda por Wi-Fi. La llamada a `search` devuelve `void`.

```typescript
import type { PluginListenerHandle } from '@capacitor/core';
import {
  BrotherPrint,
  BrotherPrintEventsEnum,
  BRLMPrinterPort,
} from '@rdlabo/capacitor-brotherprint';
import type { BRLMChannelResult } from '@rdlabo/capacitor-brotherprint';

let discovered: BRLMChannelResult | undefined;
let availableHandle: PluginListenerHandle | undefined;

const searchWifiPrinters = async () => {
  if (!availableHandle) {
    availableHandle = await BrotherPrint.addListener(
    BrotherPrintEventsEnum.onPrinterAvailable,
    (printer) => {
      discovered = printer;
      console.log('channelInfo', printer.channelInfo);
    },
    );
  }

  await BrotherPrint.search({
    port: BRLMPrinterPort.wifi,
    searchDuration: 15, // segundos
  });
};

const stopSearching = async () => {
  try {
    await BrotherPrint.cancelSearchWiFiPrinter();
  } finally {
    await availableHandle?.remove();
    availableHandle = undefined;
  }
};
```

Llama a `searchWifiPrinters` desde el botón de búsqueda y espera a que termine `stopSearching` al salir de la pantalla.

En iOS, `bluetooth` enumera primero las impresoras MFi conectadas. Si no hay ninguna, la aplicación abre el selector de accesorios Bluetooth del sistema para que puedas seleccionar y enlazar una impresora. La promesa de búsqueda se resuelve al recibirse el resultado del selector. Si este devuelve un error, la promesa se rechaza. La espera también se rechaza al cabo de `searchDuration` segundos (15 por defecto, 1 como mínimo) o si se llama a `cancelSearchBluetoothPrinter()`. Los resultados tardíos se descartan. Apple no ofrece una API para cerrar este selector: ciérralo antes de volver a intentarlo. Mientras siga abierto, cualquier solicitud de abrir otro se rechazará de inmediato. Si el sistema no llega a mostrarlo o cerrarlo, reinicia la aplicación antes de reintentar la búsqueda.

Al migrar a `SceneDelegate`, también durante la actualización a Capacitor 8.5, asigna la ventana de la escena a `AppDelegate.window`, que utiliza el selector de accesorios del sistema. Después de crear la ventana, ejecuta `(UIApplication.shared.delegate as? AppDelegate)?.window = window`. Sin esta referencia, es posible que el selector no aparezca aunque la búsqueda ya haya comenzado.

En impresoras compatibles con BLE, usa `port: BRLMPrinterPort.bluetoothLowEnergy`. En iOS se utiliza `startBLESearch` sin abrir el selector de accesorios Bluetooth. Pasa el valor de `channelInfo` de la impresora descubierta (su nombre local BLE) sin modificar a `isChannelAvailable` o a `printImage`. Si la búsqueda BLE falla, se rechaza la promesa. Los modelos QL-820NWB y QL-820NWBc no admiten la impresión por BLE. Usa `bluetooth` o `wifi` con estos modelos.

En Android, enlaza la impresora desde los ajustes de Bluetooth del sistema antes de llamar a `search` con `bluetooth`. El SDK enumera las impresoras enlazadas y no muestra el selector de accesorios de iOS. Tanto con Bluetooth como con BLE, la promesa se resuelve cuando termina la búsqueda y se rechaza si el SDK devuelve un error. A partir de Android 12 se solicitan permisos para dispositivos cercanos. En Android 11 y versiones anteriores, BLE requiere permiso de ubicación. Si falta el permiso de Bluetooth, `isChannelAvailable` devuelve `false`.

`searchDuration` se aplica a `wifi`, `bluetoothLowEnergy` y al tiempo de espera del selector de accesorios de `bluetooth` en iOS. `usb` solo está disponible en Android. Si una búsqueda por Wi-Fi o BLE termina sin resultados, la promesa se resuelve sin impresoras. En iOS, un error del selector de accesorios, la cancelación o el agotamiento del tiempo de espera hacen que se rechace la búsqueda. La cancelación también rechaza la búsqueda inicial de Bluetooth que esté en curso en iOS e impide que un resultado tardío abra el selector. Consulta las firmas en la página de la [API](/docs/api#brlmsearchoption).

En Android, las búsquedas por Bluetooth Classic muestran los dispositivos que están vinculados. Para incluir únicamente aquellos dispositivos que indican que pertenecen a la clase de dispositivos de imagenación/impresión por Bluetooth:

```typescript
await BrotherPrint.search({
  port: BRLMPrinterPort.bluetooth,
  searchDuration: 15,
  bluetoothPrintersOnly: true,
});
```

El valor predeterminado de `bluetoothPrintersOnly` es `false`, por lo que se mantiene la lista sin filtrar. La opción se ignora en iOS y en otros puertos, incluido BLE. El filtro no utiliza el nombre del dispositivo ni identifica productos de Brother: también pueden aparecer impresoras de otros fabricantes. Si se activa, se excluyen los dispositivos sin clase Bluetooth y aquellos cuya clase no corresponde a una impresora.

## isChannelAvailable

Si guardó el último `BRLMChannelResult`, verifique si ese canal aún es utilizable antes de [imprimir](/docs/print).

```typescript
import { BrotherPrint } from '@rdlabo/capacitor-brotherprint';
import type { BRLMChannelResult } from '@rdlabo/capacitor-brotherprint';

const checkChannel = async (lastPrinter: BRLMChannelResult) => {
  const { result } = await BrotherPrint.isChannelAvailable(lastPrinter);
  if (!result) {
    await BrotherPrint.search({
      port: lastPrinter.port,
      searchDuration: 15,
    });
  }
};
```

<!-- !::isChannelAvailable:: -->

<!-- !::isChannelAvailableResult:: -->

<!-- !::BRLMChannelResult:: -->

## cancelSearchWiFiPrinter / cancelSearchBluetoothPrinter

Utiliza estos métodos para detener una búsqueda antes de que venza su plazo, por ejemplo al salir de la pantalla.

```typescript
import { BrotherPrint } from '@rdlabo/capacitor-brotherprint';

await BrotherPrint.cancelSearchWiFiPrinter();
await BrotherPrint.cancelSearchBluetoothPrinter();
```

Consulta las firmas de cancelación en la [API](/docs/api#cancelsearchwifiprinter).
