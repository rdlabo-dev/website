---
title: "component-property-use-readonly"
sourceRevision: "60b6a5babc9a496a37e6b08e77a8d550eed210736549c7acbe82869180371b84"
---
# @rdlabo/rules/component-property-use-readonly

> Avisa cuando una propiedad debería ser de solo lectura
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

Esta regla exige que las propiedades no funcionales declaradas por los componentes de Angular utilicen el modificador `readonly`. Se refiere a propiedades inicializadas, no inicializadas, estáticas, calculadas, decoradas, privadas y reservadas. Además, puede agregar automáticamente el modificador `readonly` a dichas propiedades.

## Detalles de la regla

Solo se verifican las propiedades de las clases decoradas con `@Component()`. Los métodos, los getters, los setters, las propiedades de tipo arrow-function, las propiedades de tipo function-expression, así como las propiedades que ya son `readonly`, y las propiedades de otras clases, son ignoradas.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/component-property-use-readonly": [
      "error",
      {
        "ignorePrivateProperties": true
      }
    ]
  }
}
```

### `ignorePrivateProperties`

- Tipo: `boolean`
- Valor predeterminado: `false`

Cuando se especifica `true`, las propiedades declaradas con el modificador `private` en TypeScript, así como las propiedades privadas definidas con `#` en ECMAScript, son ignoradas. En cambio, las propiedades públicas, protegidas y estáticas sí se verifican.

## Ejemplos

### Incorrecto

```ts
@Component({
  selector: 'app-example',
  template: '<div>example</div>',
})
export class ExampleComponent {
  x = 1;
  public y = 2;
  private z = 3;
  protected w = 4;
  #secret = 42;
  static a = 1;
  ['foo'] = 1;
  @Input() i = 8;
  h: number;
}
```

### Correcto

```ts
@Component({
  selector: 'app-example',
  template: '<div>example</div>',
})
export class ExampleComponent {
  readonly x = 1;
  public readonly y = 2;
  private readonly z = 3;
  protected readonly w = 4;
  readonly #secret = 42;
  static readonly a = 1;
  readonly ['foo'] = 1;
  @Input() readonly i = 8;
  readonly h: number;
}
```

Con `ignorePrivateProperties: true`, las propiedades privadas pueden seguir siendo modificables:

```ts
@Component({
  selector: 'app-example',
  template: '<div>example</div>',
})
export class ExampleComponent {
  private privateProp = 1; // sin error
  #secretProp = 2; // sin error
  public readonly publicProp = 3;
}
```

## Cuándo habilitar la regla

Haga que esta regla se active cuando las propiedades del componente deben exponer referencias estables, y cuando el estado puede ser modificado mediante señales o un ViewModel.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/component-property-use-readonly.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/component-property-use-readonly.ts)
