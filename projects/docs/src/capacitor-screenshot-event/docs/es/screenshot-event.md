---
title: "ScreenshotEvent"
sourceRevision: "306fa94bb99c5c34ab5ae0d12ef5c1404f1b60a32c8a4840080e34d2aa463c5e"
---
# ScreenshotEvent

`ScreenshotEvent` detecta las capturas de pantalla. Completa primero la [instalación](/docs/readme#installation). Registra `addListener` antes de llamar a `startWatchEvent` para no perder la primera captura. Mantén la observación mientras necesites recibir avisos y comprueba su funcionamiento tomando una captura en un dispositivo físico. Al salir de la pantalla o destruirla, detén la observación y elimina el listener mediante su handle.

## Ciclo de vida de la observación

```ts
import { ScreenshotEvent } from '@rdlabo/capacitor-screenshot-event';
import type { PluginListenerHandle } from '@capacitor/core';

let handle: PluginListenerHandle | undefined;

const start = async () => {
  if (handle) return;
  handle = await ScreenshotEvent.addListener('userDidTakeScreenshot', () => {
    console.log('Screenshot was taken');
  });

  await ScreenshotEvent.startWatchEvent();
  // Haz una captura de pantalla en el dispositivo y comprueba que se ejecuta el listener.
};

const stop = async () => {
  await ScreenshotEvent.removeWatchEvent();
  await handle?.remove();
  handle = undefined;
};
```

Llamar a `start` cuando la pantalla se active, y esperar a `stop` cuando se cierre o se destruya la pantalla. No se debe registrar un listener, y además, no se debe eliminarlo de inmediato.

Consulta las firmas de los observadores y listeners en la [API](/docs/api).
