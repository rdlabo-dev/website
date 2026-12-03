---
title: "API"
sourceRevision: "970098136cb24808b0cdbda7040a506338d366527a0c681b96ab9782c4d8fc4c"
---
Referencia para la API pública exportada por `@rdlabo/ngx-cdk-scroll-strategies` v22.0.11.

## Directiva

#### `directive` CdkDynamicSizeVirtualScroll

Instala la estrategia de tamaño dinámico en una vista de pantalla de scroll virtual de CDK.

| Entrada                  | Tipo                | Descripción                                           | Valor predeterminado |
| ---------------------- | ------------------- | ----------------------------------------------------- | ------- |
| **`itemDynamicSizes`** | `itemDynamicSize[]` | Tamaño exacto del modelo para los elementos de la lista.                  | `[]`    |
| **`minBufferPx`**      | `number`            | Se debe mantener un buffer mínimo antes de mostrar más elementos. | `100`   |
| **`maxBufferPx`**      | `number`            | El búfer objetivo se renderiza al reabastecerlo.             | `200`   |
| **`isReverse`**        | `boolean`           | Habilita el desplazamiento virtual inverso.                    | `false` |
| **`scrollOffset`**     | `number`            | Desplazamiento normalizado de solo lectura para el desplazamiento inverso.    |         |

## Clases

#### `class` DynamicSizeVirtualScrollStrategy

Se implementa la estrategia `VirtualScrollStrategy` de Angular CDK para tamaños de elementos que se conocen de antemano.

| Miembro                        | Tipo                                                   | Descripción                                                 |
| ----------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- |
| **`constructor`**             | `(itemSize, minBufferPx, maxBufferPx, isReverse)`      | Se crea la estrategia con su modelo de tamaño y los límites de búfer. |
| **`updateItemAndBufferSize`** | `(itemDynamicSize[], number, number, boolean) => void` | Se reemplaza el modelo de tamaño y la configuración del búfer.           |
| **`scrollToIndex`**           | `(index: number, behavior: ScrollBehavior) => void`    | Se desplaza hasta el índice de los elementos.                                   |
| **`scrolledIndexChange`**     | `Observable<number>`                                   | Emite el índice actualmente desplazado.                         |
| **`measureScrollOffset`**     | `number`                                               | Último desplazamiento de desplazamiento normalizado.                              |

#### `class` DynamicSizeVirtualScrollService

Proporciona información sobre el ciclo de vida de las vistas de pantalla, el enlace de altura de los elementos, las actualizaciones y las ayudas para el desplazamiento suave.

| Miembro                         | Tipo                                                     | Descripción                                |
| ------------------------------ | -------------------------------------------------------- | ------------------------------------------ |
| **`onInit`**                   | `(viewport, latestScrollOffset) => void`                 | Restaura el estado de la ventana de visualización.                   |
| **`onDestroy`**                | `(viewport) => number`                                   | Se captura el desplazamiento para su posterior restauración. |
| **`getBindDynamicItemHeight`** | `(sizes: Signal<itemDynamicSize[]>) => Signal<string[]>` | Convierte los tamaños de los elementos en valores de altura en CSS.      |
| **`refreshViewport`**          | `(viewport) => void`                                     | Fuerza la actualización de las dimensiones del viewport.     |
| **`scrollToTopSmooth`**        | `(viewport) => Promise<void>`                            | Desplaza el cursor de forma suave hacia la parte superior.               |
| **`scrollToPoint`**            | `(viewport, x, y, duration?) => Promise<void>`           | Desplaza el cursor de forma suave hasta un punto específico.               |

## Funciones

#### `function` sumItemSize

`(dynamicSize: itemDynamicSize[], endIndex: number) => number`

Devuelve el tamaño acumulado de todos los elementos antes del `endIndex`.

#### `function` calculateItemCountForPixelDistance

`(dynamicSize: itemDynamicSize[], itemSizeRange: number, startIndex?: number, isReverse?: boolean) => number`

Convierte una distancia en píxeles en un número exacto de elementos fraccionarios.

#### `function` calcIndex

`(dynamicSize: itemDynamicSize[], itemSizeRange: number, startIndex?: number, isReverse?: boolean) => number`

Cálculo de compatibilidad con las versiones anteriores. Utilice `calculateItemCountForPixelDistance` para obtener resultados continuos.

## Tipos

#### `interface` itemDynamicSize

| Propiedad                  | Tipo                   | Descripción                |
| --------------------- | ---------------------- | -------------------------- |
| **`itemSize`**        | `number`               | Tamaño exacto del elemento en píxeles. |
| **Metadatos de consumo** | `Record<string, string | number>`                   | Se proporcionan campos de seguimiento opcionales por parte del consumidor. |
