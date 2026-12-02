---
title: "Prueba las conversiones de zona horaria junto con ESLint"
sourceRevision: "57227ca41afb532c6f82543e339c44165c160db90607e54994e3513eaa8d20fb"
---
Un instante puede pertenecer a diferentes fechas del calendario. Primero, identifique esa diferencia, y luego haga un informe a ESLint sobre el código que, accidentalmente, utiliza la zona horaria del host.

## 1. Instala ambos paquetes

Se necesitan Node.js 24 y npm.

```sh
mkdir timezone-demo
cd timezone-demo
npm init -y
npm pkg set type=module
npm install @rdlabo/workers-timezone@0.12.2
npm install --save-dev @rdlabo/eslint-plugin-rules@22.1.0 eslint@10 @eslint/js@10 typescript@6 typescript-eslint@8 tsx@4
```

## 2. Observa cómo cambia la fecha del calendario

Guarde este archivo como `demo.ts`. Inicialice la zona horaria de la aplicación una vez, en el ámbito del módulo; proporcione una zona horaria por llamada para una conversión específica para el usuario.

```ts
import { initializeTimezone, toLocalDate, toLocalDateTime } from '@rdlabo/workers-timezone';

initializeTimezone({ timeZone: 'Asia/Tokyo' });
const instant = new Date('2026-01-01T15:00:00Z');
console.log(toLocalDateTime(instant));
console.log(toLocalDate(instant, 'America/New_York'));
```

```sh
npx tsx demo.ts
```

```text
2026-01-02 00:00:00
2026-01-01
```

El mismo instante ocurre el 2 de enero en Tokio y el 1 de enero en Nueva York. Añada un argumento explícito de zona horaria para otra ciudad, a fin de poder comparar las diferencias.

## 3. Detecta una regresión accidental

Guarde este archivo como `tsconfig.json`, de modo que el proceso de validación de código pueda encontrar el archivo `demo.ts`.

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noEmit": true
  },
  "include": ["demo.ts"]
}
```

Guarde este archivo como `eslint.config.mjs`. Asegúrese de que la configuración que se refiere a los tipos esté restringida a los archivos de TypeScript.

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

Comprueba el ejemplo correcto:

```sh
npx eslint demo.ts
```

Debería salir con éxito, sin necesidad de diagnósticos. Ahora, agregue esta línea deliberadamente incorrecta a `demo.ts`:

```ts
console.log(instant.getDate());
```

```sh
npx eslint demo.ts
```

Espere un estado de salida diferente de cero y `@rdlabo/rules/no-implicit-timezone`. `getDate()` lee la fecha local del host, lo que evita que la aplicación utilice el horario del lugar donde se encuentra. Reemplace solo la línea añadida con lo siguiente:

```ts
console.log(toLocalDate(instant));
```

```sh
npx eslint demo.ts
npx tsx demo.ts
```

Lint debería pasar de nuevo; la línea final añadida imprime `2026-01-02`.

## 4. Aplícalo en tu aplicación

Sigue la [configuración de la aplicación](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme) para elegir la zona horaria predeterminada y luego [habilita ESLint en CI](https://docs.rdlabo.dev/projects/workers-timezone/docs/eslint). Consulta [Zonas horarias y fechas del calendario](https://docs.rdlabo.dev/projects/workers-timezone/docs/timezones) para los ajustes por usuario, las transiciones de horario de verano y los límites de la capa de base de datos.
