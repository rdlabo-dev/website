---
title: "restrict-try-block"
sourceRevision: "339ae73450814e78b105cc6ba4b355848f17ee387c72fa34b74a53529388989f"
---
# @rdlabo/rules/restrict-try-block

> Restricciones relacionadas con Promise, RxJS, Angular Signal; contextos de ejecución de Promise; métodos como `Promise.resolve()`; y líneas de código que se encuentran dentro de bloques try.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

El uso de `try/catch` debe proteger operaciones sincrónicas de pequeña envergadura, que en realidad pueden generar errores. Al colocar operaciones asincrónicas, bloques largos o llamadas de retorno reactivas dentro de un bloque `try`, se ocultan los límites de control de errores, y los errores pueden ser ignorados o redirigidos de forma incorrecta. Esta regla asegura que se cumplan esos requisitos.

## Detalles de la regla

De forma predeterminada, la regla comprueba todos los bloques `try` y señala:

- `await` u otros usos de promesas u objetos thenable dentro de `try`
- Uso de `Promise.resolve()` para eludir la regla, incluso fuera de un bloque `try`
- Tipos u operaciones de RxJS dentro de `try`
- Un bloque `try` dentro del callback de `computed()` o de `effect()`
- Un bloque `try` que ocupe más de tres líneas físicas de código

En el caso de los chequeos que se aplican dentro de un `try`, solo se inspecciona el cuerpo del `try`. Las cláusulas `catch` y `finally` no se consideran. Las funciones anidadas, las clases anidadas y los `try` anidados son límites de ejecución separados, y no se les atribuye el bloque exterior. El chequeo de `Promise.resolve()` se aplica en todo el archivo.

Las promesas y la detección de RxJS utilizan la información de tipo de TypeScript, cuando esta está disponible. Sin el control de tipo, esas comprobaciones se omiten en lugar de detener a ESLint. Sin embargo, las comprobaciones basadas en la sintaxis de `await`, `Promise.resolve()`, el contexto de Angular Signal y las comprobaciones de cantidad de líneas de código, sí se ejecutan. Configure `parserOptions.projectService` para que se aplique el control de tipo de manera completa.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/restrict-try-block": [
      "error",
      {
        "allowPromise": false,
        "allowPromiseResolve": false,
        "allowRxjs": false,
        "allowInSignal": false,
        "maxLines": 3
      }
    ]
  }
}
```

### `allowPromise`

- Tipo: `boolean`
- Valor predeterminado: `false`

Permite el uso de promesas u objetos thenable dentro de `try`.

### `allowPromiseResolve`

- Tipo: `boolean`
- Valor predeterminado: `false`

Desactive la comprobación de `Promise.resolve()` aplicada a todo el archivo. Dentro del cuerpo de un `try`, también es necesario establecer `allowPromise: true`, ya que el procesamiento es independiente de los Promise.

### `allowRxjs`

- Tipo: `boolean`
- Valor predeterminado: `false`

Permite el uso de RxJS dentro de `try`.

### `allowInSignal`

- Tipo: `boolean`
- Valor predeterminado: `false`

Permite bloques `try` dentro de callbacks de `computed()` o `effect()`.

### `maxLines`

- Tipo: `number | false`
- Valor predeterminado: `3`

Líneas de código físicas máximas dentro de un bloque `try`. Se puede establecer el valor `false` para desactivar el control de tamaño de las líneas de código. Las llaves de apertura externas, los comentarios y las líneas en blanco se excluyen del cálculo. Una línea única que contenga cualquier otro token se cuenta una vez.

## Ejemplos

### Incorrecto

```ts
async function run() {
  try {
    await work();
  } catch {}
}
```

```ts
try {
  Promise.resolve(1).catch(() => 0);
} catch {}
```

```ts
import { of } from 'rxjs';

try {
  of(1).pipe().subscribe();
} catch {}
```

```ts
import { computed } from '@angular/core';

const value = computed(() => {
  try {
    return JSON.parse('1');
  } catch {
    return 0;
  }
});
```

```ts
try {
  first();
  second();
  third();
  fourth();
} catch {}
```

### Correcto

```ts
function parse(source: string) {
  try {
    return JSON.parse(source);
  } catch {
    return null;
  }
}
```

```ts
async function run() {
  try {
    doWork();
  } catch {
    await recover();
  } finally {
    cleanup();
  }
}
```

```ts
import { of } from 'rxjs';
import { catchError } from 'rxjs/operators';

of(1)
  .pipe(catchError(() => of(0)))
  .subscribe();
```

### Cómo flexibilizar una comprobación

```json
{
  "rules": {
    "@rdlabo/rules/restrict-try-block": [
      "error",
      {
        "allowPromise": true,
        "allowPromiseResolve": true,
        "allowRxjs": true,
        "allowInSignal": true,
        "maxLines": false
      }
    ]
  }
}
```

## Cuándo habilitar la regla

Habilite esta regla en cualquier proyecto en el que quiera que el mecanismo `try/catch` sea utilizado como una forma sencilla y explícita de manejar errores. Es especialmente útil en el código de Angular Signal, así como cuando se desea migrar de un manejo de errores basado en Promise/RxJS.

La función `Promise.resolve()` reconoce tanto el `Promise` global sin sombra, como el `globalThis.Promise`, incluyendo la notación estática de paréntesis. Intencionalmente, no se tienen en cuenta los alias. Un `Promise` declarado o importado localmente, o un `globalThis` con sombra, no se considera como parte de la API integrada.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/restrict-try-block.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/restrict-try-block.ts)
