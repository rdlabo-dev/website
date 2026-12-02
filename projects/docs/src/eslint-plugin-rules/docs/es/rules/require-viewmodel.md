---
title: "require-viewmodel"
sourceRevision: "b3f3ff36f90d424011ed70385a6400a325d335fbc8bf42f72cdd44c49941b6f6"
---
# @rdlabo/rules/require-viewmodel

> Se debe implementar la componente `new ViewModel(this)`. También, se debe utilizar la herencia `ViewModelStore<ComponentType, Keys>`. Además, se debe evitar el uso de las API de la vista dentro del ViewModel.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Esta regla impone el patrón de arquitectura ViewModel. Una componente Angular debe tener un ViewModel inicializado con `new ViewModel(this)`. La regla exige que haya al menos una propiedad que coincida con el ViewModel; no rechaza la existencia de instancias adicionales de ViewModel. El ViewModel debe extender a `ViewModelStore<ComponentType>`. Además, no se debe declarar nuevamente el atributo `host`, ni se deben incluir API específicos para la vista, como `viewChild`, `effect`, `computed` o `afterNextRender`.

## Detalles de la regla

La regla realiza tres comprobaciones:

### 1. El componente debe tener su propio ViewModel

La clase `@Component` debe contener una propiedad inicializada con `new ViewModel(this)`. El primer argumento en la llamada al constructor debe ser `this`.

### 2. El ViewModel debe extender `ViewModelStore<ComponentType>`

La clase llamada `ViewModel` (o la clase `viewModelClassName` configurada) debe extender a `ViewModelStore<...>`. También puede extender a algún tipo base cuyo nombre termine en `ViewModel` o sea `ModelSearch`. El primer argumento genérico debe ser el tipo de componente anfitrión. Los valores genéricos intermedios se resuelven automáticamente.

- Si se utiliza `ViewModelStore<ExamplePage, 'model' | 'form'>`, se permiten los segundos y siguientes argumentos de tipo.
- Se han reportado más de dos tipos de argumentos al extender directamente a `ViewModelStore`.
- El tipo del host debe coincidir con el componente propietario del ViewModel.

### 3. El ViewModel debe estar libre de API de vista

La clase ViewModel no puede llamar a las siguientes API:

`viewChild`, `viewChildren`, `contentChild`, `contentChildren`, `effect`, `computed`, `afterNextRender`, `afterEveryRender`, `afterRenderEffect`.

Esta lista puede personalizarse utilizando la opción `bannedApis`. La regla reconoce las llamadas directas, como `viewChild()`, así como las variantes del tipo `.required()`, como `viewChild.required()`. No se resuelven las llamadas que comienzan con un prefijo de espacio de nombres.

## Ejemplos

### Incorrecto

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly title = 'x'; // falta el ViewModel
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(); // falta `this`
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends StoreModel {} // clase base incorrecta
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends ViewModelStore<ExamplePage> {
  readonly el = viewChild('host'); // API de vista en el ViewModel
}
```

### Correcto

```ts
import { Component, computed, effect, viewChild } from '@angular/core';

@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
  readonly title = computed(() => this.vm.label());
  readonly el = viewChild('host');

  constructor() {
    effect(() => this.vm.label());
  }
}

class ViewModel extends ViewModelStore<ExamplePage> {
  readonly label = signal('hello');
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends ViewModelStore<ExamplePage, 'inventoryModel'> {
  readonly inventoryModel = signal<Inventory | null>(null);
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class FoodsPage {
  readonly vm = new ViewModel(this);
}

class ViewModel extends MainViewModel<FoodsPage> {}
```

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/require-viewmodel": [
      "error",
      {
        "viewModelClassName": "ViewModel",
        "viewModelStoreClassName": "ViewModelStore",
        "bannedApis": [
          "viewChild",
          "viewChildren",
          "contentChild",
          "contentChildren",
          "effect",
          "computed",
          "afterNextRender",
          "afterEveryRender",
          "afterRenderEffect"
        ]
      }
    ]
  }
}
```

### `viewModelClassName`

- Tipo: `string`
- Valor predeterminado: `"ViewModel"`

Nombre de la clase que busca la regla en el componente. Usa esta opción cuando el proyecto siga otra convención de nombres, por ejemplo `PageState`.

### `viewModelStoreClassName`

- Tipo: `string`
- Valor predeterminado: `"ViewModelStore"`

El nombre de la clase base que ViewModel debe extender, o bien, una clase base intermedia cuyo nombre termina en `ViewModel`.

### `bannedApis`

- Tipo: `string[]`
- Valor predeterminado: la lista anterior

Las API que no están permitidas dentro del ViewModel. La regla detecta las llamadas directas y el uso de `.required(...)`. Las llamadas que comienzan con el prefijo de espacio de nombres no se resuelven.

## Cuándo habilitar la regla

Haga que esta regla se active cuando un proyecto utiliza el patrón ViewModel, con `@rdlabo/ionic-angular-kit` o una arquitectura similar. Esta regla se combina con [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal), para que el estado del componente sea de solo lectura, mientras que el estado del ViewModel pueda ser modificado.

## Consulta también

- [`@rdlabo/rules/no-component-writable-signal`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-writable-signal)
- [`@rdlabo/rules/no-component-method-except-lifecycle`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-component-method-except-lifecycle)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/require-viewmodel.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/require-viewmodel.ts)
