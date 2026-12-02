---
title: "App Open Ads"
sourceRevision: "f51fbbaeae898550f5341aa74b1a943b2691f175f965fad7c99a774dd439de04"
---
# App Open Ads

Los anuncios que aparecen en la pantalla de inicio de la aplicación tienen como objetivo obtener ingresos. Estos anuncios se muestran cuando el usuario lleva la aplicación a la pantalla principal. El usuario puede cerrarlos en cualquier momento. Las guías de Google para [Android](https://developers.google.com/admob/android/app-open) y [iOS](https://developers.google.com/admob/ios/app-open) explican cómo funcionan estos anuncios.

Lleve a cabo este proceso después de [initialize](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) y [consent](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent). Cargue el anuncio de antemano y asegúrese de que esté disponible antes de la presentación del mismo. No bloquee el inicio de la aplicación durante el tiempo que dure la carga del anuncio.

```ts
import {
  AdLoadInfo,
  AdMob,
  AdMobRevenueData,
  AppOpenAdOptions,
  AppOpenAdPluginEvents,
} from '@capacitor-community/admob';

await AdMob.addListener(AppOpenAdPluginEvents.Loaded, (info: AdLoadInfo) => {
  console.log('App Open Ad loaded', info.adUnitId);
});
await AdMob.addListener(AppOpenAdPluginEvents.FailedToLoad, console.error);
await AdMob.addListener(AppOpenAdPluginEvents.Opened, () => {
  console.log('App Open Ad open');
});
await AdMob.addListener(AppOpenAdPluginEvents.Closed, () => {
  console.log('App Open Ad close');
});
await AdMob.addListener(AppOpenAdPluginEvents.FailedToShow, console.error);
await AdMob.addListener(AppOpenAdPluginEvents.AdImpression, (data: AdMobRevenueData) => {
  console.log(data);
});

const options: AppOpenAdOptions = {
  adId: 'YOUR_AD_UNIT_ID',
};
const { adUnitId } = await AdMob.loadAppOpen(options);
const { value: isLoaded } = await AdMob.isAppOpenLoaded({ adId: adUnitId });
if (isLoaded) {
  await AdMob.showAppOpen({ adId: adUnitId });
}
```

<!-- !::loadAppOpen:: -->

<!-- !::isAppOpenLoaded:: -->

<!-- !::showAppOpen:: -->

<!-- !::AppOpenAdOptions:: -->

No existe la flag `isTesting`. Durante el desarrollo, se debe establecer `adId` en el [unidad publicitaria de demostración de App Open de Google](https://developers.google.com/admob/android/test-ads#demo_ad_units).

Utiliza el evento `Closed` para reanudar el flujo de la aplicación y empezar a cargar el anuncio siguiente.

Cuando no se pasa ningún `adId` a `showAppOpen()` o `isAppOpenLoaded()`, se selecciona el anuncio que se haya cargado recientemente. Para obtener una lista de los eventos relacionados con los anuncios, consulte [Ad Events](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events).

Los anuncios de apertura de aplicación caducan cuatro horas después de su carga. Si el anuncio ha caducado, `isAppOpenLoaded()` devuelve `{ value: false }`. Vuelve a llamar a `loadAppOpen()` para cargar uno nuevo antes de mostrarlo.
