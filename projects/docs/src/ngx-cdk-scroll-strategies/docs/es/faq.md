---
title: "FAQ"
sourceRevision: "4325f749560a0e1bd0048508f9fd931bdcfd01139efe772d0e2731e1629b0dba"
---
### ¿Admite el desplazamiento virtual de Angular CDK elementos de altura variable o dinámica?

La estrategia estándar `[itemSize]` asume que cada elemento tiene el mismo tamaño fijo. Utilice la directiva `[itemDynamicSizes]` de esta biblioteca para proporcionar un tamaño diferente para cada elemento, ya sea un tamaño conocido o medido.

### ¿En qué se diferencia de la estrategia `autosize`?

La estrategia `autosize` de Angular CDK Experimental mide los elementos que ya están renderizados y estima los elementos que aún no han sido medidos, basándose en el tamaño promedio de los elementos. `[itemDynamicSizes]` calcula los rangos de desplazamiento y las desviaciones en relación con los tamaños de cada elemento proporcionados por tu aplicación.

https://github.com/angular/components/blob/main/src/cdk-experimental/scrolling/auto-size-virtual-scroll.ts#L49C3-L59

Cuando la altura de cada elemento es conocida o puede medirse después de la renderización, esto evita la estimación del tamaño promedio y mantiene la geometría del desplazamiento virtual exacta.

### ¿Se asigna una altura dinámica al propio `cdk-virtual-scroll-viewport`?

No. Esta biblioteca maneja las alturas variables de los elementos dentro del viewport. Establecer la altura propia del contenedor del viewport o el `max-height` en función de su contenido es un problema separado.
