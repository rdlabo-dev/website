---
title: "Banner Ads"
sourceRevision: "ab3604a28e3a1ac57ea9fddc6e1478b44f01ca4570bd62334cf40359ec36621b"
---
# Banner Ads

Los anuncios en forma de banner son anuncios de tipo rectangular que ocupan una parte del diseño de la aplicación. Pueden permanecer en la pantalla mientras el usuario interactúa con la aplicación. Generalmente, se ubican en la parte superior o inferior de la pantalla. Las guías de anuncios de Google para [Android](https://developers.google.com/admob/android/banner) y [iOS](https://developers.google.com/admob/ios/banner) explican cómo se presentan estos anuncios.

Realiza esta llamada después de la [inicialización](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) y del [consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent). El complemento dibuja el banner en la pantalla nativa, por encima de la vista web. Registra los listeners antes de llamar a `showBanner` para recibir los primeros eventos de carga y tamaño.

```ts
import {
  AdMob,
  AdMobBannerSize,
  AdMobRevenueData,
  BannerAdOptions,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
} from '@capacitor-community/admob';

const handles = await Promise.all([
  AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
    console.log('Banner loaded');
  }),
  AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size: AdMobBannerSize) => {
    console.log('Banner size', size.width, size.height);
    // Deja un margen de size.height en el diseño. Consulta la sección siguiente.
  }),
  AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
    console.error(error);
  }),
  AdMob.addListener(BannerAdPluginEvents.AdPaid, (data: AdMobRevenueData) => {
    // Envía los ingresos de cada impresión a tu proveedor de analítica.
    console.log(data);
  }),
]);

const options: BannerAdOptions = {
  adId: 'YOUR_AD_UNIT_ID',
  adSize: BannerAdSize.ADAPTIVE_BANNER,
  position: BannerAdPosition.BOTTOM_CENTER,
  margin: 0,
  // isTesting: true,
  // npa: true,
};
await AdMob.showBanner(options);
```

<!-- !::showBanner:: -->

<!-- !::BannerAdOptions:: -->

<!-- !::BannerAdSize:: -->

<!-- !::BannerAdPosition:: -->

## Evita que el banner oculte el contenido

El banner se dibuja en la pantalla nativa, por encima de la WebView. El diseño HTML no se desplaza automáticamente. Reserva un espacio de `size.height` píxeles lógicos en tu elemento raíz. Aplica el padding o margen en la parte inferior para `BOTTOM_CENTER` y en la parte superior para `TOP_CENTER`.

```html
<main id="content">Your app</main>
```

```ts
import { AdMob, BannerAdPluginEvents } from '@capacitor-community/admob';

const content = document.getElementById('content');

await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => {
  if (!content) {
    return;
  }
  content.style.paddingBottom = size.height > 0 ? `${size.height}px` : '';
});
```

Si la altura es `0` (por ejemplo, porque se ha ocultado o eliminado el banner, o porque se produjo un error), elimina ese margen. Aplica el mismo principio al elemento que ocupe toda la WebView en tu framework.

Consulta [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing) para obtener información sobre `isTesting`.

## Ciclo de vida

- `hideBanner()` oculta el banner actual temporalmente.
- `resumeBanner()` vuelve a mostrar un banner oculto.
- `removeBanner()` destruye el banner. Llama a `showBanner()` para crear otro.

<!-- !::hideBanner:: -->

<!-- !::resumeBanner:: -->

<!-- !::removeBanner:: -->

Libera los listeners cuando se destruya la pantalla que los registró:

```ts
for (const handle of handles) {
  await handle.remove();
}
await AdMob.removeBanner();
```

Los ingresos relacionados con las impresiones de anuncios se registran en el campo `BannerAdPluginEvents.AdPaid`. Los formatos que se muestran en pantalla completa también generan los mismos datos de ingresos en el campo `AdMobRevenueData`, a través del evento `AdImpression`. Consulte [Eventos de anuncios](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events).

Para mover el banner de Android existente, llama a `showBanner()` nuevamente, utilizando el mismo unidad publicitaria y las mismas opciones de solicitud. También se puede utilizar la nueva opción `position` o `margin`. El tamaño del anuncio existente se mantiene, incluso si `adSize` se omite. Si solo se realiza un cambio en el diseño del anuncio, el anuncio que se muestra se mantiene sin necesidad de solicitar otro anuncio. Se deben mantener las mismas opciones de solicitud (como `npa`) al mover el anuncio. Al llamar a `showBanner()` con el mismo diseño, o cambiando las opciones de solicitud, se mantiene el comportamiento de recarga del anuncio existente. Esto no crea un segundo banner. Si no hay un banner precargado por `prepareBanner()`, utiliza `removeBanner()` antes de cambiar al tamaño o unidad publicitaria diferente.

## Reserva espacio antes de cargar un banner adaptable

Calcula el tamaño esperado sin crear un banner ni solicitar un anuncio:

```ts
const { height } = await AdMob.getAdaptiveBannerSize();
content.style.paddingBottom = `${height}px`;
await AdMob.showBanner(options);
```

El ancho predeterminado es el que queda disponible después de tener en cuenta las áreas seguras. Se usa el mismo cálculo del SDK que en `showBanner()` para los banners adaptables. Las dimensiones se expresan en píxeles lógicos (dp en Android y puntos en iOS). Repite el cálculo si gira el dispositivo o cambia el ancho disponible. Sigue usando `SizeChanged` para obtener el tamaño mostrado.

El parámetro opcional `{ width: 300 }` permite calcular el tamaño para un ancho concreto en píxeles lógicos. No modifica el ancho que usa `showBanner()`. El método rechaza los anchos no válidos. El cálculo está disponible en Android e iOS. En la web, la llamada se rechaza por no estar disponible.

## Consulta el tamaño actual del banner

La función `getBannerSize()` devuelve el ancho y el alto del banner, en píxeles lógicos. Esto incluye los casos en los que se pierde el evento de actualización del tamaño del banner. La función no solicita ni muestra anuncios. Antes de cargar el banner, o mientras este está oculto, eliminado o no funciona correctamente, ambos valores son cero.

```ts
const { width, height } = await AdMob.getBannerSize();
```

Sigue escuchando `BannerAdPluginEvents.SizeChanged` para recibir los cambios posteriores.

## Precarga sin mostrar el anuncio

```ts
await AdMob.prepareBanner(options);
// Más adelante, cuando la pantalla esté lista:
await AdMob.showBanner(options);
```

La función `prepareBanner()` se ejecuta cuando se carga el siguiente banner, dejando el banner actual visible. Se utiliza el mismo unidad publicitaria, tamaño y opciones de solicitud que en `showBanner()`, para que el banner se muestre sin necesidad de cargarlo nuevamente. La posición y los márgenes pueden variar. Sin un banner preparado que pueda ser reutilizado, `showBanner()` funciona como de costumbre.

Si vuelves a preparar un banner, la nueva preparación sustituye a la anterior. `removeBanner()` elimina tanto el banner visible como el preparado. Si se sustituye o elimina una preparación pendiente, su promesa se rechaza. En iOS, al mostrar un nuevo banner se separa la vista del banner anterior. En Android, al destruirse la Activity que aloja el banner, se liberan tanto el banner visible como cualquier banner preparado.

La preparación emite el estado `Loaded`, pero no se emite el evento `SizeChanged`. Al mostrar un banner preparado, se emite el evento `SizeChanged` únicamente cuando cambian las dimensiones del banner, sin que se repita el estado `Loaded`.
