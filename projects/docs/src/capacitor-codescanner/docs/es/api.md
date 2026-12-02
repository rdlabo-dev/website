---
title: "API"
sourceRevision: "cf8b5c2aca340a50a3101fb66911664d555ebe3ecc4db163c8d6943535bf86e8"
---
* [`present(...)`](#present)
* [`addListener('CodeScannerCatchEvent', ...)`](#addlistenercodescannercatchevent-)
* [Interfaces](#interfaces)
* [Alias de tipos](#type-aliases)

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
