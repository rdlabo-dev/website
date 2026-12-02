---
title: "Primeros pasos"
sourceRevision: "5b094362b76208e3af7800b47ade8e90409ba70ca0b3e772bb3e320689482d57"
---
# @rdlabo/capacitor-printer

<!-- rdlabo-docs-omit -->
[![npm version](https://badge.fury.io/js/@rdlabo%2Fcapacitor-printer.svg)](https://badge.fury.io/js/@rdlabo%2Fcapacitor-printer) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

Imprime archivos o la vista web actual desde una aplicación de Capacitor.

Este plugin encapsula la interfaz de usuario para la impresión nativa en iOS y Android. Se puede utilizar el WebView actual (sin necesidad de archivos externos), o se puede imprimir un archivo local, como un PDF generado en la propia aplicación.

<!-- rdlabo-docs-omit -->
**Documentación completa:** [https://docs.rdlabo.dev/projects/capacitor-printer](https://docs.rdlabo.dev/projects/capacitor-printer)
<!-- /rdlabo-docs-omit -->

**Documentación:** [consulta la documentación completa](https://docs.rdlabo.dev/projects/capacitor-printer)

## Instalación

```bash
npm install @rdlabo/capacitor-printer
npx cap sync
```

## Uso

Desde el controlador de botones, imprima la pantalla actual de WebView para abrir la interfaz de impresión del sistema: [Imprimir WebView](https://docs.rdlabo.dev/projects/capacitor-printer/docs/web). También se puede imprimir un PDF local o cualquier otro archivo utilizando [Imprimir PDF y otros archivos](https://docs.rdlabo.dev/projects/capacitor-printer/docs/pdf).

<!-- rdlabo-docs-omit -->
### Imprime la vista web actual

```ts
import { Printer } from '@rdlabo/capacitor-printer';

const printPage = async () => {
  await Printer.printWebView({ name: 'Document' });
};
```

### Imprime un archivo

```ts
import { Printer } from '@rdlabo/capacitor-printer';

const printPdf = async (filePath: string) => {
  await Printer.printFile({
    path: filePath,
    mimeType: 'application/pdf',
  });
  // Cuando termine await, el sistema operativo ya no necesitará el archivo de origen y podrás eliminarlo.
};
```

<!-- /rdlabo-docs-omit -->

## Cuándo usarlo

Usa este plugin para abrir el diálogo de impresión del sistema, por ejemplo para estas tareas:

- Imprimir un recibo o una factura en PDF.
- Imprimir un informe generado por la aplicación.
- Imprimir el contenido de la página actual.

## Notas por plataforma

- **iOS y Android**: admiten tanto `printFile` como `printWebView`.
- **Web**: no se admite porque los navegadores ya incluyen `window.print()`.

## API

<docgen-index>

* [`printFile(...)`](/docs/readme#printfile)
* [`printWebView(...)`](/docs/readme#printwebview)
* [Interfaces](/docs/readme#interfaces)
* [Alias de tipos](/docs/readme#type-aliases)

</docgen-index>

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### printFile(...)

```typescript
printFile(options: PrintFileOptions) => Promise<void>
```

Abre la interfaz de impresión para imprimir un archivo.

La promesa se cumple cuando el sistema operativo ya no necesita el archivo fuente. En ese caso, el archivo puede eliminarse de forma segura en un bloque `finally`.

Solo está disponible en Android e iOS.

| Parámetro         | Tipo                                                          |
| ------------- | ------------------------------------------------------------- |
| **`options`** | <code><a href="#printfileoptions">PrintFileOptions</a></code> |

--------------------


### printWebView(...)

```typescript
printWebView(options?: PrintOptions | undefined) => Promise<void>
```

Muestra la interfaz de impresión para imprimir el contenido de la vista web.

| Parámetro         | Tipo                                                  |
| ------------- | ----------------------------------------------------- |
| **`options`** | <code><a href="#printoptions">PrintOptions</a></code> |

--------------------


### Interfaces


#### PrintFileOptions

| Propiedad           | Tipo                | Descripción                                                                                                                                 |
| -------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **`path`**     | <code>string</code> | Ruta del archivo. Android admite rutas de archivo, URL `file://` y URL `content://`. iOS admite rutas de archivo y URL `file://` locales. |
| **`mimeType`** | <code>string</code> | Tipo MIME del archivo. Solo se usa en Android.                                                                                            |


#### PrintOptions

| Propiedad       | Tipo                | Descripción                | Valor predeterminado                 |
| ---------- | ------------------- | -------------------------- | ----------------------- |
| **`name`** | <code>string</code> | Nombre del trabajo de impresión. | <code>'Document'</code> |


### Alias de tipos


#### PrintWebViewOptions

<code><a href="#printoptions">PrintOptions</a></code>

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
