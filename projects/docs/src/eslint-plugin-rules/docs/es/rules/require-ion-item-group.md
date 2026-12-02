---
title: "require-ion-item-group"
sourceRevision: "18a3bb6bc91a7ae9b021dbc841cfef9a1b670d7a548f4ef1b679e0b829688ddd"
---
# @rdlabo/rules/require-ion-item-group

> Se requiere que los elementos de tipo “ion-item” en un listado de tipo “ion-list” estén enmarcados por un grupo de elementos de tipo “ion-item” que sea compatible con Ionic.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).
> - La opción `--fix` en la [linda de comandos](https://eslint.org/docs/user-guide/command-line-interface#fixing-problems) puede solucionar automáticamente algunos de los problemas reportados por esta regla.

En Ionic, con iOS 26 y Material Design 3, se espera que los elementos de la lista estén organizados mediante la comprensión de la estructura de los grupos. Esta regla evita que los elementos `ion-item` se muestren directamente debajo de `ion-list`.

## Detalles de la regla

Un `ion-item` dentro de una `ion-list` debe tener un grupo asociado entre sí y el listado que lo rodea. Las estructuras comunes incluyen:

- `ion-list > ion-item-group > ion-item`
- `ion-list > ion-reorder-group > ion-item`
- `ion-list > ion-accordion-group > ion-accordion > ion-item`
- `ion-list > ion-radio-group > ion-item`

La comprobación estructural atraviesa los bloques de control de flujo de Angular, como `@if`, `@for`, `@empty`, `@switch` y `@defer`, porque no renderizan ningún elemento. Lo mismo ocurre con `ng-container` y `ng-template`. Se permiten contenedores que sí renderizan un elemento y grupos anidados. Por ejemplo, `ion-list > ion-item-group > ion-accordion-group > ion-accordion > ion-item` es válido. La regla detecta grupos ausentes sin exigir una profundidad de anidamiento concreta. El grupo de una lista exterior no satisface el requisito para los elementos de un `ion-list` anidado.

La regla solo verifica los elementos `ion-item` que están dentro de una `ion-list`. Los elementos `ion-item` que se encuentran fuera de una lista no son reportados, y los archivos de tipo `.spec.html` son ignorados.

## Ejemplos

### Incorrecto

```html
<ion-list>
  <ion-item>Direct item</ion-item>
</ion-list>
```

<!-- prettier-ignore -->
```html
<ion-list>
  @for (item of items; track item.id) {
    <ion-item>{{ item.name }}</ion-item>
  }
</ion-list>
```

### Correcto

<!-- prettier-ignore -->
```html
<ion-list>
  <ion-item-group>
    @for (item of items; track item.id) {
      <ion-item>{{ item.name }}</ion-item>
    }
  </ion-item-group>
</ion-list>
```

```html
<ion-list>
  <ion-radio-group>
    <ion-item>First choice</ion-item>
    <ion-item>Second choice</ion-item>
  </ion-radio-group>
</ion-list>
```

## Opciones

Esta regla no tiene opciones.

## Correcciones automáticas

Cuando una lista contiene únicamente elementos `ion-item` no agrupados, ya sea a través de bloques de control transparente de Angular o de `ng-container`, se puede utilizar un `ion-item-group` para envolver todo el contenido de la lista en un solo elemento.

La solución automática está disponible cuando el mismo plantilla ya utiliza `ion-item-group`. Esto indica que el componente independiente `IonItemGroup` está disponible para la plantilla. De lo contrario, el sistema ofrece una sugerencia al editor, quien también le recuerda que deba agregar `IonItemGroup` a las importaciones de componentes, si es necesario.

No se ofrecen ninguna solución ni sugerencias cuando la lista contiene contenido agrupado y no agrupado al mismo tiempo. También, cuando la lista contiene otro contenido renderizado, una definición de `ng-template` reutilizable, una lista anidada, un elemento renderizado intermedio, o cuando utiliza una estructura de acordeón inválida. En estos casos, no se puede determinar con seguridad el límite entre los grupos.

## Cuándo habilitar la regla

Activa esta regla en aplicaciones de Ionic Angular que usen los diseños de listas de iOS 26 y Material Design 3. Está incluida en la configuración recomendada y no tiene efecto si la plantilla no contiene ningún `ion-item` dentro de `ion-list`.

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/require-ion-item-group.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/require-ion-item-group.ts)
