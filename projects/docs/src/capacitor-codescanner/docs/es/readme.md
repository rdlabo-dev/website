---
title: "Primeros pasos"
sourceRevision: "5a9028935db26cb0542936414eb0826a116eef78a9dea9e3fd92bac0bd99adc9"
---
# @rdlabo/capacitor-codescanner

<!-- rdlabo-docs-omit -->
[![npm version](https://badge.fury.io/js/@rdlabo%2Fcapacitor-codescanner.svg)](https://badge.fury.io/js/@rdlabo%2Fcapacitor-codescanner) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

Escanea códigos QR y códigos de barras en un modal nativo de Capacitor.

La cámara se ejecuta dentro del modal, así que no necesitas gestionar una vista de cámara en los recursos web. Puedes escanear una sola vez o mantener el escáner activo para leer varios códigos. Cada lectura devuelve `event.code`.

<!-- rdlabo-docs-omit -->
**Documentación completa:** [https://docs.rdlabo.dev/projects/capacitor-codescanner](https://docs.rdlabo.dev/projects/capacitor-codescanner)
<!-- /rdlabo-docs-omit -->

**Documentación:** [consulta la documentación completa](https://docs.rdlabo.dev/projects/capacitor-codescanner)

## Instalación

```bash
npm install @rdlabo/capacitor-codescanner
npx cap sync
```

### Permiso de la cámara (obligatorio antes del primer escaneo)

El plugin utiliza la cámara del dispositivo. En iOS, añade una descripción del uso de la cámara al archivo `Info.plist` de tu aplicación (por ejemplo, `ios/App/App/Info.plist`):

```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to scan QR codes and barcodes.</string>
```

En Android, el manifiesto del plugin declara `android.permission.CAMERA`. El sistema operativo también puede pedir permiso en tiempo de ejecución cuando abras el escáner. Después de editar la configuración nativa, sincroniza y recompila la aplicación: ejecuta `npx cap sync` y abre Xcode o Android Studio, o usa tu proceso habitual de compilación nativa de Capacitor.

## Uso

Consulta [CodeScanner](https://docs.rdlabo.dev/projects/capacitor-codescanner/docs/code-scanner). Una vez completadas la instalación y la configuración de la cámara, inicia el escaneo desde una acción del usuario, por ejemplo, al pulsar un botón.

<!-- rdlabo-docs-omit -->
Registra un listener, abre el modal desde el controlador de un botón y elimina el listener una vez que finalice `present`, incluso si el usuario cierra el modal sin escanear ningún código:

```ts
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

<!-- /rdlabo-docs-omit -->

## Cuándo usarlo

Utilice este plugin cuando quiera un modal de escaneo listo para usar, sin tener que desarrollar una interfaz de usuario personalizada para la cámara. Es útil para:

- Escanear códigos QR o códigos de barras en recibos, productos o entradas.
- Recoger varios códigos en una sola sesión con `isMulti: true`.

## Funciones

- **Control automático de luz**: de forma predeterminada, enciende la linterna en entornos oscuros.
- **Respuesta por vibración**: el dispositivo vibra al detectar un código.
- **Indicador del área de detección**: muestra un marco rojo alrededor del área de escaneo activa.
- **Resaltado del código detectado**: dibuja un marco rojo alrededor del código detectado.
- **Botón de cierre**: se incluye un botón predeterminado en la esquina superior derecha.
- **Modo de escaneo múltiple**: cuando `isMulti: true`, continúa escaneando hasta que el usuario cierra el modal.

## Notas por plataforma

- **iOS y Android**: compatibilidad completa.
- **Web**: no es compatible porque el plugin requiere acceso nativo a la cámara.

## API

<docgen-index>

* [`present(...)`](/docs/readme#present)
* [`addListener('CodeScannerCatchEvent', ...)`](/docs/readme#addlistenercodescannercatchevent-)
* [Interfaces](/docs/readme#interfaces)
* [Alias de tipos](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### present(...)

```typescript
present(scannerOption: ScannerOption) => Promise<void>
```

| Parámetro               | Tipo                                                    |
| ------------------- | ------------------------------------------------------- |
| **`scannerOption`** | <code><a href="#scanneroption">ScannerOption</a></code> |

--------------------


### addListener('CodeScannerCatchEvent', ...)

```typescript
addListener(eventName: 'CodeScannerCatchEvent', listenerFunc: (event: { code: string; }) => void) => Promise<PluginListenerHandle>
```

| Parámetro              | Tipo                                               |
| ------------------ | -------------------------------------------------- |
| **`eventName`**    | <code>'CodeScannerCatchEvent'</code>               |
| **`listenerFunc`** | <code>(event: { code: string; }) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### Interfaces


#### ScannerOption

| Propiedad                    | Tipo                               | Descripción                                                                                                                     |
| ----------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **`detectionWidth`**    | <code>number</code>                | Anchura del área de detección en relación con la anchura disponible (0–1). El valor predeterminado es 0.4.                                              |
| **`detectionHeight`**   | <code>number</code>                | Altura del área de detección con respecto a su anchura. El valor predeterminado es 1 en iOS. En Android suele ser de 0.15 a 0.2.              |
| **`enableCloseButton`** | <code>boolean</code>               | Muestra un botón de cierre en la esquina superior izquierda del área de escaneo (valor predeterminado: true).                                                        |
| **`sheetScreenRatio`**  | <code>number</code>                | Relación entre el tamaño del área de escaneo (ventana modal) y el de la pantalla. El valor predeterminado es 0.9 en Android y 1 (pageSheet) en iOS. |
| **`CodeTypes`**         | <code>MetadataObjectTypes[]</code> | Tipos de códigos que se deben reconocer. Valor predeterminado: ["qr", "code39", "ean13"].                                                    |
| **`isMulti`**           | <code>boolean</code>               | Activa el modo de escaneo múltiple (valor predeterminado: false).                                                                                         |
| **`enableAutoLight`**   | <code>boolean</code>               | Activa la iluminación automática cuando hay poca luz (valor predeterminado: true).                                                                      |


#### PluginListenerHandle

| Propiedad         | Tipo                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


### Alias de tipos


#### MetadataObjectTypes

<code>'aztec' | 'code128' | 'code39' | 'code39Mod43' | 'code93' | 'dataMatrix' | 'ean13' | 'ean8' | 'face' | 'interleaved2of5' | 'itf14' | 'pdf417' | 'qr' | 'upce' | 'catBody' | 'dogBody' | 'humanBody' | 'salientObject'</code>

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
