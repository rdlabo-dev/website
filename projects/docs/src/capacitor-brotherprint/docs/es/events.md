---
title: "Eventos"
sourceRevision: "0f94c0638e355bf3f97442921a09ae128fba8ac88d31b809b3c58846f4e46bec"
---
# Eventos

Escucha los eventos que notifican las impresoras detectadas y los resultados de impresión. Registra los listeners antes de la [búsqueda](/docs/search) y de la [impresión](/docs/print) para no perder los primeros eventos.

```typescript
import type { PluginListenerHandle } from '@capacitor/core';
import { BrotherPrint, BrotherPrintEventsEnum } from '@rdlabo/capacitor-brotherprint';

const handles: PluginListenerHandle[] = [];

const registerPrintListeners = async () => {
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrinterAvailable, (printer) => {
      console.log('printer', printer.channelInfo);
    }),
  );
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrint, () => {
      console.log('onPrint');
    }),
  );
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrintFailedCommunication, (info) => {
      console.log('onPrintFailedCommunication', info);
    }),
  );
  handles.push(
    await BrotherPrint.addListener(BrotherPrintEventsEnum.onPrintError, (info) => {
      console.log('onPrintError', info);
    }),
  );
};

const removePrintListeners = async () => {
  await Promise.all(handles.map((handle) => handle.remove()));
};
```

| Evento                        | Cuándo se produce                        |
| ---------------------------- | ------------------------------------ |
| `onPrinterAvailable`         | Se encontró una impresora disponible para la conexión |
| `onPrint`                    | La impresión finalizó correctamente                      |
| `onPrintFailedCommunication` | No se pudo contactar con la impresora     |
| `onPrintError`               | La impresión falló                         |

Si `printImage` rechaza la solicitud porque la imagen no es válida, el modelo o el puerto no son compatibles o no se ha podido crear la configuración de impresión, también emite `onPrintError` con `code: 0` y un campo `message` que explica el motivo. Este código indica un error de validación del plugin. Si falla la apertura del canal de la impresora, se emite `onPrintFailedCommunication`.

Consulta una página completa en el proyecto de demostración:

https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/demo/src/app/home/home.page.ts

<!-- !::addListener.BrotherPrintEventsEnum:: -->

<!-- !::BrotherPrintEventsEnum:: -->

<!-- !::PluginListenerHandle:: -->

<!-- !::ErrorInfo:: -->
