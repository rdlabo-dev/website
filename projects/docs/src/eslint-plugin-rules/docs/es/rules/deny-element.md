---
title: "deny-element"
sourceRevision: "40a87083505a6d5b25dee74eaa03af25c46114e26f2d1c9a6ae4a7bfd32b0ac3"
---
# @rdlabo/rules/deny-element

> Este plugin prohíbe el uso de determinadas etiquetas HTML.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

Esta regla evita que se utilicen elementos específicos en las plantillas de Angular. Se utiliza comúnmente para prohibir el uso de componentes de tipo “inline overlay”, como `<ion-modal>`, `<ion-popover>`, `<ion-toast>`, `<ion-alert>`, `<ion-loading>`, `<ion-picker>` y `<ion-action-sheet>`. Estos componentes deberían ser presentados a través de métodos de lanzamiento o servicios dedicados, en lugar de ser declarados directamente en la plantilla.

## Detalles de la regla

La regla analiza los archivos de plantilla `.html` y señala los elementos cuyo nombre de etiqueta figura en la lista `elements`. Recorre el árbol de sintaxis abstracta (AST) de la plantilla, incluidas las construcciones de control de flujo de Angular como `@if`, `@for`, `@else` y las ramas anidadas `then` / `else`.

- Los archivos `.spec.html` se excluyen para evitar afectar a las pruebas.
- Sin una opción explícita, la regla utiliza la lista de elementos de superposición de tipo Ionic que viene por defecto. Cuando se proporciona un objeto de opción, su esquema requiere un array llamado `elements`.

## Opciones

```json
{
  "rules": {
    "@rdlabo/rules/deny-element": [
      "error",
      {
        "elements": ["ion-modal", "ion-popover", "ion-toast", "ion-alert", "ion-loading", "ion-picker", "ion-action-sheet"]
      }
    ]
  }
}
```

### `elements`

- Tipo: `string[]`
- Por defecto: `ion-modal`, `ion-popover`, `ion-toast`, `ion-alert`, `ion-loading`, `ion-picker`, `ion-action-sheet`

Array con los nombres de las etiquetas que se prohíben. La regla los compara con los nodos de tipo `Element` del AST de la plantilla de Angular. Así detecta los elementos aunque estén dentro de ramas de control de flujo.

## Ejemplos

### Incorrecto

```html
<ion-modal></ion-modal>

<div>
  <ion-toast></ion-toast>
  <ion-alert></ion-alert>
</div>
```

```html
@if (showModal) {
<ion-modal>Modal content</ion-modal>
}
```

### Correcto

```html
<ion-button (click)="presentModal()">Open</ion-button>
```

```html
@for (item of items; track item.id) {
<ion-card>
  <ion-card-header>{{ item.name }}</ion-card-header>
</ion-card>
}
```

## Cuándo habilitar la regla

Haga que esta regla se active en los proyectos que utilizan el patrón de lanzador para las ventanas emergentes. Esta regla se combina con [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher) y [`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler), para mantener la lógica relacionada con las ventanas emergentes fuera del plantilla.

## Consulta también

- [`@rdlabo/rules/prefer-modal-launcher`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-modal-launcher)
- [`@rdlabo/rules/prefer-disable-handler`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/rules/prefer-disable-handler)

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/deny-element.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/deny-element.ts)
