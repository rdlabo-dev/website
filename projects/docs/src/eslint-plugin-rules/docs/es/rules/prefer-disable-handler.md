---
title: "prefer-disable-handler"
sourceRevision: "110a1351c225fb78a521e4d92a58877b800abc4a56f5a417c204369e3f96dfa7"
---
# @rdlabo/rules/prefer-disable-handler

> Se requiere que se utilice un método de envoltorio (por defecto: disableHandler($event, work)) en los enlaces de elementos/eventos configurados, a fin de evitar que se produzcan dobles pulsaciones mientras se ejecuta el trabajo asincrónico.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Cuando un usuario toca un botón que activa una tarea asincrónica, el control debe quedar desactivado hasta que la tarea se complete. De lo contrario, un segundo toque podría activar nuevamente la acción. Esta regla asegura que se siga la sintaxis de llamada al “wrapper” para las asociaciones configuradas con `(event)`. La implementación del “wrapper” es responsable de desactivar la interfaz de usuario y de manejar correctamente el valor de la tarea.

## Detalles de la regla

La regla se aplica a los templates de Angular. Para cada `BoundEvent` que coincida con un destino configurado, la expresión del controlador debe ser una llamada a un método de envoltorio que contenga al menos dos argumentos.

1. El parámetro del evento (por defecto, `$event`).
2. Una expresión que describe el trabajo y se pasa al envoltorio.

Por ejemplo, `(click)="vm.disableHandler($event, vm.save())"` es válido. La regla señala `(click)="vm.save()"`. No examina el tipo del segundo argumento ni comprueba si devuelve una Promise.

La regla también permite llamar a métodos de eventos sin ningún tipo de protección, como `$event.stopPropagation()` y `$event.preventDefault()` (estos métodos pueden configurarse utilizando `allowEventMethods`).

De forma predeterminada, la regla comprueba:

- `click` en `<ion-button>` y `<button>`
- `submit` en cualquier elemento

Se omiten los archivos `.spec.html`.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/prefer-disable-handler": [
      "error",
      {
        "method": "disableHandler",
        "eventParam": "$event",
        "targets": [{ "events": ["click"], "elements": ["ion-button", "button"] }, { "events": ["submit"] }],
        "allowEventMethods": ["stopPropagation", "preventDefault"]
      }
    ]
  }
}
```

### `method`

- Tipo: `string`
- Valor predeterminado: `"disableHandler"`

Nombre del método envoltorio que debe aparecer en la expresión del controlador.

### `eventParam`

- Tipo: `string`
- Valor predeterminado: `"$event"`

Primer argumento que debe pasarse al método envoltorio.

### `targets`

- Tipo: `Target[]`
- Valor predeterminado: `[{ events: ['click'], elements: ['ion-button', 'button'] }, { events: ['submit'] }]`

Cada objetivo especifica qué eventos y elementos requieren el uso del “wrapper”. `elements` es opcional; cuando se omite, la regla se aplica a cualquier elemento relacionado con esos eventos.

### `allowEventMethods`

- Tipo: `string[]`
- Valor predeterminado: `["stopPropagation", "preventDefault"]`

Los métodos de evento que son permitidos, sin el uso del wrapper. Por ejemplo, `(click)="$event.stopPropagation()"` es válido.

## Ejemplos

### Incorrecto

```html
<ion-button (click)="vm.save()">Save</ion-button>
```

```html
<form (submit)="vm.save()"></form>
```

```html
<ion-button (click)="vm.disableHandler(vm.save())">missing $event</ion-button>
```

### Correcto

```html
<ion-button (click)="vm.disableHandler($event, vm.save())">Save</ion-button>
```

```html
<form (submit)="vm.disableHandler($event, vm.save())">
  <ion-button type="submit">Save</ion-button>
</form>
```

```html
<ion-button (click)="$event.stopPropagation()"></ion-button>
```

### Configuración personalizada

```html
<ion-input (ionComplete)="vm.disableHandler($event, vm.join())"></ion-input>
```

```json
{
  "rules": {
    "@rdlabo/rules/prefer-disable-handler": [
      "error",
      {
        "targets": [{ "events": ["ionComplete"], "elements": ["ion-input"] }]
      }
    ]
  }
}
```

## Cuándo habilitar la regla

Habilita esta regla en proyectos Ionic/Angular, donde las acciones del usuario activan operaciones asincrónicas, como llamadas a API, navegación o presentaciones en modal. Esta regla se combina con [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher) y [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element), para mantener la lógica relacionada con las ventanas emergentes centralizada.

## Consulta también

- [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)
- [`@rdlabo/rules/deny-element`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/deny-element)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/prefer-disable-handler.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/prefer-disable-handler.ts)
