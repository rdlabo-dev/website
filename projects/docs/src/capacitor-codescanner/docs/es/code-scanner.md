---
title: "CodeScanner"
sourceRevision: "2a1e905065af178899cfb25f371b7fb81b9ea8cdf8d41794cfdad2839da37c87"
---
# CodeScanner

`CodeScanner` abre un modal nativo para escanear códigos y entrega los valores leídos. Completa la [instalación](/docs/readme#installation) y configura el permiso de la cámara antes de utilizarlo. Inicia el escaneo desde una acción del usuario, como pulsar un botón. Registra `addListener` antes de llamar a `present` para no perder la primera lectura. La promesa de `present` se resuelve cuando se cierra el modal, tanto después de una lectura como si el usuario cancela. Elimina entonces el listener mediante su handle para que no se acumulen listeners al volver a escanear.

## present

Escanee un código QR conocido y confirme el valor de `event.code` en el listener. Luego, cierre el modal (o deje que un solo escaneo lo cierre).

```typescript
import { CodeScanner } from '@rdlabo/capacitor-codescanner';
import type { PluginListenerHandle } from '@capacitor/core';

const scanQRCode = async () => {
  let handle: PluginListenerHandle | undefined;
  try {
    handle = await CodeScanner.addListener('CodeScannerCatchEvent', (event) => {
      console.log('Scanned code:', event.code);
    });

    await CodeScanner.present({
      detectionWidth: 0.6,
      detectionHeight: 0.15,
      isMulti: false,
    });
  } finally {
    await handle?.remove();
  }
};
```

En el caso de escaneos múltiples continuos, mantenga el mismo “listen” → “presente” → elimine “flow” y establezca `isMulti: true`. No llame a `addListener` nuevamente, sin antes eliminar el manejo anterior.

```typescript
await CodeScanner.present({
  detectionWidth: 0.8,
  detectionHeight: 0.2,
  isMulti: true,
});
```

La opción `isMulti: true` mantiene el modal abierto, lo que permite que el usuario pueda escanear varios códigos hasta que cierre el modal. Los campos de opción se encuentran en la página [API](/docs/api#scanneroption).

## Filtra los tipos de código

En la versión 8.0.3, los tipos de TypeScript publicados son `metadataObjectTypes`. En cambio, la implementación nativa espera que se utilicen los tipos `CodeTypes`. Para esta versión, se deben utilizar los valores por defecto: `qr`, `code39`, `ean13`.

El evento incluye `{ code: string }`. Consulta las firmas en la [API](/docs/api).
