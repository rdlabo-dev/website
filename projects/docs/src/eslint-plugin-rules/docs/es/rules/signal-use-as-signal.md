---
title: "signal-use-as-signal"
sourceRevision: "634df1ca463476c9a36b8f7943cb84cea739f3681507aed15fefa839a5357aeb"
---
# @rdlabo/rules/signal-use-as-signal

> Este plugin comprueba que los Signals se utilicen correctamente.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

Las Signals de Angular son funciones de lectura. Para leer su valor hay que llamarlas con `()`. Para escribirlo se usa `.set()` o `.update()`. Esta regla detecta cuándo se usa una variable de tipo Signal como si contuviera directamente su valor y puede corregir automáticamente muchos errores habituales.

## Detalles de la regla

La regla se aplica a las propiedades de clase que se inicializan mediante los constructores de Signal (`signal`, `model`, `input`, `linkedSignal`, `toSignal`, `asReadonly`). También detecta casos de uso incorrecto de dichas propiedades.

- `this.count` en vez de `this.count()` en el contexto de una expresión
- `this.count() = value` en lugar de `this.count.set(value)`
- `this.user().name = 'Jane'` en lugar de `this.user.update(user => ({ ...user, name: 'Jane' }))`
- `this.items().push(x)` en lugar de `this.items.update(items => { items.push(x); return items; })`
- `this.#user = value` (asignación directa a una propiedad Signal) en lugar de `this.#user.set(value)`

La regla distingue entre los casos en los que se espera que se utilice un objeto de tipo Signal, y aquellos en los que se espera que su valor sea determinado por algún otro parámetro. Por ejemplo, es permitido pasar un objeto de tipo Signal como propiedad.

```ts
const props = { food: this.food };
launchModal({ food: this.food });
```

## Ejemplos

### Incorrecto

```ts
export class SigninPage {
  readonly #id = signal<number | undefined>(undefined);

  constructor() {
    this.#id = 1;
  }

  useMethod() {
    if (this.#id) {
      this.#id().hoge = 1;
    }
  }
}
```

```ts
export class SigninPage {
  readonly #user = signal<{ name: string }>({ name: 'John' });

  updateUser() {
    this.#user().name = 'Jane';
  }
}
```

```ts
export class SigninPage {
  readonly #numbers = signal<number[]>([1, 2, 3]);

  updateNumbers() {
    this.#numbers().push(4);
  }
}
```

```ts
export class SigninPage {
  readonly #value = signal<number>(0);

  updateValue() {
    this.#value() = 42;
  }
}
```

### Correcto

```ts
export class SigninPage {
  readonly #user = signal<{ name: string }>({ name: 'John' });

  updateUser() {
    this.#user.update((user) => ({ ...user, name: 'Jane' }));
  }
}
```

```ts
export class SigninPage {
  readonly #numbers = signal<number[]>([1, 2, 3]);

  updateNumbers() {
    this.#numbers.update((numbers) => {
      numbers.push(4);
      return numbers;
    });
  }
}
```

```ts
export class SigninPage {
  readonly #value = signal<number>(0);

  updateValue() {
    this.#value.set(42);
  }
}
```

```ts
export class SigninPage {
  readonly food = signal<number>(0);

  openPreview() {
    const props = { food: this.food };
    launchModal({ food: this.food });
  }
}
```

## Corrección automática

La regla aplica correcciones automáticas a los patrones anteriores:

- `this.count = value` -> `this.count.set(value)`
- `this.count() = value` -> `this.count.set(value)`
- `this.count().x = value` -> `this.count.update(value => ({ ...value, x: value }))`
- `this.count().push(x)` -> `this.count.update(value => { value.push(x); return value; })`

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Haga que esta regla se active en cualquier proyecto Angular que utilice Signals. Es una herramienta complementaria a [`@rdlabo/rules/signal-use-as-signal-template`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal-template), que verifica el uso de Signals en las plantillas.

## Consulta también

- [`@rdlabo/rules/signal-use-as-signal-template`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal-template)
- [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/signal-use-as-signal.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/signal-use-as-signal.ts)
