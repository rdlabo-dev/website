---
title: "CLI API"
sourceRevision: "c17cbbf13f8fa5a84be602a7bcd8bc69cbf8b31420f41a8124ba8482e0eb1d15"
---
Referencia de comandos para `@rdlabo/ionic-angular-collect-icons` v3.0.2.

## Comando

#### `command` npx @rdlabo/ionic-angular-collect-icons

Analiza el código fuente y las plantillas de Angular y escribe los iconos de Ionicons utilizados por la aplicación en `src/use-icons.ts` de forma predeterminada.

| Opción/Alternativa               | Tipo      | Descripción                                                                   | Valor predeterminado            |
| -------------------- | --------- | ----------------------------------------------------------------------------- | ------------------ |
| **`--dry-run`**      | `boolean` | Informa de los cambios sin modificar archivos.                                        | `false`            |
| **`--interactive`**  | `boolean` | Recopila todas las opciones a través de prompts y permite la inspección de los resultados.           | `false`            |
| **`--initialize`**   | `boolean` | Añade la inicialización de `initializeIonicons` y elimina los registros hechos en cada componente. | `false`            |
| **`--migrate`** | `boolean` | Acepta o rechaza explícitamente las migraciones de código fuente reconocidas. Si omites la opción en un terminal interactivo, se solicita confirmación. | sin definir |
| **`--project-path`** | `string`  | Directorio del proyecto cuyo árbol `src` se analiza.                                | directorio actual  |
| **`--icon-path`**    | `string`  | Archivo de registro de iconos generado.                                             | `src/use-icons.ts` |
