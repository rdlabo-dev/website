---
title: "no-component-writable-signal"
sourceRevision: "2357b493290fdb744be853e0c02e37b0396b5ef743513ffb685fdeaf737cccc7"
---
# @rdlabo/rules/no-component-writable-signal

> Mantén el estado modificable del componente en el ViewModel, salvo los modelos que se pasen a `form()` de Signal Forms de Angular.

Esta regla establece un límite claro entre los componentes de Angular y los ViewModels. Los componentes deben exponer un estado derivado de solo lectura a las plantillas; el estado que puede ser modificado debe residir en un ViewModel, de modo que los cambios sean centralizados y fáciles de probar. El único estado que puede ser modificado en un componente es aquel que se pasa directamente a la función `form()` de Signal Forms, como su modelo.

## Detalles de la regla

Esta regla analiza las clases decoradas con `@Component` y reporta las propiedades de dichas clases que se inicializan mediante `signal()` o `linkedSignal()` de `@angular/core`. Sin embargo, si la misma propiedad se pasa como primer argumento a `form()` desde `@angular/forms/signals`, esta regla no se aplica.

- `computed()` y `effect()` siguen siendo responsabilidad del componente y no se señalan.
- Se omiten las clases que no sean componentes.
- Se reconocen las importaciones con alias y de espacio de nombres desde `@angular/core` y `@angular/forms/signals`.
- Se ignoran las utilidades locales homónimas porque la regla verifica el origen de las importaciones.

La excepción de Signal Forms solo reconoce el inicializador de propiedades de un componente, como `readonly pageForm = form(this.model)`. Al pasar el señal a la función `form()`, dentro de una método, no se genera ninguna excepción. Por lo tanto, la propiedad del señal que puede ser modificada sigue siendo reportada.

## Ejemplos

### Incorrecto

```ts
import { Component, signal } from '@angular/core';

@Component({ template: '' })
class Page {
  readonly isLoading = signal(false); // la regla lo señala: muévelo al ViewModel
}
```

```ts
import { Component, signal } from '@angular/core';
import { form } from '@angular/forms/signals';

@Component({ template: '' })
class Page {
  readonly model = signal({ name: '' });
  readonly loading = signal(false); // la regla lo señala
  readonly pageForm = form(this.model);
}
```

### Correcto

```ts
import { Component, computed } from '@angular/core';
import { form } from '@angular/forms/signals';
import { PageViewModel } from './page.viewmodel';

@Component({ template: '' })
class Page {
  private readonly vm = new PageViewModel(this);
  readonly isLoading = this.vm.isLoading; // vista de solo lectura del estado del ViewModel
  readonly model = this.vm.model;
  readonly pageForm = form(this.model);
  readonly title = computed(() => this.model().name);
}
```

```ts
import { Component, signal as writable } from '@angular/core';
import { form as signalForm } from '@angular/forms/signals';

@Component({ template: '' })
class Page {
  readonly data = writable({ name: '' });
  readonly pageForm = signalForm(this.data); // data es el modelo de Signal Forms
}
```

## Opciones

Esta regla no tiene opciones.

## Cuándo habilitar la regla

Haga que esta regla se active cuando un proyecto utiliza el patrón ViewModel, junto con `@rdlabo/rules/require-viewmodel`. Esto asegura que las propiedades de los componentes sean vistas de solo lectura, lo que evita que los componentes modifiquen directamente el estado.

## Consulta también

- [`@rdlabo/rules/require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)
- [`@rdlabo/rules/no-reactive-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-reactive-forms)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-component-writable-signal.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-component-writable-signal.ts)
