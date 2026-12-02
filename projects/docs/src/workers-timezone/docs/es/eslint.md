---
title: "Detecta errores de zona horaria con ESLint"
sourceRevision: "2dae856cd947f479ad8f712fd2d54aa3d17bcf4a37e7ffe431835fa4c0a0145e"
---
Mantenga el nuevo código de Cloudflare Workers en la misma política de zona horaria. Asocie `@rdlabo/workers-timezone` con `@rdlabo/eslint-plugin-rules` para detectar operaciones de `Date`/`Intl` locales en el host y inicializaciones de ámbito de solicitud.

Para una demostración funcional de ambos paquetes, comience por [Probar conversiones y corrección de errores](https://docs.rdlabo.dev/projects/workers-timezone/docs/quickstart).

## Habilita la configuración predefinida complementaria

Este ejemplo utiliza Node.js 24. En una aplicación que utiliza `@rdlabo/workers-timezone`, instale las dependencias necesarias para el control de calidad del código:

```sh
npm install --save-dev eslint@10 @eslint/js@10 typescript@6 typescript-eslint@8 @rdlabo/eslint-plugin-rules@22
```

Añada también el ajuste de zona horaria predeterminado y el procesamiento de errores de tipo en el archivo `eslint.config.mjs`. Los archivos de TypeScript que se deben procesar deben estar incluidos en el archivo `tsconfig.json` de la aplicación.

```js
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

export default tseslint.config(
  eslint.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: dirname(fileURLToPath(import.meta.url)),
      },
    },
    plugins: { '@rdlabo/rules': rdlabo },
  },
  ...rdlabo.configs['workers-timezone/recommended'],
);
```

Conserva las entradas de configuración existentes al fusionar esta configuración. El preset `workers/recommended` no activa las comprobaciones de zona horaria.

## Detecta fechas que dependen de la zona horaria del host

Esto lee la fecha del calendario del host, en lugar de la fecha de su aplicación.

```ts
const instant = new Date('2026-01-01T15:00:00Z');
console.log(instant.getDate());
```

Usa la biblioteca para seleccionar la zona horaria del calendario:

```ts
import { toLocalDate } from '@rdlabo/workers-timezone';

const instant = new Date('2026-01-01T15:00:00Z');
console.log(toLocalDate(instant, 'Asia/Tokyo'));
// 2026-01-02
```

`no-implicit-timezone` también reporta llamadas de formato `Intl` compatibles, sin necesidad de especificar un `timeZone` explícito. Los métodos UTC y `toISOString()` siguen estando disponibles para operaciones basadas en instancias.

## Evita inicializar por cada solicitud

`initialize-timezone-at-module-scope` señala el siguiente caso:

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

export function handleRequest() {
  initializeTimezone({ timeZone: 'Asia/Tokyo' });
}
```

Inicializa durante la evaluación del módulo:

```ts
import { initializeTimezone } from '@rdlabo/workers-timezone';

initializeTimezone({ timeZone: 'Asia/Tokyo' });
```

Para la zona horaria del usuario, proporcione un argumento explícito a la conversión. La regla de inicialización verifica cada archivo por separado; no se impone una única inicialización para toda la aplicación.

## Ejecuta las comprobaciones en CI

Una vez instaladas las dependencias, ejecuta:

```sh
npx eslint 'src/**/*.ts' --max-warnings 0
```

Ajuste la ruta de origen de su aplicación. Mantenga los tests de zona horaria para DST y los límites del calendario: las comprobaciones estáticas cubren operaciones reconocibles, pero no todos los valores dinámicos.

Consulte la [regla de fecha/región internacional](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-implicit-timezone), la [regla de inicialización](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/initialize-timezone-at-module-scope) y el [comportamiento de la zona horaria](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones).
