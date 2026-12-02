---
title: "Configuración"
sourceRevision: "f7f31f4747241ff36301410ddd81e4f795d39e75e78b699024278977d1e720cd"
---
# Configuración

Utilice el directorio raíz del paquete para Angular e Ionic, o `/typescript` para el código independiente del framework. Comience con la configuración de su proyecto, y luego habilite solo las políticas que necesite. Consulte el [catálogo de reglas](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules) para obtener información sobre la cobertura predefinida, y el [guía de migración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration) para actualizaciones.

## Angular e Ionic

El plugin 22 es compatible con Angular y Angular ESLint 21–22, además de con el Ionic Framework 9. Al actualizar desde el plugin 21, consulte el [guía de migración](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/migration) antes de activar el preset actualizado y recomendado.

Regístrese del plugin, distribuya las configuraciones recomendadas en el nivel superior, y luego agregue las configuraciones estándar de Angular y TypeScript para su proyecto.

```js
const eslint = require('@eslint/js');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const rdlabo = require('@rdlabo/eslint-plugin-rules');

module.exports = tseslint.config(
  {
    plugins: { '@rdlabo/rules': rdlabo },
  },
  ...rdlabo.configs.recommended,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    extends: [eslint.configs.recommended, ...tseslint.configs.recommended, ...tseslint.configs.stylistic, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
  },
  {
    files: ['**/*.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
);
```

No coloque `rdlabo.configs.recommended` dentro de un `extends` que tenga un ámbito específico. El ayudante de configuración `typescript-eslint` reemplazaría los selectores de `files` internos del preset y podría ejecutar reglas únicamente para TypeScript en contra de las plantillas.

### Cobertura recomendada para Angular e Ionic

La configuración predefinida habilita las reglas comunes de Signal, límites de componentes, ciclo de vida, elementos de tipo “overlay”, “readonly” y bloques de prueba para TypeScript. Su configuración HTML permite verificar atributos de Ionic, evitar elementos de tipo “overlay”, prevenir acciones dobles, mostrar texto de error en los controles de validación y agrupar elementos dentro de listas.

El preset de TypeScript incluye `prefer-ionic-standalone`, lo cual requiere importaciones de Ionic 9 raíz y rechaza las importaciones lazy basadas en `IonicModule` y NgModule.

`deny-constructor-di` está descontinuado y no está incluido en las configuraciones predefinidas. Se recomienda utilizar `inject()` de Angular en su lugar.

## TypeScript independiente del framework

Para seleccionar reglas individuales sin necesidad de Angular o Ionic, utilice `eslint.config.mjs` con el control de calidad de código de tipo. Instale las mismas dependencias de configuración que se mencionan en la sección Workers a continuación. Asegúrese de que los archivos TypeScript validados pertenezcan a la configuración `tsconfig.json` de su proyecto.

```js
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

export default tseslint.config({
  files: ['**/*.ts'],
  extends: [...tseslint.configs.recommendedTypeChecked],
  languageOptions: {
    parserOptions: { projectService: true, tsconfigRootDir: dirname(fileURLToPath(import.meta.url)) },
  },
  plugins: { '@rdlabo/rules': rdlabo },
  rules: {
    '@rdlabo/rules/deny-soft-private-modifier': 'error',
    '@rdlabo/rules/restrict-try-block': [
      'error',
      {
        allowPromise: false,
        allowPromiseResolve: true,
        allowRxjs: false,
        allowInSignal: false,
        maxLines: 3,
      },
    ],
  },
});
```

Es necesario realizar un análisis de corrección de errores de tipo “linting” para que se realicen las comprobaciones completas relacionadas con Promise y RxJS en `restrict-try-block`.

## Cloudflare Workers

El punto de entrada `/typescript`, independiente del framework, ofrece dos configuraciones predefinidas de activación opcional. La configuración `recommended` de Angular no incluye ninguna de las dos y cada una se puede usar por separado.

| Configuración predefinida                         | Reglas y opciones                                                                                                                   |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `workers/recommended`          | Utilice `restrict-try-block` con los siguientes valores: `{ allowPromise: false, allowPromiseResolve: true, allowRxjs: false, allowInSignal: false, maxLines: 3 }`. |
| `workers-timezone/recommended` | `no-implicit-timezone` y `initialize-timezone-at-module-scope` (ambos `error`)                                                     |

Habilite uno de los ajustes preestablecidos por separado, o combine ambos. Los ajustes de `typescript-eslint` que reconocen el tipo de ámbito deben estar en los archivos `**/*.ts`. De esta manera, las herramientas que realizan la verificación de `eslint.config.mjs` no solicitarán que `projectService` encuentre un proyecto TypeScript que no incluya ese archivo.

```js
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
import rdlabo from '@rdlabo/eslint-plugin-rules/typescript';

const tsconfigRootDir = dirname(fileURLToPath(import.meta.url));

export default tseslint.config(
  eslint.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [...tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir },
    },
    plugins: { '@rdlabo/rules': rdlabo },
  },
  ...rdlabo.configs['workers/recommended'],
  ...rdlabo.configs['workers-timezone/recommended'],
);
```

Instala las dependencias de configuración utilizadas arriba:

```sh
npm install --save-dev eslint @eslint/js typescript typescript-eslint @rdlabo/eslint-plugin-rules
```

`no-implicit-timezone` requiere un proceso de validación de código. `initialize-timezone-at-module-scope` es una opción sintáctica: un archivo puede omitir la inicialización, y cuando esta se incluye, solo se permite un sitio en ese archivo. No se trata de un sitio aplicable a toda la aplicación, y tampoco es una llamada obligatoria en cada módulo.

La configuración de la zona horaria es un complemento a la herramienta [`@rdlabo/workers-timezone`](https://docs.rdlabo.dev/projects/workers-timezone/docs/readme); ninguno de los dos paquetes depende del otro durante el tiempo de ejecución. Esta configuración reporta operaciones que son identificables de forma estática, pero no todos los valores dinámicos de la zona horaria. Para conocer las coberturas y limitaciones exactas, consulte [no-implicit-timezone](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-implicit-timezone) y [initialize-timezone-at-module-scope](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/initialize-timezone-at-module-scope).

La configuración predeterminada de Workers no incluye la zona horaria, por lo que las actualizaciones generales de la política de Workers no activan automáticamente las políticas de fechas.
