---
title: "signal-use-as-signal-template"
sourceRevision: "ffaf0feb66ec1a4c08453cdd3ae11e185d8864fe62d661f0267739fca7c4b252"
---
# @rdlabo/rules/signal-use-as-signal-template

> Exige () al leer Angular Signals en las plantillas
>
> - ⭐️ Esta regla está incluida en Flat Config [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Angular Signals son funciones. En una plantilla, llama a un Signal con `()` para leer su valor actual. Olvidar los paréntesis es un error común cuando se migra de RxJS `BehaviorSubject` o de las entradas de `model()`. Esta regla detecta los identificadores de Signal en las plantillas de Angular y reporta la lectura de valores sin usar paréntesis, como `{{ count }}` o `[hidden]="count"`.

## Detalles de la regla

La regla analiza la plantilla de Angular de cada `@Component`. Recopila los identificadores de Signal provenientes de:

- Las propiedades de la clase se inicializan mediante una llamada cuyo nombre es `signal`, `model`, `computed`, `linkedSignal`, `input` o `toSignal`.
- Propiedades de tipo Signal anidadas dentro de los literales de objetos (por ejemplo, `count = { first: signal(0) }`).

La detección se basa en el nombre de la función y no comprueba el origen de las importaciones. Si se importa una fábrica con un alias, no se reconoce. Una función local distinta con uno de los nombres anteriores puede tratarse como una fábrica de Signal. Aunque `toSignal` suele importarse desde `@angular/core/rxjs-interop`, la regla lo reconoce por su nombre.

Luego, se indica cualquier lugar en la plantilla donde se lee Signal sin usar `()`. Esto incluye:

- Interpolación `{{ count }}`
- Enlaces de propiedades `[hidden]="count"`
- Enlaces de eventos `(click)="count > 0 ? ..."
- Expresiones de flujo de control `@if (count)`, `@switch (count)`, `@for (...; track count)`
- Encadenamiento opcional `count?.signal`
- Uso de pipes: `count | async`

La regla admite componentes con `template` y con `templateUrl`.

## Ejemplos

### Incorrecto

```html
<div>{{ count }}</div>
```

```html
<child [hidden]="count > 0"></child>
```

```html
@if (count) {
<div>Positive</div>
}
```

```html
<ion-input [formField]="count.first"></ion-input>
```

### Correcto

```html
<div>{{ count() }}</div>
```

```html
<child [hidden]="count() > 0"></child>
```

```html
@if (count()) {
<div>Positive</div>
}
```

```html
<ion-input [formField]="count.first()"></ion-input>
```

### Pasa una referencia a Signal a un componente hijo

Si un componente hijo espera el objeto Signal en sí y no su valor, puedes pasarle la referencia sin `()`:

```html
<child [inventorySignal]="inventorySignal"></child>
```

La regla reconoce este caso y no indica que se transmita un “Signal” como atributo vinculado.

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Haga que esta regla esté activa en cualquier proyecto Angular que utilice Signals. Es especialmente útil durante la migración de código basado en `Observable`, o cuando se introducen las funciones `model()` y `input()`. Estas API devuelven objetos similares a los de Signal, y es necesario llamarlos en el template.

## Consulta también

- [`@rdlabo/rules/signal-use-as-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/signal-use-as-signal)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/signal-use-as-signal-template.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/signal-use-as-signal-template.ts)
