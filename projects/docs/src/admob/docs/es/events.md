---
title: "Eventos de anuncios"
sourceRevision: "c82642b160a974c1f99282a8699e9469e84db5f18a0d7e7b21513ab9f6383556"
---
# Eventos de anuncios

Google documenta estos callbacks del ciclo de vida en la página de cada formato. Consulta, por ejemplo, los [eventos de los banners](https://developers.google.com/admob/android/banner#ad_events). Este plugin notifica los mismos eventos con los nombres de la tabla siguiente, que difieren de los nombres de los métodos nativos de `AdListener`. Para conocer los datos incluidos en el evento de ingresos, consulta [ingresos publicitarios por impresión](https://developers.google.com/admob/android/impression-level-ad-revenue) ([iOS](https://developers.google.com/admob/ios/impression-level-ad-revenue)).

Registre a los usuarios antes de cargar o mostrar un anuncio, de modo que los primeros eventos relacionados con el ciclo de vida del anuncio no se pierdan.

## Añadir y eliminar listeners

`AdMob.addListener` devuelve un handle. Espere a que se complete el proceso de registro, y luego llame a `remove()` cuando la pantalla que lo contiene sea destruida.

```ts
import { AdMob, BannerAdPluginEvents } from '@capacitor-community/admob';

const handle = await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
  console.log('Banner loaded');
});

await handle.remove();
```

<!-- !::PluginListenerHandle:: -->

## Eventos habituales del ciclo de vida

| Evento                     | Cuándo se emite                                           |
| ------------------------- | ------------------------------------------------------ |
| `Loaded`                  | El anuncio terminó de cargarse y está listo para mostrarse.          |
| `FailedToLoad`            | El anuncio no pudo cargarse. Consulta `AdMobError` para obtener los detalles. |
| `Showed` / `Opened`       | El anuncio pasó a ser visible para el usuario.                     |
| `FailedToShow`            | Se cargó el anuncio, pero no se pudo mostrar.                         |
| `Dismissed` / `Closed`    | El usuario cerró el anuncio a pantalla completa o el elemento superpuesto.         |
| `adClicked`               | El SDK registró un clic en un anuncio bonificado (desde la versión 8.2.0). |
| `Rewarded`                | El usuario obtuvo la recompensa anunciada.                 |
| `SizeChanged`             | Cambiaron las dimensiones del banner.                             |
| `AdImpression` / `AdPaid` | Se registró una impresión. Consulta los eventos de ingresos más abajo.  |

## Errores

Los listeners de `FailedToLoad` y `FailedToShow` reciben un objeto `AdMobError`. Sus códigos son números nativos específicos de cada plataforma. Desde la versión 8.2.0, los métodos de preparación de anuncios intersticiales, bonificados e intersticiales bonificados también rechazan la promesa con ese mismo código como cadena si el SDK no puede cargar el anuncio. En iOS, los eventos de error de carga ahora incluyen el código real en lugar de `0`.

<!-- !::AdMobError:: -->

## Ingresos por impresión

Los formatos a pantalla completa emiten `AdMobRevenueData` en el evento `AdImpression`. Los banners emiten los mismos datos en `AdPaid`. En los banners, `AdImpression` no contiene datos y solo indica que se ha registrado una impresión.

`valueMicros` es un entero que expresa millonésimas de la moneda identificada por `currencyCode`. Divídelo entre `1_000_000` para obtener unidades monetarias. La versión 8.2.0 corrigió la conversión en iOS. Consulta [Migración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/migration) si tus estadísticas compensan los valores anteriores.

<!-- !::AdMobRevenueData:: -->

## Guías por formato

- [App Open Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/app-open)
- [Banner Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/banner)
- [Interstitial Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/interstitial)
- [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded)

<!-- !::addListener.AppOpenAdPluginEvents:: -->

<!-- !::AppOpenAdPluginEvents:: -->

<!-- !::addListener.BannerAdPluginEvents:: -->

<!-- !::BannerAdPluginEvents:: -->

<!-- !::addListener.InterstitialAdPluginEvents:: -->

<!-- !::InterstitialAdPluginEvents:: -->

<!-- !::addListener.RewardAdPluginEvents:: -->

<!-- !::RewardAdPluginEvents:: -->

<!-- !::addListener.RewardInterstitialAdPluginEvents:: -->

<!-- !::RewardInterstitialAdPluginEvents:: -->
