---
title: "API"
sourceRevision: "6063db1ed6b0df4e9594e0e60256d68159f3cda86556319e28461ba0c9adee8b"
---
Referencia para la API programática pública exportada por `@rdlabo/capacitor-docgen` v0.4.1.

## Generación

#### `function` generate

`(opts: DocsGenerateOptions) => Promise<DocsGenerateResults>`

Analiza un proyecto en TypeScript o archivos de entrada. Opcionalmente, genera archivos de salida en formato README y JSON.

#### `function` parse

`(opts: DocsParseOptions) => (api: string) => DocsData`

Crea una consulta de resultados del analizador para la API de un plugin con el nombre indicado.

## Salida

#### `function` outputReadme

`(readmeFilePath: string, data: DocsData) => Promise<void>`

Actualiza los marcadores de docgen en un archivo README.

#### `function` outputJson

`(jsonFilePath: string, data: DocsData) => Promise<void>`

Escribe el modelo de documentación procesado en formato JSON.

#### `function` replaceMarkdownPlaceholders

`(content: string, data: DocsData) => string`

Devuelve el Markdown con el contenido de `<docgen-index>` y `<docgen-api>` sustituido.

## CLI

#### `function` run

`(config: { cwd: string; args: string[] }) => Promise<void>`

Ejecuta el comando docgen indicando el directorio de trabajo y la lista de argumentos.

## Opciones

#### `interface` DocsParseOptions

| Propiedad               | Tipo       | Descripción                             |
| ------------------ | ---------- | --------------------------------------- |
| **`tsconfigPath`** | `string`   | Ruta opcional de la configuración de TypeScript. |
| **`inputFiles`**   | `string[]` | Archivos de origen explícitos opcionales.         |

#### `interface` DocsGenerateOptions

| Propiedad                   | Tipo       | Descripción                             |
| ---------------------- | ---------- | --------------------------------------- |
| **`api`**              | `string`   | Nombre de la interfaz principal del plugin.          |
| **`tsconfigPath`**     | `string`   | Ruta opcional de la configuración de TypeScript. |
| **`inputFiles`**       | `string[]` | Archivos de origen explícitos opcionales.         |
| **`outputJsonPath`**   | `string`   | Ruta de salida opcional para el JSON.              |
| **`outputReadmePath`** | `string`   | Ruta de salida opcional para el README.            |

#### `interface` DocsGenerateResults

Amplía `DocsGenerateOptions` con el resultado procesado `data: DocsData`.

## Modelo de documentación

#### `interface` DocsData

| Propiedad                | Tipo                    | Descripción                                |
| ------------------- | ----------------------- | ------------------------------------------ |
| **`api`**           | `DocsInterface \| null` | API principal del plugin.                        |
| **`interfaces`**    | `DocsInterface[]`       | Interfaces procesadas.                         |
| **`typeAliases`**   | `DocsTypeAlias[]`       | Alias de tipos procesados.                       |
| **`enums`**         | `DocsEnum[]`            | Enumeraciones procesadas.                              |
| **`pluginConfigs`** | `DocsConfigInterface[]` | Interfaces de configuración de Capacitor procesadas. |
