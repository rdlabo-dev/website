---
title: "Desplazamiento inverso"
sourceRevision: "5ef4b93348a88cbe85026b250508de27deb1fe17933c81821c0457d5e1a0956d"
---
Realiza esta llamada después de la [instalación](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/readme#installation).

> Reutiliza el modelo de datos, el valor computed `dynamicSize`, `trackBy` y las importaciones del viewport de la sección [Uso básico](https://docs.rdlabo.dev/projects/ngx-cdk-scroll-strategies/docs/simple). En esta página se añaden el CSS para invertir el orden y `[isReverse]="true"` para crear una lista de estilo chat.

- Demo: https://rdlabo-ionic-angular-library.netlify.app/main/scroll-strategies/reverse
- Fuente: https://github.com/rdlabo-dev/ionic-angular-library/tree/v22.0.11/projects/demo/src/app/scroll-strategies/pages/scroll-reverse

Si se realiza un desplazamiento inverso, agregue la directiva `isReverse` a la etiqueta `cdk-virtual-scroll-viewport`.

```html
<cdk-virtual-scroll-viewport
  [itemDynamicSizes]="dynamicSize()"
  [isReverse]="true"
  minBufferPx="900"
  maxBufferPx="1350"
>
  <div class="reverse-items">
    <div
      *cdkVirtualFor="let item of items(); trackBy: trackByFn"
      class="dynamic-item"
      [style.height.px]="item.itemSize"
    >
      itemSize: {{ item.itemSize }}
    </div>
  </div>
</cdk-virtual-scroll-viewport>
```

Añada CSS a la sección `cdk-virtual-scroll-viewport.reverse-scroll` en el archivo de CSS global, como `styles.css`.

```css
cdk-virtual-scroll-viewport {
  width: 100%;
  height: 320px;

  /* Esta directiva añade la clase .reverse-scroll. */
  &.reverse-scroll {
    display: flex;
    flex-direction: column-reverse;

    .cdk-virtual-scroll-content-wrapper {
      top: auto;
      bottom: 0;
    }
  }
}
```

Además, agregue el contenedor de los elementos. La clase `div.reverse-items` es un ejemplo. Puede decidir cómo se va a implementar esto.

```css
div.reverse-items {
  height: 100%;
  display: flex;
  flex-direction: column-reverse;

  position: relative;
  bottom: 0;
}
```

**En el desplazamiento inverso, measureScrollOffset de CdkVirtualScrollViewport no funciona. Utiliza scrollOffset de esta directiva.** https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/scroll-strategies/src/lib/dynamic-size-virtual-scroll-strategy.ts

El diseño inverso utiliza valores negativos para `scrollTop`. `scrollToIndex()` acepta, como de costumbre, un índice lógico de elemento y convierte su desplazamiento acumulado en esa coordenada nativa.

### Opcional

Este paquete contiene un Servicio Auxiliar que simplifica el desarrollo con el uso de Desplazamiento Virtual.

```ts
import { DynamicSizeVirtualScrollService } from '@rdlabo/ngx-cdk-scroll-strategies';
```

Detalles en este lugar: https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/scroll-strategies/src/lib/dynamic-size-virtual-scroll.service.ts
