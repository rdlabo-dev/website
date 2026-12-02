---
title: "no-template-driven-forms"
sourceRevision: "abb77ebca3a1286919d1ef732c5d8ad5ad9dc11a5cbaf77813448cf0be0354c2"
---
# @rdlabo/rules/no-template-driven-forms

> Prohíbe los formularios basados en plantillas salvo los enlaces `ngModel` en elementos expresamente permitidos.

Esta regla restringe las formas basadas en plantillas en los templates de Angular. `ngForm` y `ngModelGroup` siempre son rechazados, ya que llevan un estado de la forma que puede cambiar dentro del template. `ngModel`, también es rechazado, a menos que se coloque en un elemento que esté explícitamente permitido para la asociación con una vista Ionic, y esa asociación no sea adecuada para Signal Forms.

Un elemento permitido es, en realidad, una excepción a las reglas de interoperabilidad. No se trata, por tanto, de una recomendación para utilizar formularios basados en plantillas. Los formularios de envío deben utilizar Signal Forms, incluso cuando contengan elementos permitidos.

## Detalles de la regla

La regla se aplica a las plantillas de Angular y comprueba tres patrones:

1. **Uso de `ngModel` en un elemento que no figura en `allowedElements`**. La regla señala `ngModel`, `[(ngModel)]` y `[ngModel]` en elementos cuyo nombre de etiqueta no figura en la lista de permitidos. No se examina una salida `(ngModelChange)` independiente.

2. **Atributo `ngModelGroup`**. La regla señala cualquier atributo `ngModelGroup` en cualquier elemento.

3. **Referencia o directiva `ngForm`**. La regla señala `<form #form="ngForm">` y `<div ngForm>`.

La regla comprueba el AST de la plantilla y no requiere información de tipos.

## Ejemplos

### Incorrecto

```html
<!-- ngModel en un campo de entrada normal -->
<input [(ngModel)]="name" />

<!-- referencia ngForm -->
<form #form="ngForm"></form>

<!-- directiva ngModelGroup -->
<div ngModelGroup="address"></div>
```

### Correcto

```html
<!-- enlace de campo de Signal Forms -->
<input [formField]="userForm.name" />

<!-- se permite ngModel en ion-searchbar para vincular un valor de la vista -->
<ion-searchbar [(ngModel)]="query"></ion-searchbar>
```

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/no-template-driven-forms": [
      "error",
      {
        "allowedElements": ["ion-searchbar", "ion-segment", "ion-radio-group", "ion-select", "ion-range", "ion-toggle", "ion-checkbox", "ion-input-otp"]
      }
    ]
  }
}
```

### `allowedElements`

- Tipo: `string[]`
- Valor predeterminado: `[]`

Los nombres de los elementos que están permitidos para utilizar `ngModel`. Esto se refiere a los componentes de Ionic que exponen un valor a través de `ngModel`, como por ejemplo `ion-searchbar` o `ion-toggle`. Incluso cuando un elemento está permitido, `ngModelGroup` y `ngForm` siguen siendo reportados.

## Cuándo habilitar la regla

Haga que esta regla se active cuando un proyecto se está migrando a Angular Signal Forms, pero aún se necesitan conexiones limitadas de tipo `ngModel` para ciertos componentes de la vista de Ionic. Deje de activarla solo cuando el proyecto ya haya adoptado completamente las formas reactivas y no tenga intención de utilizar Angular Signal Forms.

## Consulta también

- [`@rdlabo/rules/no-reactive-forms`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/no-reactive-forms)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/no-template-driven-forms.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/no-template-driven-forms.ts)
