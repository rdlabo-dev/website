---
title: "API"
sourceRevision: "5f74cb85b9aa62aaadfda42ab457b47ea4b26ca639d9f6798715bf267cc14f5c"
---
Referencia de los puntos de entrada públicos que exporta `@rdlabo/ionic-angular-photo-editor` v22.0.8. Importa los componentes, los servicios y las implementaciones opcionales desde sus respectivos puntos de entrada secundarios.

## Puntos de entrada

| Ruta de importación                                         | Principales exportaciones                                                     |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `@rdlabo/ionic-angular-photo-editor`                | Configuración, tipos compartidos, `PhotoLoadError`                        |
| `@rdlabo/ionic-angular-photo-editor/editor`         | `PhotoEditorPage`                                                     |
| `@rdlabo/ionic-angular-photo-editor/editor/tui`     | `createTuiImageEditor`                                                |
| `@rdlabo/ionic-angular-photo-editor/viewer`         | `PhotoViewerPage`                                                     |
| `@rdlabo/ionic-angular-photo-editor/file`           | `PhotoFileService`                                                    |
| `@rdlabo/ionic-angular-photo-editor/file/capacitor` | `loadCapacitorPhotoCamera`                                            |

## Configuración y carga de fotos

#### `function` providePhotoEditor(config?: PhotoEditorConfig): EnvironmentProviders

Registra los valores predeterminados relacionados con la carga de fotos en toda la aplicación, así como los adaptadores de editor y cámara opcionales.

#### `constant` PHOTO_EDITOR_CONFIG

Token de inyección de Angular que contiene el valor resuelto de `maxSize`, las etiquetas, la fábrica del editor de imágenes y el cargador de la cámara.

#### `interface` PhotoEditorConfig

| Propiedad                      | Tipo                         | Descripción                                              | Valor predeterminado     |
| ------------------------- | ---------------------------- | -------------------------------------------------------- | ----------- |
| **`maxSize`**             | `number`                     | Longitud en píxeles del lado mayor después de cambiar el tamaño de la imagen.                     | `1000`      |
| **`labels`**              | `Partial<PhotoFileLabels>`   | Sobreescrituras de cámaras, álbumes y etiquetas de cancelación.               | `undefined` |
| **`createImageEditor`**   | `PhotoImageEditorFactory`    | Adaptador utilizado para la edición y el ajuste del tamaño de los elementos gráficos.                   |             |
| **`loadCamera`**          | `PhotoCameraLoader`          | Adaptador utilizado para la selección de cámaras y álbumes nativos.      |             |

#### `class` PhotoFileService

Importado desde `@rdlabo/ionic-angular-photo-editor/file`. Selecciona y normaliza las fotos provenientes del navegador y de Capacitor.

| Miembro                   | Tipo                                                     | Descripción                                              |
| ------------------------ | -------------------------------------------------------- | -------------------------------------------------------- |
| **`loadPhoto(options?)`** | `(options?: PhotoLoadOptions) => Promise<string[]>`      | Abre el selector de plataformas y devuelve los datos URL normalizados. |

#### `interface` PhotoLoadOptions

| Propiedad          | Tipo                       | Descripción                                    | Valor predeterminado                        |
| ------------- | -------------------------- | ---------------------------------------------- | ------------------------------ |
| **`limit`**   | `number`                   | Imágenes de máximo tamaño para la selección en el álbum y en el navegador. | `1`                            |
| **`maxSize`** | `number`                   | Longitud en píxeles del lado mayor después de cambiar el tamaño de la imagen.           | Se ha configurado el valor `maxSize` en `1000`. |
| **`labels`**  | `Partial<PhotoFileLabels>` | Sobreescrituras de etiquetas en la ventana de acción, según lo solicitado por el usuario. | Etiquetas configuradas              |

#### `class` PhotoLoadError

Error tipado para fallos previstos durante la selección de fotos. Su propiedad de solo lectura `code` es de tipo `PhotoLoadErrorCode`.

#### `type alias` PhotoLoadErrorCode

`'cancelled' | 'invalid-type' | 'unavailable'`

#### `interface` PhotoFileLabels

| Propiedad         | Tipo     | Descripción          |
| ------------ | -------- | -------------------- |
| **`camera`** | `string` | Etiqueta de origen de la cámara. |
| **`album`**  | `string` | Etiqueta de origen del álbum.  |
| **`cancel`** | `string` | Cancelar etiqueta de acción. |

## Editor

#### `component` PhotoEditorPage

Se importa desde `@rdlabo/ionic-angular-photo-editor/editor` y se presenta en un modal de Ionic.

| Entrada                         | Tipo                           | Descripción                                                | Valor predeterminado     |
| ----------------------------- | ------------------------------ | ---------------------------------------------------------- | ----------- |
| **`value`**                   | `string`                       | URL de la imagen o URL de datos. Obligatoria.                           |             |
| **`requireSquare`**           | `boolean`                      | Se requiere el recorte de los cuadrados antes de que se pueda continuar con la edición.         | `false`     |
| **`toolbarColorScheme`**      | `PhotoToolbarColorScheme`      | Apariencia de la barra de herramientas, por detrás de los botones del encabezado. Es necesario.    |             |
| **`labels`**                  | `Partial<PhotoEditorLabels>`   | Sobreescrituras de etiquetas de editor.                                    | `undefined` |

#### `interface` PhotoEditorProps

El contrato `componentProps` contiene los mismos campos que se mencionaron anteriormente: `value`, `requireSquare`, `toolbarColorScheme` y `labels`.

#### `interface` PhotoEditorResult

| Propiedad         | Tipo       | Descripción                       |
| ------------ | ---------- | --------------------------------- |
| **`action`** | `'save'`   | Identifica una salvación exitosa.     |
| **`value`**  | `string`   | URL de la imagen que se ha editado.     |

#### `interface` PhotoEditorLabels

Campos de tipo cadena: `save`, `close`, `back`, `apply`, `crop`, `rotate`, `cropCover`, `crop16x9`, `cropSquare`, `cropFree`, `filter`, `brightness`, `original`, `invert`, `sepia`, `vintage`, `blur`, `grayscale`, `sharpen` y `emboss`.

## Visor

#### `component` PhotoViewerPage

Se importa desde `@rdlabo/ionic-angular-photo-editor/viewer` y se presenta en un modal de Ionic.

| Entrada                           | Tipo                                              | Descripción                                             | Valor predeterminado     |
| ------------------------------- | ------------------------------------------------- | ------------------------------------------------------- | ----------- |
| **`imageUrls`**                 | `string[]`                                        | URLs de imágenes o de datos. Es necesario proporcionarlos.                      |             |
| **`index`**                     | `number`                                          | Índice de la imagen seleccionada inicialmente.                         | `0`         |
| **`isCircle`**                  | `boolean`                                         | Muestra las imágenes en forma de círculos.                             | `false`     |
| **`enableDelete`**              | `boolean`                                         | Se muestra el botón de eliminación.                             | `false`     |
| **`enableFooterSafeArea`**      | `boolean`                                         | Añade el relleno necesario en la zona segura del pie de página de iOS.                      | `false`     |
| **`toolbarColorScheme`**        | `PhotoToolbarColorScheme`                         | Apariencia de la barra de herramientas, por detrás de los botones del encabezado. Es necesario. |             |
| **`imageAlt`**                  | `string \| ((url: string, index: number) => string)` | Texto alternativo para la imagen que sea accesible.                  | `''`        |
| **`labels`**                    | `Partial<PhotoViewerLabels>`                      | Sobreescrituras de etiquetas de visualizador.                                 | `undefined` |

#### `interface` PhotoViewerProps

El contrato `componentProps` contiene los mismos campos que se muestran en `PhotoViewerPage`.

#### `interface` PhotoViewerResult

| Propiedad         | Tipo       | Descripción                         |
| ------------ | ---------- | ----------------------------------- |
| **`action`** | `'delete'` | Se identifica una solicitud de eliminación.         |
| **`index`**  | `number`   | Índice de las imágenes seleccionadas.         |
| **`value`**  | `string`   | URL o URL de datos en ese índice.       |

#### `interface` PhotoViewerLabels

| Propiedad         | Tipo     | Descripción          |
| ------------ | -------- | -------------------- |
| **`close`**  | `string` | Etiqueta de acción cercana.  |
| **`delete`** | `string` | Suprimir la etiqueta de acción. |

#### `type alias` PhotoToolbarColorScheme

`'light' | 'dark'`

## Adaptadores opcionales

#### `function` createTuiImageEditor

Importado de `@rdlabo/ionic-angular-photo-editor/editor/tui`. Se trata de una clase `PhotoImageEditorFactory`, que carga la implementación del editor de imágenes TUI, de manera que pueda ser utilizada en el framework Bundler.

#### `function` loadCapacitorPhotoCamera

Importado de `@rdlabo/ionic-angular-photo-editor/file/capacitor`. Se trata de un `PhotoCameraLoader`, que carga la implementación de Capacitor Camera de manera lazy, de forma que pueda ser utilizada en el bundler.

#### `type alias` PhotoImageEditorFactory

`(host: Element, options: PhotoImageEditorOptions) => Promise<PhotoImageEditor>`

#### `interface` PhotoImageEditorOptions

| Propiedad                 | Tipo     | Descripción                         |
| -------------------- | -------- | ----------------------------------- |
| **`cssMaxWidth`**    | `number` | Ancho máximo del lienzo de edición.        |
| **`cssMaxHeight`**   | `number` | Altura máxima del lienzo de edición.       |

#### `interface` PhotoCropRect

Rectángulo con campos numéricos para definir `left`, `top`, `width` y `height`.

#### `interface` PhotoImageEditor

Contrato mínimo entre editor y adaptador:

| Miembro                   | Tipo                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| **`applyFilter`**         | `(type: string, options?: Exclude<PhotoFilterOptions, null>) => Promise<unknown>`             |
| **`crop`**                | `(rect: PhotoCropRect) => Promise<unknown>`                                                  |
| **`destroy`**             | `() => void`                                                                                 |
| **`getCropzoneRect`**     | `() => PhotoCropRect`                                                                        |
| **`hasFilter`**           | `(type: string) => boolean`                                                                  |
| **`loadImageFromFile`**   | `(file: File) => Promise<{ newWidth: number; newHeight: number }>`                            |
| **`removeFilter`**        | `(type: string) => Promise<unknown>`                                                         |
| **`rotate`**              | `(angle: number) => Promise<unknown>`                                                        |
| **`setCropzoneRect`**     | `(ratio?: number) => void`                                                                   |
| **`startDrawingMode`**    | `(mode: string) => void`                                                                     |
| **`stopDrawingMode`**     | `() => void`                                                                                 |
| **`toDataURL`**           | `(options?: { multiplier?: number }) => string`                                              |

#### `type alias` PhotoCameraLoader

`() => Promise<PhotoCameraAdapter>`

#### `interface` PhotoCameraAdapter

| Miembro           | Tipo                                                                          | Descripción      |
| ---------------- | ----------------------------------------------------------------------------- | ---------------- |
| **`getPhoto`**   | `(options: PhotoCameraOptions) => Promise<PhotoCameraImage>`                  | Captura de la cámara.  |
| **`pickImages`** | `(options: PhotoCameraOptions) => Promise<{ photos: PhotoCameraImage[] }>`     | Selección de álbumes. |

#### `interface` PhotoCameraOptions

| Propiedad          | Tipo         | Descripción                         |
| ------------- | ------------ | ----------------------------------- |
| **`quality`** | `number`     | Calidad de imagen solicitada.            |
| **`width`**   | `number`     | Ancho de la imagen solicitada.              |
| **`limit?`**  | `number`     | Límite de selección de álbumes opcionales.     |
| **`source?`** | `'camera'`   | Marcador de fuente opcional, que solo se utiliza con cámaras. |

#### `interface` PhotoCameraImage

| Propiedad           | Tipo     | Descripción                 |
| -------------- | -------- | --------------------------- |
| **`dataUrl?`** | `string` | URL de los datos de imagen.             |
| **`webPath?`** | `string` | URL de imagen accesible desde el navegador. |

## Tipos de imagen compatibles

#### `interface` PhotoFilter

Vista previa del filtro renderizado con `name`, `type`, `option`, `data`, `width` y `height`.

#### `type alias` PhotoFilterOptions

`{ blur: number } | { brightness: number } | { noise: number } | { blocksize: number } | { color: string; distance: number; useAlpha?: boolean } | { mode: string; color: string; alpha?: number } | { maskObjId: number } | null`

#### `interface` PhotoFilterPreset

Configuración predefinida del menú de filtros con `name`, `type` y `option`.

#### `interface` PhotoSize

Tamaño del píxel en dos dimensiones, indicado mediante los valores numéricos `width` y `height`.
