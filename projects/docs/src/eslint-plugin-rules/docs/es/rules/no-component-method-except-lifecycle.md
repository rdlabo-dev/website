---
title: "no-component-method-except-lifecycle"
sourceRevision: "91dfbf9d247faa8bc6876225074b25038093474901c019dac8012a7a7c7001cb"
---
# @rdlabo/rules/no-component-method-except-lifecycle

> No se permiten métodos que no pertenezcan al ciclo de vida en `@Component`. Los métodos permitidos dentro del ciclo de vida provienen de `implements` (las propiedades sí son permitidas).
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Esta regla limita las responsabilidades del componente a los hooks del ciclo de vida, los controladores que delegan los eventos y las propiedades de vista de solo lectura. La lógica de negocio debe residir en un ViewModel accesible desde la propiedad `vm` del componente.

## Detalles de la regla

La regla comprueba los métodos de clases decoradas con `@Component`:

- Se omiten `constructor`, los getters y los setters.
- Se permiten métodos cuyos nombres coinciden con los nombres de las interfaces de ciclo de vida declaradas en `implements`. Por ejemplo, `ngOnInit` cuando `OnInit` está implementado, o `ionViewWillEnter` cuando `ViewWillEnter` está implementado.
- Se permiten los métodos de `additionalAllowedMethods`.
- Se señalan las demás definiciones de métodos.

La regla también informa sobre los métodos del ciclo de vida que se utilizan sin que la interfaz correspondiente esté implementada. Por ejemplo, se reporta un método `ionViewWillEnter` que no está implementado con `implements ViewWillEnter`.

## Interfaces de ciclo de vida compatibles

| Interfaz             | Método                  |
| --------------------- | ----------------------- |
| `OnChanges`           | `ngOnChanges`           |
| `OnInit`              | `ngOnInit`              |
| `DoCheck`             | `ngDoCheck`             |
| `AfterContentInit`    | `ngAfterContentInit`    |
| `AfterContentChecked` | `ngAfterContentChecked` |
| `AfterViewInit`       | `ngAfterViewInit`       |
| `AfterViewChecked`    | `ngAfterViewChecked`    |
| `OnDestroy`           | `ngOnDestroy`           |
| `ViewWillEnter`       | `ionViewWillEnter`      |
| `ViewDidEnter`        | `ionViewDidEnter`       |
| `ViewWillLeave`       | `ionViewWillLeave`      |
| `ViewDidLeave`        | `ionViewDidLeave`       |
| `ViewWillUnload`      | `ionViewWillUnload`     |

## Ejemplos

### Incorrecto

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  open() {
    launchOtherPage(this.helper, {});
  }

  reload() {
    this.vm.reload$.next();
  }
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage {
  ionViewWillEnter() {} // falta implements ViewWillEnter
}
```

### Correcto

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage implements ViewWillEnter, ViewWillLeave, OnDestroy {
  readonly vm = new ViewModel(this);
  readonly open = () => launchOtherPage(this.helper, {});

  ionViewWillEnter() {
    this.vm.reload$.next();
  }

  ionViewWillLeave() {}
  ngOnDestroy() {}
}
```

```ts
@Component({ selector: 'app-example', template: '' })
export class ExamplePage implements ViewWillEnter {
  ionViewWillEnter() {}

  trackById(_index: number, item: { id: number }) {
    return item.id;
  }

  customHook() {}
}
```

```json
{
  "rules": {
    "@rdlabo/rules/no-component-method-except-lifecycle": [
      "error",
      {
        "additionalAllowedMethods": ["trackById", "customHook"]
      }
    ]
  }
}
```

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/no-component-method-except-lifecycle": [
      "error",
      {
        "additionalAllowedMethods": []
      }
    ]
  }
}
```

### `additionalAllowedMethods`

- Tipo: `string[]`
- Valor predeterminado: `[]`

Los nombres de métodos que están permitidos, además de los métodos relacionados con el ciclo de vida. Se utiliza este método para los métodos auxiliares, como `trackById`, que forman parte del contrato de plantilla del componente.

## Cuándo habilitar la regla

Haga que esta regla se active cuando un proyecto desee que los componentes se mantengan simples, y que la lógica se envíe a los ViewModels. Esta regla se combina con el módulo [`@rdlabo/rules/require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel).

## Consulta también

- [`@rdlabo/rules/require-viewmodel`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/require-viewmodel)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-component-method-except-lifecycle.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-component-method-except-lifecycle.ts)
