---
title: "API"
sourceRevision: "9a87c6df063eefb814497dd3ab60440c254b124cfee47ceebb1881f6a3dd5f25"
---
* [`printFile(...)`](#printfile)
* [`printWebView(...)`](#printwebview)
* [Interfaces](#interfaces)
* [Alias de tipos](#type-aliases)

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
