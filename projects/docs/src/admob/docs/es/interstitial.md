---
title: "Interstitial Ads"
sourceRevision: "d253aee1b5385f45627b88da3a943947028df5bf356333e74ae92abe4240e79d"
---
# Interstitial Ads

Los anuncios intersticiales son anuncios que ocupan toda la pantalla y cubren la aplicación principal. Se pueden mostrar en momentos naturales, como entre diferentes actividades o niveles del juego. El usuario puede tocar el anuncio para cerrarlo o volver a la aplicación. Las guías de anuncios intersticiales de Google para [Android](https://developers.google.com/admob/android/interstitial) y [iOS](https://developers.google.com/admob/ios/interstitial) explican cómo se presentan estos anuncios.

Se debe utilizar una etiqueta de tipo “interstitial” cuando el usuario no debería recibir ningún recompensa dentro de la aplicación. Se debe llamar a esta etiqueta después de [initialize](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) y [consent](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent). Es necesario preparar el anuncio con anticipación; se deben registrar primero los receptores de la señal de anuncio, y se debe mostrar el anuncio únicamente cuando esté listo.

```ts
import { AdLoadInfo, AdMob, AdMobRevenueData, AdOptions, InterstitialAdPluginEvents } from '@capacitor-community/admob';

await AdMob.addListener(InterstitialAdPluginEvents.Loaded, (info: AdLoadInfo) => {
  console.log('Interstitial loaded', info.adUnitId);
});
await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, console.error);
await AdMob.addListener(InterstitialAdPluginEvents.AdImpression, (data: AdMobRevenueData) => {
  console.log(data);
});

const options: AdOptions = {
  adId: 'YOUR_AD_UNIT_ID',
  // isTesting: true,
  // npa: true,
  // immersiveMode: true,
};
const { adUnitId } = await AdMob.prepareInterstitial(options);
await AdMob.showInterstitial({ adId: adUnitId });
```

<!-- !::prepareInterstitial:: -->

<!-- !::showInterstitial:: -->

<!-- !::AdOptions:: -->

Cuando no se pasa `adId` a `showInterstitial()`, se muestra el último anuncio preparado.

## Prepara varios anuncios

```ts
await AdMob.prepareInterstitial({ adId: 'ca-app-pub-xxx/interstitial-1' });
await AdMob.prepareInterstitial({ adId: 'ca-app-pub-xxx/interstitial-2' });

await AdMob.showInterstitial({ adId: 'ca-app-pub-xxx/interstitial-1' });
```

Consulta [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing) para obtener información sobre `isTesting`.

Los eventos de carga, mostrado, despido y fallo se encuentran en [Ad Events](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events).

Los anuncios intersticiales preparados caducan después de una hora. Una llamada a `showInterstitial()` que expire devuelve el mensaje `AD_EXPIRED`. Es necesario preparar un nuevo anuncio antes de intentarlo de nuevo.

## Modo inmersivo de Android

Se debe establecer el valor `immersiveMode: true` en la función `prepareInterstitial()`, para que las barras del sistema Android se oculten mientras se muestra el anuncio. El hecho de ocultar las barras en la actividad de la aplicación por sí sola no configura la actividad de anuncios del SDK de Google Mobile Ads.

```ts
await AdMob.prepareInterstitial({ adId: 'YOUR_AD_UNIT_ID', immersiveMode: true });
await AdMob.showInterstitial();
```

Esto también se aplica a `prepareRewardVideoAd()`. El modo inmersivo controla las barras del sistema; el SDK y los elementos creativos determinan la proporción de aspecto del anuncio, así como cualquier tipo de “letterboxing”. Los usuarios todavía pueden revelar las barras del sistema mediante un deslizamiento del dedo.
