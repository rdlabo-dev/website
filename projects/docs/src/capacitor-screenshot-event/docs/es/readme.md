---
title: "Primeros pasos"
sourceRevision: "c98c9fd401157a5fa13c40f78a7ebaf6ab2fa6e014a977d824cf9403154e4b38"
---
# @rdlabo/capacitor-screenshot-event

<!-- rdlabo-docs-omit -->
[![npm version](https://badge.fury.io/js/@rdlabo%2Fcapacitor-screenshot-event.svg)](https://badge.fury.io/js/@rdlabo%2Fcapacitor-screenshot-event) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

Recibe una notificación en tu aplicación de Capacitor cuando el usuario haga una captura de pantalla.

Se puede utilizar este evento para proporcionar orientación después de la captura de imágenes, o para actualizar la interfaz de usuario dentro de la aplicación (por ejemplo, mediante notificaciones en forma de mensajes en pantalla o registros de análisis). La notificación se envía después de que se toma la imagen en pantalla; no protege ni desenfoca el contenido antes de la captura.

<!-- rdlabo-docs-omit -->
**Documentación completa:** [https://docs.rdlabo.dev/projects/capacitor-screenshot-event](https://docs.rdlabo.dev/projects/capacitor-screenshot-event)
<!-- /rdlabo-docs-omit -->

## Instalación

```bash
npm install @rdlabo/capacitor-screenshot-event
npx cap sync
```

## Uso

Consulte [ScreenshotEvent](https://docs.rdlabo.dev/projects/capacitor-screenshot-event/docs/screenshot-event) para registrar un escuchador, comenzar a monitorear, confirmar que se ha capturado una imagen física en el dispositivo, y luego detener y eliminar el controlador correspondiente.

<!-- rdlabo-docs-omit -->
Regístrese como espectador, comience a ver el contenido, tome una captura de pantalla en un dispositivo físico. Luego, deje de verlo y elimine el identificador al salir o al destruir la pantalla.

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
};

const stop = async () => {
  await ScreenshotEvent.removeWatchEvent();
  await handle?.remove();
  handle = undefined;
};
```

<!-- /rdlabo-docs-omit -->

## Notas por plataforma

- **iOS**: utiliza la notificación `UIApplication.userDidTakeScreenshotNotification`.
- **Android** (8.0.0): observa los eventos `FileObserver.CREATE` en la ruta fija `Pictures/Screenshots/` del almacenamiento externo. Solo detecta las capturas guardadas en ese directorio. No observa cambios en MediaStore y no se garantiza que funcione en todos los dispositivos Android ni con las rutas de galería de todos los fabricantes (OEM).
- **Web**: no es compatible porque los navegadores no exponen eventos de captura de pantalla.

## API

<docgen-index>

* [`startWatchEvent()`](/docs/readme#startwatchevent)
* [`removeWatchEvent()`](/docs/readme#removewatchevent)
* [`addListener('userDidTakeScreenshot', ...)`](/docs/readme#addlisteneruserdidtakescreenshot-)
* [Interfaces](/docs/readme#interfaces)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### startWatchEvent()

```typescript
startWatchEvent() => Promise<void>
```

--------------------


### removeWatchEvent()

```typescript
removeWatchEvent() => Promise<void>
```

--------------------


### addListener('userDidTakeScreenshot', ...)

```typescript
addListener(eventName: 'userDidTakeScreenshot', listenerFunc: () => void) => Promise<PluginListenerHandle>
```

| Parámetro              | Tipo                                 |
| ------------------ | ------------------------------------ |
| **`eventName`**    | <code>'userDidTakeScreenshot'</code> |
| **`listenerFunc`** | <code>() =&gt; void</code>           |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### Interfaces


#### PluginListenerHandle

| Propiedad         | Tipo                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |

</docgen-api>

<!-- rdlabo-docs-omit -->
## Canales de versiones preliminares

Una pull request abierta que ya no sea un borrador se puede publicar en npm con el dist-tag `beta` una vez que pasen los flujos de trabajo `Validation` y `Package Candidate`. El propietario del repositorio o un responsable de mantenimiento debe añadir un comentario que contenga únicamente lo siguiente:

```text
/beta
```

La solicitud autoriza únicamente la versión de SHA de la cabecera del request de pull que existía en el momento en que se agregó el comentario. El flujo de trabajo vuelve a validar el permiso del propietario o mantenedor y la versión de SHA de la cabecera inmediatamente antes de la publicación. Cualquier nuevo commit requiere que el proceso de CI sea aprobado nuevamente, y que haya un nuevo propietario o mantenedor que haga un comentario en `/beta`. Se admiten request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento. Los request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento no pueden ser publicados en beta hasta que esos cambios se hayan implementado en `main`.

Las versiones beta usan `<base>-beta.pr<PR number>.sha<12-character SHA>`. El candidato se compila en un flujo de solo lectura que carece de credenciales de publicación en npm. El flujo de publicación con privilegios publica únicamente el artefacto de paquete inmutable que se ha validado y desactiva los scripts del ciclo de vida. Un fallo de notificación no invalida una publicación correcta en npm.

Cuando una solicitud de pull se fusiona en `main`, se publica automáticamente en `beta` solo después de que se logre el proceso de CI y el `Package Candidate` sea aceptado para esa commit específica. Las actualizaciones directas a `main` no publican un candidato.

Solo `npm run release` crea una etiqueta de lanzamiento. Las etiquetas estables `vX.Y.Z` se publican en npm `latest`; las etiquetas de revisión/prerelease se publican en `next`. Ni `beta` ni `next` cambian la etiqueta de distribución `latest` de npm.

## Responsables del mantenimiento

- [rdlabo](https://rdlabo.dev/)
<!-- /rdlabo-docs-omit -->

<!-- rdlabo-docs-omit -->
## Licencia

Este proyecto se distribuye bajo la [licencia MIT](./LICENSE).
<!-- /rdlabo-docs-omit -->
