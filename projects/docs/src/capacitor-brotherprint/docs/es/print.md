---
title: "Impresión"
sourceRevision: "c85551486b1770461ea779061f08d54c6433e183fe4c02dd36c84d524427a0b8"
---
# Impresión

La función `printImage` envía una imagen en formato Base64 (sin indicar el tipo MIME) a una impresora Brother. Se debe llamar a esta función después de realizar la instalación ([Instalación](/docs/installation)). Para encontrar una impresora, utilice la función de búsqueda ([Búsqueda](/docs/search)). Además, registre los resultados de la impresión en la función de [Eventos](/docs/events), antes de imprimir.

Prepare usted mismo la imagen real (por ejemplo, encode un archivo PNG/JPEG desde su aplicación y elimine cualquier prefijo `data:...;base64,`). Utilice `port` y `channelInfo` de `BRLMChannelResult`, que ha guardado desde `onPrinterAvailable`. Elija un `modelName` o `labelName` que coincida con su dispositivo y con la tabla de [modelos compatibles](/docs/readme#supported-models).

```typescript
import {
  BrotherPrint,
  BRLMPrinterLabelName,
  BRLMPrinterModelName,
} from '@rdlabo/capacitor-brotherprint';
import type { BRLMChannelResult, BRLMPrintOptions } from '@rdlabo/capacitor-brotherprint';

const printImage = async (printer: BRLMChannelResult, encodedImage: string) => {
  const options: BRLMPrintOptions = {
    modelName: BRLMPrinterModelName.QL_820NWB,
    labelName: BRLMPrinterLabelName.RollW62,
    encodedImage,
    numberOfCopies: 1,
    autoCut: true,
    port: printer.port,
    channelInfo: printer.channelInfo,
  };

  await BrotherPrint.printImage(options);
};
```

Consulta una página completa en el proyecto de demostración:

https://github.com/rdlabo-dev/capacitor-brotherprint/blob/v9.0.0/demo/src/app/home/home.page.ts

<!-- !::printImage:: -->

<!-- !::BRLMPrintOptions:: -->
