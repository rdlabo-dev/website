---
title: "Native Ads"
sourceRevision: "8d030867fc679a87a306193b2bd883afa7e3ca628a534f6a168d9e877ce4e580"
---
# Native Ads

Los anuncios nativos se renderizan con vistas del SDK de Google Mobile Ads gestionadas por el plugin. Tu aplicación reserva un espacio HTML y proporciona una clave estable. No implementa `NativeAdView` en Kotlin o Swift ni renderiza en JavaScript los recursos del anuncio.

Los anuncios nativos están disponibles en iOS y Android. El desplazamiento virtual aún no está soportado. Un anuncio nativo se coloca encima de WebView; por lo tanto, si se desplaza el cursor sobre el anuncio, es posible que el contenido del anuncio no se muestre en el contenedor de desplazamiento de WebView. La implementación actualiza las coordenadas de la sobreimpresión a medida que WebView se desplaza, pero esto no resuelve el problema relacionado con la dirección de los gestos.

No se admiten navegadores ni aplicaciones web progresivas (PWAs). `NativeAdFeed.create()` rechaza la promesa para evitar que quede un espacio publicitario vacío.

## Crea un feed

Crea un gestor por cada pantalla de feed visible después de inicializar AdMob y obtener el consentimiento.

```ts
import { NativeAdFeed, NativeAdPluginEvents, NativeAdTemplate } from '@capacitor-community/admob';

const nativeAds = await NativeAdFeed.create({
  feedId: 'home-feed',
  template: NativeAdTemplate.Medium,
  isTesting: true,
  style: {
    backgroundColor: '#ffffff',
    cornerRadius: 12,
    headlineColor: '#111827',
    callToActionBackgroundColor: '#2563eb',
  },
});

const paidHandle = await nativeAds.addListener(NativeAdPluginEvents.AdPaid, (event) => {
  console.log(event.slotKey, event.valueMicros, event.currencyCode);
});
```

Utiliza el elemento independiente del framework en el marcado del feed. `slot-key` debe identificar el anuncio lógico y mantenerse estable aunque cambien su índice en la lista o el nodo DOM reutilizado.

```html
<capacitor-admob-native feed-id="home-feed" slot-key="sponsored-after-article-42"></capacitor-admob-native>
```

El elemento solo reserva `320px` para `Medium` y `120px` para `Small` cuando el CSS de la aplicación no indica una altura. Se respetan `display: none` y las reglas explícitas de altura. Los espacios de `Small` deben medir como mínimo `120×120px` y los de `Medium`, al menos `144×300px`. Los espacios más pequeños no se cargan. Estos mínimos no garantizan que quepan todos los anuncios y tamaños de letra. En Android, `Medium` permanece oculto si su área multimedia medida es inferior a `120×120dp`. Amplía el espacio para que quepan el texto, el escalado de fuentes del dispositivo y los ajustes por redondeo de píxeles. No animes ni midas dinámicamente la altura.

`Small` carece de área de vídeo. Si el SDK devuelve un anuncio de vídeo para esta plantilla, la carga falla con `NativeAdPluginEvents.FailedToLoad` (código `-1`). El anuncio no se muestra ni se reintenta automáticamente. Utiliza `Medium` para las unidades que sirvan vídeo.

Si el framework no admite elementos personalizados, vincula un elemento HTML normal:

```ts
nativeAds.attach('sponsored-after-article-42', element);

// Antes de que el elemento se destruya o se reutilice para otro elemento lógico:
nativeAds.detach(element);
```

Destruye el gestor al cerrar su pantalla:

```ts
await paidHandle.remove();
await nativeAds.destroy();
```

## Experimentos de integración con desplazamiento virtual

El ciclo de vida de la clave de estabilidad está diseñado para su posterior validación utilizando Angular CDK Virtual Scroll, React Virtuoso y Vue Virtual Scroller. Estas integraciones son ejemplos para experimentos, pero no constituyen una garantía de soporte técnico.

- Indique el ID del anuncio lógico en `slot-key` (mediante el binding de Angular, la prop/ref de React, o `:slot-key` en Vue). Nunca utilice el índice de renderizado.
- Mantenga la fila de anuncios a una altura fija, y incluya esa altura en el cálculo del tamaño del elemento del desplazador virtual.
- Cuando una biblioteca recicla una fila, es necesario actualizar la clave o llamar a la función `detach` antes de llamar a `attach` con la nueva clave. El plugin oculta la generación anterior antes de cargar o mostrar la nueva.
- Se utiliza un único contenedor de desplazamiento vertical. Los contenedores de desplazamiento anidados, las listas horizontales virtuales, los ancestros “sticky” o transformables, y las alturas de las filas que se mueven en tiempo real, no están incluidos en el perfil de soporte inicial.

En Angular, agregue `CUSTOM_ELEMENTS_SCHEMA` a la componente independiente o al NgModule que administra el feed. Luego, asigne los atributos (no las propiedades) dentro de la fila virtual.

```html
<capacitor-admob-native feed-id="home-feed" [attr.slot-key]="item.stableAdKey"></capacitor-admob-native>
```

Con React, `createElement` permite mantener atributos personalizados de forma segura, sin necesidad de agregar ninguna dependencia del framework al plugin.

```tsx
import { createElement } from 'react';

const NativeAdRow = ({ slotKey }: { slotKey: string }) =>
  createElement('capacitor-admob-native', {
    'feed-id': 'home-feed',
    'slot-key': slotKey,
  });
```

En Vue, declara la etiqueta como elemento personalizado en el compilador y vincula una clave estable:

```ts
// vite.config.ts
vue({
  template: {
    compilerOptions: {
      isCustomElement: (tag) => tag === 'capacitor-admob-native',
    },
  },
});
```

```html
<capacitor-admob-native feed-id="home-feed" :slot-key="item.stableAdKey" />
```

Se puede utilizar un contenedor HTML normal con `overflow: auto`, o el componente `ion-content` de Ionic. En Android, no es necesario utilizar ninguna opción específica para el desplazamiento del contenido. Los anuncios se mueven según las limitaciones de espacio del contenedor, pero pueden retrasarse cuando el contenido se desplaza rápidamente. Los nuevos anuncios se cargan después de que el desplazamiento del contenido se estabilice.

Cada feed conserva como máximo tres anuncios nativos, incluidos los espacios vinculados que están fuera de la pantalla. Los espacios visibles adicionales esperan hasta que quede capacidad. Puede haber como máximo dos gestores activos. No hay actualización automática de anuncios ni reintentos silenciosos tras un error. Llama a `reload(slotKey)` únicamente en un punto de reintento o actualización definido expresamente por tu aplicación. Un espacio desvinculado conserva su anuncio hasta que se necesite la capacidad. Llama a `release(slotKey)` para destruirlo de inmediato, por ejemplo después de mover un elemento a un espacio recién cargado.

## Disposición de los elementos superpuestos y ciclo de vida

Llamar a la función `invalidateLayout()` después de los cambios en el diseño de la aplicación que pueden causar que un slot se mueva sin que haya desplazamiento, como cuando se expande un acordeón. Los cambios en el tamaño de los slots y los eventos de carga de imágenes se detectan automáticamente.

Los anuncios nativos se muestran por encima del contenido de la WebView. No pueden detectar si un modal de Ionic, un popover, un menú, un indicador de carga o una transición de ruta cubren el espacio publicitario. Oculta el feed antes de mostrar una capa superpuesta y reanúdalo cuando se cierre:

```ts
await nativeAds.pause();
await modal.present();
await modal.onDidDismiss();
nativeAds.resume();
```

Se debe llamar a la función `destroy()` cuando se abandona una pantalla. Se espera a que se ejecute la función `pause()` antes de presentar una interfaz de visualización adicional. Esta función rechaza la operación si la actualización para ocultar la pantalla falla. La función `resume()` espera a que el área de visualización se estabilice antes de volver a mostrar las posiciones disponibles. De igual manera, la función `invalidateLayout()` solo se ejecuta después de que la posición incómoda haya sido ocultada.

## API

| Miembro                                         | Finalidad                                                        |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `NativeAdFeed.create(options)`                 | Inicia una sesión de feed nativo. Fuera de iOS y Android, la promesa se rechaza. |
| `feedId`                                       | Identificador normalizado del feed que utiliza el elemento personalizado.         |
| `addListener(event, listener)`                 | Añade un listener que recibe solo los eventos de esta sesión de feed.                 |
| `attach(slotKey, element)` / `detach(element)` | Gestión avanzada del ciclo de vida para un elemento normal.                    |
| `reload(slotKey)`                              | Elimina y vuelve a cargar explícitamente un espacio publicitario registrado.            |
| `release(slotKey)`                             | Destruye el anuncio de un espacio separado del DOM y elimina su registro.            |
| `pause(): Promise<void>` / `resume(): void`    | Oculta los anuncios cuando hay superposiciones web o la página está inactiva.  |
| `invalidateLayout(): Promise<void>`            | Oculta los anuncios y vuelve a medirlos tras un cambio de disposición provocado por la aplicación.       |
| `destroy()`                                    | Elimina los listeners y libera todos los recursos nativos de la sesión.    |

`NativeAdFeedOptions` contiene `feedId`, `adId`, `template`, `style`, `isTesting` y `npa`, además de `scrollElement` (opcional en iOS), `androidScrollSnapshot` (Android) y `visibleArea`. Usa `isTesting: true` para utilizar el bloque de anuncios de prueba de Google para la plataforma. Para los anuncios de producción, indica en `adId` el ID de tu bloque de anuncios nativos para esa plataforma y omite `isTesting` o asígnale `false`. El campo `adId` es obligatorio salvo que `isTesting` sea `true`. Tanto `feedId` como todos los valores de `slotKey` deben ser estables y no estar vacíos. Reutiliza los mismos identificadores de feed cuando se recargue la WebView para que se puedan reemplazar las sesiones nativas obsoletas de forma segura.

## Límites de renderizado y políticas

Las plantillas `Small` y `Medium`, las atribuciones, los botones “AdChoices”, los medios de comunicación y el registro de los recursos que pueden ser clickeados pertenecen al plugin. La API de estilo pública exige que se utilice un conjunto limitado de tokens compatibles con múltiples plataformas, en lugar de utilizar diseños nativos arbitrarios o renderizaciones de recursos HTML. De esta manera, se mantiene el manejo de los clics dentro del SDK nativo.

En ambas plataformas, los colores usan los formatos CSS `#RRGGBB` o `#RRGGBBAA`. Las dimensiones se expresan en píxeles lógicos y los tamaños de fuente en puntos en iOS y en `sp` en Android. Si un color no es válido, se usa el valor predeterminado de la plantilla. Las dimensiones negativas se ajustan a cero. Los tamaños de fuente del título, del cuerpo y de la llamada a la acción se limitan a `12–24`, `10–18` y `12–18`, respectivamente.

Se deben seguir las políticas y directrices de implementación de anuncios nativos de Google, tanto para [Android](https://developers.google.com/admob/android/native/advanced) como para [iOS](https://developers.google.com/admob/ios/native/advanced).

## Contenedor de desplazamiento de iOS

Si usas un único contenedor de desplazamiento de Ionic, pasa su elemento de desplazamiento real al crear el feed:

```ts
const feed = await NativeAdFeed.create({
  feedId: 'articles',
  isTesting: true,
  scrollElement: await ionContent.getScrollElement(),
});
```

En iOS, especificar `scrollElement` activa el seguimiento nativo del desplazamiento del contenido del contenedor en cuestión. Esto incluye los movimientos de desplazamiento que ocurren en el anuncio nativo. Las vistas del SDK de Google conservan su manejo nativo de los toques. Los cambios en el diseño del contenido todavía requieren mediciones nuevas; se debe llamar a `invalidateLayout()` después de los cambios realizados por la aplicación. El recorte dentro del contenedor de desplazamiento y en sus límites visibles se conserva. Las funciones `pause()` y `destroy()` detienen el seguimiento del contenido. Otras plataformas ignoran esta opción y conservan las actualizaciones de coordenadas realizadas mediante JavaScript.

Si el contenedor especificado no puede ser identificado de manera inequívoca, la actualización falla y los anuncios permanecen ocultos. Se debe utilizar un único contenedor de desplazamiento sin transformación ni zoom. Las integraciones de desplazamiento anidado, el desplazamiento del documento a través de esta opción, así como las integraciones de desplazamiento virtual, no son compatibles con esta opción.

## Instantáneas del desplazamiento en Android

Los elementos que comienzan con un “native ad” se pasan a WebView a través del mecanismo de desplazamiento del Engine. Los detalles relacionados con la visualización de los elementos se manejan por parte del Google SDK.

Se puede establecer el valor `androidScrollSnapshot: true` para que se muestre una imagen almacenada en caché en el feed web durante el desplazamiento, y también para que se restaure el anuncio nativo cuando el desplazamiento se detiene. La demostración habilita esta opción de forma predeterminada en Android.

```ts
const feed = await NativeAdFeed.create({
  feedId: 'articles',
  adId: 'YOUR_ANDROID_NATIVE_AD_UNIT_ID',
  androidScrollSnapshot: true,
});
```

Durante el desarrollo, utilice `isTesting: true` para solicitar los anuncios de prueba de Google. En la versión de producción, proporcione su identificador del bloque de anuncios nativo en `adId`. Omita `isTesting` o establezca su valor en `false`. Las instantáneas están disponibles en ambos modos. Esta opción solo está disponible en Android.

### Evita que los anuncios se superpongan a las barras de la aplicación

Los anuncios nativos se dibujan por encima de la WebView. Por eso, elementos como una cabecera translúcida o una barra de pestañas flotante no ocultan los anuncios cuando el contenido de la página se desplaza por debajo. Pasa `visibleArea` para recortar todos los anuncios del feed al área visible entre esas barras. En cada actualización de posición se lee esa área en píxeles CSS. Si un anuncio queda completamente fuera de ella, se oculta. Esto funciona tanto con el posicionamiento por JavaScript como con el seguimiento mediante `scrollElement` en iOS. En Android, configurar `visibleArea` desactiva las instantáneas de desplazamiento para mantener actualizado el recorte.

```ts
const feed = await NativeAdFeed.create({
  feedId: 'home',
  adId: 'YOUR_NATIVE_AD_UNIT_ID',
  visibleArea: () => {
    const top = document.querySelector('ion-header')?.getBoundingClientRect().bottom ?? 0;
    // Solo una barra en el borde inferior limita el área. Las barras de pestañas laterales o superiores no la limitan.
    const bar = document.querySelector('ion-tab-bar')?.getBoundingClientRect();
    const alongBottom = bar && bar.width > bar.height && bar.top > window.innerHeight / 2;
    const bottom = alongBottom ? bar.top : window.innerHeight;
    return { x: 0, y: top, width: window.innerWidth, height: bottom - top };
  },
});
```

El motor de IU nativo de WebView gestiona la captura de imágenes y el cambio entre la vista de imagen y la vista nativa. Cada espacio publicitario tiene su propia proyección. Las imágenes se actualizan cuando la publicidad se vuelve a cargar o cuando cambia su diseño. Al pausar, separar o eliminar el feed, las proyecciones correspondientes se ocultan o se eliminan.

Los contenidos de video y los fondos translúcidos mantienen el seguimiento nativo de los usuarios. Si una imagen de captura no está disponible, no está lista para su uso, o supera las dimensiones permitidas, la vista nativa continúa realizando el seguimiento de los usuarios. Las vistas del SDK nativo manejan las interacciones con los anuncios; las imágenes de captura, en cambio, no transmiten los clics ni sintetizan las impresiones.
