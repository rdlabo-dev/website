---
title: "ionic-list-structure"
sourceRevision: "39d275048a99df10f9e12c55c650bfd7b3bbb66b878298a3836a5074ac26066b"
---
# @rdlabo/rules/ionic-list-structure

> Impide filas de Ionic que solo contengan una nota y cabeceras de lista situadas después de los elementos.
>
> - ⭐️ Esta regla está incluida en la configuración básica [`rdlabo.configs.recommended`](https://docs.rdlabo.dev/projects/eslint-plugin-rules/docs/configuration).

## Detalles de la regla

Esta regla señala dos errores estructurales en las plantillas de Angular:

- Un `ion-item` cuyo único elemento hijo es un `ion-note` (sin tener en cuenta el espacio en blanco ni los comentarios). El texto explicativo debe estar fuera del elemento en cuestión y del grupo al que pertenece. Además, no debe tener el fondo de la fila ni ningún espacio entre los elementos.
- Un `ion-list-header`, precedido por un `ion-item` o `ion-item-group`, se encuentra dentro de la misma `ion-list`. Cierre la lista anterior y cree una nueva lista para la siguiente sección.

La verificación del encabezado realiza un análisis de los “wrappers” y de los bloques de control de Angular. Las listas anidadas tienen un seguimiento independiente de sus elementos. Se verifica el orden de los elementos en la fuente, incluyendo aquellos que están condicionales. No se evalúan las condiciones que se aplican durante el tiempo de ejecución. La verificación de las notas se realiza únicamente en los elementos directos. Las notas que se encuentran junto a etiquetas, valores o controles siguen siendo válidas.

El diagnóstico explica el problema de diseño y la estructura pretendida. No se proporcionan soluciones o sugerencias automáticas, ya que la elección de los límites de la lista y el movimiento del contenido proyectado requieren el contexto de la aplicación en cuestión.

### Incorrecto

```html
<ion-list>
  <ion-item-group>
    <ion-item><ion-note>Request bookings require approval.</ion-note></ion-item>
  </ion-item-group>
  <ion-list-header>Another section</ion-list-header>
</ion-list>
```

### Correcto

```html
<ion-list>
  <ion-item-group>
    <ion-item><ion-label>Booking method</ion-label><ion-note slot="end">Request</ion-note></ion-item>
  </ion-item-group>
  <ion-note>Request bookings require approval.</ion-note>
</ion-list>
<ion-list>
  <ion-list-header>Another section</ion-list-header>
  <ion-item-group>
    <ion-item>Another setting</ion-item>
  </ion-item-group>
</ion-list>
```

## Implementación

- [Código fuente de la regla](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/src/rules/ionic-list-structure.ts)
- [Código fuente de la prueba](https://github.com/rdlabo-dev/eslint-plugin-rules/blob/v22.1.2/tests/rules/ionic-list-structure.ts)
