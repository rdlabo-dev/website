---
title: "Rewarded Ads"
sourceRevision: "75b07af03f55314dc39c157e67ce1d9da91a5a6d455a0f80796e0e15bf6f81d1"
---
# Rewarded Ads

Los anuncios recompensados permiten que se otorguen elementos dentro de la aplicación, como objetos que se pueden obtener por interactuar con anuncios de video, anuncios en los que se puede jugar, o encuestas. Las guías de recompensas de Google para [Android](https://developers.google.com/admob/android/rewarded) y [iOS](https://developers.google.com/admob/ios/rewarded) explican cómo funciona este sistema.

Gestiona los anuncios recompensados como un flujo de recompensa. Realiza esta llamada después de la [inicialización](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) y del [consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent). Concede la recompensa solo a partir del resultado devuelto o del evento `Rewarded`. El evento `Dismissed` no acredita que se haya ganado.

Tanto `showRewardVideoAd()` como `showRewardInterstitialAd()` se resuelven con la recompensa cuando el usuario la obtiene. Si cierra el anuncio antes de obtenerla, la promesa se rechaza con el código `REWARDED_AD_CANCELLED`. Si el anuncio no se puede mostrar, también se rechaza. Los códigos del SDK nativo dependen de la plataforma. Gestiona el rechazo para restablecer los botones y el estado de carga tras una cancelación. Los eventos `Rewarded`, `Dismissed` y `FailedToShow` se siguen emitiendo. Si se cierra un anuncio o falla, prepara otro antes de volver a mostrarlo.

## Vídeos bonificados

Utiliza un anuncio bonificado si el flujo se dedica a obtener una recompensa.

```ts
import {
  AdLoadInfo,
  AdMob,
  AdMobRevenueData,
  AdMobRewardItem,
  RewardAdOptions,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

await AdMob.addListener(RewardAdPluginEvents.Loaded, (info: AdLoadInfo) => {
  console.log('Rewarded ad loaded', info.adUnitId);
});
await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, console.error);
await AdMob.addListener(RewardAdPluginEvents.Rewarded, (reward: AdMobRewardItem) => {
  console.log('Reward earned', reward.amount, reward.type);
});
await AdMob.addListener(RewardAdPluginEvents.AdImpression, (data: AdMobRevenueData) => {
  console.log(data);
});

const options: RewardAdOptions = {
  adId: 'YOUR_AD_UNIT_ID',
  // isTesting: true,
  // npa: true,
  // immersiveMode: true,
  // ssv: {
  //   userId: 'USER_ID',
  //   customData: JSON.stringify({ placement: 'bonus' }),
  // },
};
await AdMob.prepareRewardVideoAd(options);
const rewardItem = await AdMob.showRewardVideoAd();
// Concede la recompensa una sola vez: usa este resultado o el evento Rewarded, pero no ambos.
console.log(rewardItem);
```

<!-- !::prepareRewardVideoAd:: -->

<!-- !::showRewardVideoAd:: -->

<!-- !::RewardAdOptions:: -->

<!-- !::AdMobRewardItem:: -->

Cuando no se pasa `adId` a `showRewardVideoAd()`, se muestra el último anuncio preparado.

### Eventos de clic (desde la versión 8.2.0)

Registra `adClicked` antes de mostrar un anuncio recompensado. Reenvía los clics registrados por el SDK, incluidos los que se producen después de ganar la recompensa si el anuncio sigue visible. Un clic no prueba que se haya ganado la recompensa. Este evento no se aplica a los anuncios intersticiales recompensados.

```ts
const clickListener = await AdMob.addListener(RewardAdPluginEvents.adClicked, () => {
  console.log('Rewarded ad clicked');
});

// Al destruirse la pantalla responsable:
await clickListener.remove();
```

### Prepara varios anuncios

```ts
await AdMob.prepareRewardVideoAd({ adId: 'ca-app-pub-xxx/reward-1' });
await AdMob.prepareRewardVideoAd({ adId: 'ca-app-pub-xxx/reward-2' });

const reward = await AdMob.showRewardVideoAd({ adId: 'ca-app-pub-xxx/reward-1' });
```

## Intersticiales bonificados

Los anuncios intersticiales recompensados son anuncios incentivados a pantalla completa que aparecen en transiciones naturales de la aplicación. A diferencia de los vídeos recompensados, el usuario no tiene que optar expresamente por verlos antes. Consulta las guías de Google para [Android](https://developers.google.com/admob/android/rewarded-interstitial) e [iOS](https://developers.google.com/admob/ios/rewarded-interstitial).

Utilice una publicidad recompensada cuando la experiencia recompensada sea parte de una transición natural dentro de la aplicación.

```ts
import {
  AdMob,
  AdMobRewardInterstitialItem,
  RewardInterstitialAdOptions,
  RewardInterstitialAdPluginEvents,
} from '@capacitor-community/admob';

await AdMob.addListener(RewardInterstitialAdPluginEvents.FailedToLoad, console.error);

const options: RewardInterstitialAdOptions = {
  adId: 'YOUR_AD_UNIT_ID',
};
const { adUnitId } = await AdMob.prepareRewardInterstitialAd(options);
const rewardItem: AdMobRewardInterstitialItem = await AdMob.showRewardInterstitialAd({
  adId: adUnitId,
});
console.log(rewardItem);
```

<!-- !::prepareRewardInterstitialAd:: -->

<!-- !::showRewardInterstitialAd:: -->

<!-- !::RewardInterstitialAdOptions:: -->

<!-- !::AdMobRewardInterstitialItem:: -->

Consulta [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing) para obtener información sobre `isTesting`.

## Verificación en el servidor

La verificación en el servidor (SSV) permite confirmar en tu servidor que se ha obtenido una recompensa. Consulta la [documentación de Google sobre SSV](https://support.google.com/admob/answer/9603226). Los callbacks solo se activan con anuncios de producción. Los anuncios de prueba no llaman al endpoint SSV.

Para validar localmente el contenido del payload `ssv`, puede enviar una solicitud simulada después de `RewardAdPluginEvents.Rewarded`. Reemplace `ENVIRONMENT_IS_DEVELOPMENT` con su propia marca de desarrollo.

```ts
const userId = 'USER_ID';
const customData = JSON.stringify({ placement: 'bonus' });

await AdMob.addListener(RewardAdPluginEvents.Rewarded, async () => {
  if (!ENVIRONMENT_IS_DEVELOPMENT) {
    return;
  }
  try {
    const params = new URLSearchParams({
      ad_network: 'TEST',
      ad_unit: 'TEST',
      custom_data: customData,
      reward_amount: 'TEST',
      reward_item: 'TEST',
      timestamp: 'TEST',
      transaction_id: 'TEST',
      user_id: userId,
      signature: 'TEST',
      key_id: 'TEST',
    });
    await fetch(`https://your-staging-ssv-endpoint?${params.toString()}`);
  } catch (err) {
    console.error(err);
  }
});
```

En Android, pasa `immersiveMode: true` a `prepareRewardVideoAd()` para ocultar las barras del sistema durante el anuncio. La opción se aplica al preparar el anuncio, no al mostrarlo. Ocultar las barras solo en la aplicación anfitriona no configura la Activity del anuncio que gestiona el SDK.
