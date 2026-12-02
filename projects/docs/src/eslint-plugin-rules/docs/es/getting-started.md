---
title: "Primeros pasos"
sourceRevision: "873581b37a0345da8a33aa35b031a98e629bc64e119776eccbcec4499d46347c"
---
# @rdlabo/eslint-plugin-rules

<!-- rdlabo-docs-omit -->

[![npm version](https://badge.fury.io/js/%40rdlabo%2Feslint-plugin-rules.svg)](https://badge.fury.io/js/%40rdlabo%2Feslint-plugin-rules) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
<!-- /rdlabo-docs-omit -->

Convenciones de código compartido para aplicaciones Angular e Ionic, con configuraciones de TypeScript independientes del framework, para Cloudflare Workers. Se deben detectar posibles inconsistencias en los límites de las componentes, el uso de plantillas y las operaciones de zona horaria implícitas durante el proceso de corrección de código, antes de que llegue el momento de la revisión del código.

[Prueba la detección de errores y las correcciones automáticas](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/quickstart) en un pequeño proyecto en TypeScript, sin necesidad de instalar Angular o Ionic.

## Instalación

Instale el plugin como una dependencia de desarrollo en un proyecto ESLint:

```sh
npm install --save-dev @rdlabo/eslint-plugin-rules
```

En cuanto a las reglas de Angular e Ionic, instale también los framework correspondientes a continuación. Para una configuración completa, siga la [configuración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

## Requisitos

| Paquete                           | Versión compatible             |
| --------------------------------- | ----------------------------- |
| Node.js                           | 20 o posterior                   |
| ESLint                            | 9 o posterior                    |
| `@typescript-eslint/utils`        | Desde 8.33 hasta antes de 9       |
| `@angular-eslint/template-parser` | 21.x o 22.x                  |
| `@ionic/angular`                  | 9.x cuando se usan reglas de Ionic |
| `@ionic/core`                     | 9.x cuando se usan reglas de Ionic |

## Elige un punto de entrada

| Configuración predefinida                         | Punto de entrada                              | Finalidad                                                |
| ------------------------------ | ---------------------------------------- | ------------------------------------------------------ |
| `recommended`                  | `@rdlabo/eslint-plugin-rules`            | Convenciones de Angular e Ionic para TypeScript y HTML  |
| `workers/recommended`          | `@rdlabo/eslint-plugin-rules/typescript` | Política opcional de `try/catch` para Workers                      |
| `workers-timezone/recommended` | `@rdlabo/eslint-plugin-rules/typescript` | Política complementaria opcional para `@rdlabo/workers-timezone` |

El preset `recommended` de Angular se incluye junto con el paquete root. Los dos preset Workers son opciones independientes en `/typescript`; ninguno incluye al otro. Para conversiones de zona horaria y verificaciones, utilice [`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme). Los selectores de configuración plana y la estructura de listas de Ionic se encuentran en [Configuration](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

## Documentación

- [Configuración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration) — copie una configuración para Angular/Ionic, TypeScript o Workers.
- [Reglas](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules) — compare la cobertura predefinida, las opciones y los ejemplos.
- [Guía de migración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration) — actualice una instalación ya existente.

<!-- rdlabo-docs-omit -->

**Documentación completa:** [https://docs.rdlabo.dev/projects/eslint-plugin-rules](https://docs.rdlabo.dev/projects/eslint-plugin-rules)

## Apoya este proyecto

¿Disfruta de este proyecto? Tu apoyo es crucial para que continúe creciendo y evolucionando. Al patrocinarlo, contribuyes directamente a la creación de nuevas funciones, mejoras y mantenimiento del proyecto.

[Patrocina el proyecto](https://github.com/sponsors/rdlabo)

## Canales de versiones preliminares

Una solicitud de pull abierta y no preliminar puede publicarse en la etiqueta `beta` de npm, una vez que los procesos de `CI` y `Package Candidate` hayan completado su trabajo. El propietario o mantenedor del repositorio debe agregar un comentario cuyo cuerpo sea el siguiente:

```text
/beta
```

La solicitud autoriza únicamente la versión de SHA de la cabecera del request de pull que existía en el momento en que se agregó el comentario. El flujo de trabajo vuelve a validar el permiso del propietario o mantenedor y la versión de SHA de la cabecera inmediatamente antes de la publicación. Cualquier nuevo commit requiere que el proceso de CI sea aprobado nuevamente, y que haya un nuevo propietario o mantenedor que haga un comentario en `/beta`. Se admiten request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento. Los request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento no pueden ser publicados en beta hasta que esos cambios se hayan implementado en `main`.

Las versiones beta usan `<base>-beta.pr<PR number>.sha<12-character SHA>`. El candidato se compila en un flujo de solo lectura que carece de credenciales de publicación en npm. El flujo de publicación con privilegios publica únicamente el artefacto de paquete inmutable que se ha validado y desactiva los scripts del ciclo de vida. Un fallo de notificación no invalida una publicación correcta en npm.

Cuando una solicitud de pull se fusiona en `main`, se publica automáticamente en `beta` solo después de que se logre el proceso de CI y el `Package Candidate` sea aceptado para esa commit específica. Las actualizaciones directas a `main` no publican un candidato.

Solo `npm run release` crea una etiqueta de lanzamiento. Las etiquetas estables `vX.Y.Z` se publican en npm `latest`; las etiquetas de revisión/prerelease se publican en `next`. Ni `beta` ni `next` cambian la etiqueta de distribución `latest` de npm.

## Responsables del mantenimiento

- [rdlabo](https://rdlabo.dev/)

## Licencia

Este proyecto está licenciado bajo la licencia MIT. Para más detalles, consulte el archivo [LICENCIA](./LICENSE).
<!-- /rdlabo-docs-omit -->
