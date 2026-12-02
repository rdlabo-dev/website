---
title: "Primeros pasos"
sourceRevision: "bf76807958489fc2814887796606cf9f043ec69331351cfa7d64884ea3e528cd"
---
# @rdlabo/ngx-cdk-scroll-strategies

> Desplazamiento virtual de Angular CDK con elementos de altura variable o dinámica.

`@rdlabo/ngx-cdk-scroll-strategies` es una estrategia de desplazamiento virtual de Angular CDK, diseñada para listas en las que las alturas de los elementos varían. Permite indicar el tamaño exacto en píxeles de cada elemento, en lugar de utilizar un único valor fijo como `[itemSize]` para toda la lista.

Se debe utilizar `[itemDynamicSizes]` cuando las alturas de los elementos son conocidas o pueden medirse. A diferencia de la estrategia `[autosize]` experimental, esta biblioteca no estima las dimensiones de los elementos que no se han medido. Funciona con `@angular/cdk/scrolling` y no depende de Ionic.

## Instalación

```bash
npm install @rdlabo/ngx-cdk-scroll-strategies
```

Luego, siga las instrucciones de [Uso Sencillo](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple) para obtener un diseño completo con las alturas conocidas de cada elemento.

Cada elemento de datos debe tener una entrada correspondiente en el campo `itemDynamicSizes`, y esta entrada debe estar en el mismo orden. Cada `itemSize` debe ser un número finito, mayor que cero. Si Angular actualiza los signals de los datos y de los tamaños en turnos distintos, la estrategia mantiene la geometría completa hasta que las longitudes coincidan; nunca se estiman las alturas desconocidas.

## Cuándo utilizar esta estrategia

Utilice esta biblioteca cuando:

- Los elementos o filas de la lista tienen alturas diferentes.
- Las alturas de los elementos dinámicos pueden calcularse a partir de los datos disponibles, o pueden medirse directamente en los componentes que se han renderizado.
- Las funciones `scrollToIndex` y las posiciones de desplazamiento deben utilizar una geometría que permita el manejo de alturas variables.
- La interfaz de chat necesita un sistema de desplazamiento virtual inverso.

Si la altura de un elemento no se conoce de antemano, se debe medirla y se debe presentar el resultado tal como se indica en [Uso avanzado](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/advanced). Esta no es una estrategia que descubre automáticamente todas las alturas desconocidas de los elementos DOM.

Esta biblioteca se basa, en gran medida, en [desplazamiento virtual del contenido con altura variable, utilizando Angular](https://dev.to/georgii/virtual-scrolling-of-content-with-variable-height-with-angular-3a52).

## Elige según el comportamiento de desplazamiento

| Objetivo | Guía |
| --- | --- |
| Indique la altura de cada elemento. | [Uso básico](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple) |
| Medir los componentes de los artículos. | [Uso avanzado](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/advanced) |
| Desplazamiento en estilo chat inverso | [Desplazamiento inverso](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/reverse) |

<!-- rdlabo-docs-omit -->
**Documentación completa:** [https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies)
<!-- /rdlabo-docs-omit -->
