---
title: "Primeros pasos"
sourceRevision: "50ecc78db9ea57048dcd53380996c570c16e4669f4fc6fe7f88a801d11ffda81"
---
# @rdlabo/ionic-angular-collect-icons

<!-- rdlabo-docs-omit -->

[![npm version](https://badge.fury.io/js/@rdlabo%2Fionic-angular-collect-icons.svg)](https://badge.fury.io/js/@rdlabo%2Fionic-angular-collect-icons) [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

<!-- /rdlabo-docs-omit -->

Recopila los nombres de `ion-icon` de las plantillas y genera el registro `addIcons` para producción. En desarrollo puedes registrar todos los iconos. La compilación de producción incluye solo los encontrados en las plantillas.

Este proyecto se basa en [ionic-team/ionic-angular-standalone-codemods](https://github.com/ionic-team/ionic-angular-standalone-codemods).

## Versiones compatibles

- Node.js >= 22
- Ionic Angular >= 9.0.0
- Angular >= 18.0.0
- TypeScript >= 5.4.0
- ionicons >= 8.0.0
- @angular-eslint/template-parser 21 o 22

## Instalación

```bash
npm install --save-dev \
  @rdlabo/ionic-angular-collect-icons \
  @angular-eslint/template-parser@^21
```

Usa `@angular-eslint/template-parser@^22` cuando el proyecto que instala el paquete utilice Angular ESLint 22. El analizador es una dependencia de pares, de modo que el recopilador usa la misma versión principal del analizador de plantillas de Angular que el proyecto.

## Inicialización

Conecte a `addIcons` y genere el archivo `src/use-icons.ts`.

```bash
npx @rdlabo/ionic-angular-collect-icons --initialize true
```

Asegúrese de que `src/use-icons.ts` existe y de que `main.ts` (o `app.config.ts`) registre los iconos de producción provenientes de ese archivo, así como los iconos de desarrollo provenientes de `ionicons/icons`. Los pasos para la configuración manual se encuentran en [Initialize](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/initialize).

## Verificación de la compilación

1. Añada una icono estática a una plantilla, por ejemplo: `<ion-icon name="home"></ion-icon>`.
2. Ejecute `npx @rdlabo/ionic-angular-collect-icons` y verifique que la exportación correspondiente aparezca en `src/use-icons.ts`.
3. Ejecute `npm run build`.

Automatiza el recopilador con `prebuild` como se explica en [Uso](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage). Los enlaces `[name]` dinámicos no se recopilan. Registra manualmente esos iconos (véanse las [preguntas frecuentes](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/faq)).

## Documentación

- [Inicialización](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/initialize) — configuración automática o manual de `addIcons`.
- [Uso](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/usage) — ejecute al recolector antes de las compilaciones de producción.
- [Opciones de la CLI](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/options) — `--dry-run`, `--initialize`, caminos.
- [Preguntas frecuentes](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/faq): pruebas, enlaces de datos y `main.ts`.
- [Migración](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons/docs/migration): comprobaciones para actualizar aplicaciones existentes de Ionic Angular 8 a 9.

<!-- rdlabo-docs-omit -->

**Documentación completa:** [https://docs.rdlabo.dev/projects/ionic-angular-collect-icons](https://docs.rdlabo.dev/projects/ionic-angular-collect-icons)

## Canales de versiones preliminares

Una solicitud de pull abierta y no preliminar puede publicarse en la etiqueta `beta` de npm después de que sus procesos de trabajo `CI`, `Lint` y `Package Candidate` hayan completado su ciclo. El propietario o mantenedor del repositorio debe agregar un comentario cuyo cuerpo sea el siguiente:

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

Este proyecto se distribuye bajo la [licencia MIT](./LICENSE).

<!-- /rdlabo-docs-omit -->
