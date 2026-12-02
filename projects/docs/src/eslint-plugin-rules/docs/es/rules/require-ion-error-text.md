---
title: "require-ion-error-text"
sourceRevision: "d2ec141ec0ea6921ec7f21f54f463ad29d2564658baf246850fb874925685051"
---
# @rdlabo/rules/require-ion-error-text

> Exige que los controles con validación de Ionic proporcionen una fuente para errorText.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Se requiere que los controladores de tipo Ionic participen en la validación de formularios Angular Signal Forms, para que puedan tener una fuente de información para el campo `errorText`.

## Detalles de la regla

La regla comprueba los siguientes controles de Ionic en las plantillas de Angular:

- `ion-input`
- `ion-textarea`
- `ion-select`
- `ion-checkbox`
- `ion-radio-group`
- `ion-toggle`

Por defecto, un control compatible solo se activa cuando se vincula con Angular Signal Forms, utilizando el parámetro `[formField]`. Debe utilizar uno de los siguientes orígenes de texto de error:

- Un atributo `errorText` estático con contenido
- A property-bound `[errorText]`
- `KitIonicFormField` cuando está habilitada la opción `formFieldProvidesErrorText`

No se admite `[attr.errorText]` porque Ionic expone `errorText` como propiedad del componente. También se rechazan los valores estáticos vacíos o compuestos solo por espacios en blanco. Se omiten los archivos `.spec.html`.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/require-ion-error-text": [
      "error",
      {
        "formFieldProvidesErrorText": true,
        "checkAll": false,
        "ignoreReadonly": false
      }
    ]
  }
}
```

### `formFieldProvidesErrorText`

- Tipo: `boolean`
- Valor predeterminado: `false`

Cuando esta opción es `true`, un control compatible con `[formField]` puede omitir `errorText`, ya que `KitIonicFormField` se encarga de proporcionarlo. Active esta opción solo después de que cada componente independiente importe `KitIonicFormField`, y después de que la aplicación instale `provideKitIonicSignalForms()`.

Esta opción indica que el adaptador está instalado. La regla no verifica las importaciones de componentes ni los proveedores de aplicaciones. Un `errorText` nulo sigue siendo considerado como un error, en lugar de que se recurra al adaptador.

### `checkAll`

- Tipo: `boolean`
- Valor predeterminado: `false`

Cuando se especifica `true`, la regla también verifica los controles compatibles, pero sin el uso de `[formField]`. Esto se considera un procedimiento de selección voluntaria, ya que los campos de búsqueda, los controles de configuración y otros elementos similares no necesariamente participan en el proceso de validación.

### `ignoreReadonly`

- Tipo: `boolean`
- Valor predeterminado: `false`

Cuando tanto `checkAll` como `ignoreReadonly` son `true`, los elementos `ion-input` y `ion-textarea` que tienen el atribut `readonly` se ignoran. La asociación dinámica `[readonly]` sigue activa, ya que es posible que el elemento pueda volver a ser editable en tiempo de ejecución.

## Ejemplos

### Incorrecto

```html
<ion-input [formField]="fields.name"></ion-input>
```

```html
<ion-textarea [formField]="fields.description" errorText="   "></ion-textarea>
```

```html
<ion-select [formField]="fields.category" [attr.errorText]="categoryError"></ion-select>
```

Con `checkAll: true`, un control que está soportado, pero que no tiene el atributo `[formField]`, también requiere una fuente de texto de error.

```html
<ion-toggle></ion-toggle>
```

### Correcto

```html
<ion-input [formField]="fields.name" errorText="Name is required."></ion-input>
```

```html
<ion-textarea [formField]="fields.description" [errorText]="descriptionError()"></ion-textarea>
```

Con `formFieldProvidesErrorText: true` y el adaptador del kit instalado:

```html
<ion-select [formField]="fields.category"></ion-select>
```

Con `checkAll: true` e `ignoreReadonly: true`:

```html
<ion-input readonly></ion-input>
```

Los controles incompatibles, como `ion-searchbar`, quedan fuera del alcance de la regla:

```html
<ion-searchbar [formField]="fields.query"></ion-searchbar>
```

## Cuándo habilitar la regla

Haga que esta regla esté activa en las aplicaciones Ionic Angular que utilizan la API `errorText` de Ionic para proporcionar información de validación. El ámbito predeterminado es adecuado para las aplicaciones de Angular Signal Forms, ya que permite verificar los controles vinculados a la validación, sin que se muestren mensajes de error en los controles que no están relacionados con la validación.

Use `formFieldProvidesErrorText` cuando la aplicación delega los mensajes de validación genéricos a `@rdlabo/ionic-angular-kit`. Utilice `checkAll` solo cuando la aplicación requiera que cada control Ionic admitido declare una fuente de texto de error.

La regla solo informa sobre el proceso de validación de las aplicaciones, y no realiza ningún ajuste automático en la configuración del adaptador.

## Consulta también

- [Integración de `@rdlabo/ionic-angular-kit` con Signal Forms](https://docs.rdlabo.dev/projects/ionic-angular-kit/docs/forms)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/require-ion-error-text.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/require-ion-error-text.ts)
