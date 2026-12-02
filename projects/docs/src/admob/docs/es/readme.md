---
title: "Primeros pasos"
sourceRevision: "5ac3663e915cbc6f24f3461a35493af5838fc0c1a21beb914eb9cfb998afc5cc"
---
<!-- rdlabo-docs-omit -->
<p align="center"><br><img src="https://user-images.githubusercontent.com/236501/85893648-1c92e880-b7a8-11ea-926d-95355b8175c7.png" width="128" height="128" /></p>
<h3 align="center">AdMob</h3>
<p align="center"><strong><code>@capacitor-community/admob</code></strong></p>
<p align="center">
  Plugin de la comunidad de Capacitor para integrar AdMob de forma nativa.
</p>

<p align="center">
  <strong><a href="https://docs.rdlabo.dev/projects/capacitor-admob">Consulta la documentación completa</a></strong>
</p>

<p align="center">
  <img src="https://img.shields.io/maintenance/yes/2026?style=flat-square" />
  <a href="https://www.npmjs.com/package/@capacitor-community/admob"><img src="https://img.shields.io/npm/l/@capacitor-community/admob?style=flat-square" /></a>
<br>
  <a href="https://www.npmjs.com/package/@capacitor-community/admob"><img src="https://img.shields.io/npm/dw/@capacitor-community/admob?style=flat-square" /></a>
  <a href="https://www.npmjs.com/package/@capacitor-community/admob"><img src="https://img.shields.io/npm/v/@capacitor-community/admob?style=flat-square" /></a>
</p>

## Responsables del mantenimiento

| Responsable del mantenimiento          | GitHub                                           | Redes sociales                                          | Sitio web                                         |
| ------------------- | ------------------------------------------------ | ----------------------------------------------- | ----------------------------------------------- |
| Masahiko Sakakibara | [rdlabo](https://github.com/rdlabo)              | [@rdlabo](https://twitter.com/rdlabo)           | [rdlabo.dev](https://rdlabo.dev/)               |
| Saninn Salas Diaz   | [Saninn Salas Diaz](https://github.com/distante) | [@SaninnSalas](https://twitter.com/SaninnSalas) | —                                               |

Estado de mantenimiento: activo

## Colaboradores ✨

<a href="https://github.com/capacitor-community/admob/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=capacitor-community/admob" />
</a>

Creado con [contributors-img](https://contrib.rocks).

## Demostración

[Código de la demostración.](https://github.com/capacitor-community/admob/tree/v9.0.0-0/demo)

### Capturas de pantalla

#### iOS

| Banner | Intersticial | Recompensa |
| :----: | :----------: | :----: |
| <img src="demo/screenshots/ios_banner.webp" alt="iOS Banner test ad" width="240" /> | <img src="demo/screenshots/ios_interstitial.webp" alt="iOS Interstitial test ad" width="240" /> | <img src="demo/screenshots/ios_reward.webp" alt="iOS Reward test ad" width="240" /> |
| **App Open** | **Native Ads** | |
| <img src="demo/screenshots/ios_open.webp" alt="iOS App Open test ad" width="240" /> | <img src="demo/screenshots/ios_native.webp" alt="iOS Native test ad displayed in the demo feed" width="240" /> | |

#### Android

| Banner | Intersticial | Recompensa |
| :----: | :----------: | :----: |
| <img src="demo/screenshots/md_banner.webp" alt="Android Banner test ad" width="240" /> | <img src="demo/screenshots/md_interstitial.webp" alt="Android Interstitial test ad" width="240" /> | <img src="demo/screenshots/md_reward.webp" alt="Android Reward test ad" width="240" /> |
| **App Open** | **Native Ads** | |
| <img src="demo/screenshots/md_open.webp" alt="Android App Open test ad" width="240" /> | <img src="demo/screenshots/md_native.webp" alt="Android Native test ad displayed in the demo feed" width="240" /> | |

<!-- /rdlabo-docs-omit -->

## Descripción general

Plugin de la comunidad de Capacitor para integrar AdMob de forma nativa. Utiliza Google Mobile Ads SDK para iOS y Android, y permite mostrar banners, anuncios intersticiales, recompensados, intersticiales recompensados y anuncios App Open en aplicaciones Capacitor. También incluye funciones para gestionar el consentimiento con Google User Messaging Platform (UMP) y usar App Tracking Transparency en iOS.

## Instalación

El plugin ya incluye Google Mobile Ads SDK. Instala el paquete y añade el ID de tu **aplicación** de AdMob en AndroidManifest o Info.plist. Las guías de inicio de Google para [Android](https://developers.google.com/admob/android/quick-start) e [iOS](https://developers.google.com/admob/ios/quick-start) explican los ID de aplicación y los identificadores SKAdNetwork que usa Apple para medir conversiones publicitarias. No añadas una segunda dependencia de Mobile Ads.

El plugin en su versión preliminar, `9.0.0-0`, es compatible con Capacitor 9, iOS 16 o versiones posteriores, así como con Android API 26 o versiones posteriores. La etiqueta `next` indica las versiones preliminares siguientes.

```bash
npm install --save-exact @capacitor-community/admob@9.0.0-0
npx cap sync
```

Para las aplicaciones de Capacitor 8, utilice el complemento v8: `npm install @capacitor-community/admob@8`. Luego, ejecute `npx cap sync`. Para las aplicaciones de Capacitor 7, instale `@capacitor-community/admob@7`. Consulte la [guía de migración](/docs/migration) para obtener información sobre los cambios en el SDK de Android y las advertencias relacionadas con las dependencias del motor.

### Versiones del SDK de Google Mobile Ads

Esta versión preliminar utiliza Google Mobile Ads Next-Gen **1.2.1** en Android, y Google Mobile Ads **13.13.0** en iOS (a través del Swift Package Manager y CocoaPods). Para conocer las políticas relacionadas con estos anuncios, consulte [Migración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/migration).

### Configuración de Android

En `android/app/src/main/AndroidManifest.xml`, añade lo siguiente dentro de `<application>`:

```xml
<meta-data
  android:name="com.google.android.gms.ads.APPLICATION_ID"
  android:value="@string/admob_app_id" />
```

En `android/app/src/main/res/values/strings.xml`:

```xml
<string name="admob_app_id">[APP_ID]</string>
```

Sustituye `[APP_ID]` por el identificador de la **aplicación** de AdMob. El identificador de bloque de anuncios es distinto.

#### Variables

Puede dejar estos valores sin modificar. Solo deben ser modificados en el archivo `variables.gradle` de su aplicación, cuando sea necesario utilizar una versión específica del artefacto.

| Variable                       | Artefacto                                         | Valor predeterminado  |
| ------------------------------ | ------------------------------------------------ | -------- |
| `mobileAdsNextGenVersion` | `com.google.android.libraries.ads.mobile.sdk:ads-mobile-sdk` | `1.2.1` |
| `userMessagingPlatformVersion` | `com.google.android.ump:user-messaging-platform` | `4.0.0`  |
| `androidxCoreKTXVersion`       | `androidx.core:core-ktx`                         | `1.15.0` |

### Configuración de iOS

Añade lo siguiente dentro del `<dict>` más externo de `ios/App/App/Info.plist`:

```xml
<key>GADIsAdManagerApp</key>
<true/>
<key>GADApplicationIdentifier</key>
<string>[APP_ID]</string>
<key>SKAdNetworkItems</key>
<array>
  <dict>
    <key>SKAdNetworkIdentifier</key>
    <string>cstr6suwn9.skadnetwork</string>
  </dict>
</array>
<key>NSUserTrackingUsageDescription</key>
<string>This identifier will be used to deliver personalized ads to you.</string>
```

Reemplace `[APP_ID]` con el ID de su aplicación AdMob. Además, describa el uso real que realiza con el seguimiento en `NSUserTrackingUsageDescription`.

El fragmento de código `SKAdNetworkItems` incluye el identificador propio de Google. Añada también los demás identificadores que se encuentran en la [guía de configuración de iOS de Google](https://developers.google.com/admob/ios/quick-start#update_your_infoplist).

### Resolución de problemas

Si CocoaPods no puede resolver `Google-Mobile-Ads-SDK`:

```text
[error] Error running update: Analyzing dependencies
[!] CocoaPods could not find compatible versions for pod "Google-Mobile-Ads-SDK":
```

Ejecuta `pod repo update` en `ios/` y vuelve a ejecutar `npx cap sync ios`.

## Tu primer banner de prueba

Tras instalar el complemento y configurar las plataformas, solicita el consentimiento. Inicializa el SDK cuando se puedan solicitar anuncios y muestra un banner de demostración de Google. Para esta primera prueba utiliza los ID de banner de cada plataforma indicados en [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing), sin crear una unidad publicitaria propia.

Llama a `startAdMob` a partir de una acción del usuario o cuando la interfaz esté lista, por ejemplo al pulsar un botón o en un hook posterior a la navegación. No lo llames únicamente durante la evaluación del módulo.

```ts
import { Capacitor } from '@capacitor/core';
import { AdMob, AdmobConsentStatus, BannerAdOptions, BannerAdSize, BannerAdPosition } from '@capacitor-community/admob';

const bannerAdId =
  Capacitor.getPlatform() === 'ios'
    ? 'ca-app-pub-3940256099942544/2934735716'
    : 'ca-app-pub-3940256099942544/6300978111';

async function startAdMob() {
  let consentInfo = await AdMob.requestConsentInfo();
  if (consentInfo.isConsentFormAvailable && consentInfo.status === AdmobConsentStatus.REQUIRED) {
    consentInfo = await AdMob.showConsentForm();
  }

  if (!consentInfo.canRequestAds) {
    // El consentimiento aún no está listo, por lo que no se muestra ningún banner.
    return;
  }

  await AdMob.initialize();

  const options: BannerAdOptions = {
    adId: bannerAdId,
    adSize: BannerAdSize.ADAPTIVE_BANNER,
    position: BannerAdPosition.BOTTOM_CENTER,
    margin: 0,
  };
  await AdMob.showBanner(options);
}
```

Resultado esperado: si `canRequestAds` es true, aparece un banner de prueba de Google en la parte inferior de la pantalla nativa. Si `canRequestAds` es false, la función termina sin mostrarlo. El banner se superpone a la WebView y puede tapar el HTML. Consulta [Banner Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/banner) para reservar espacio en el diseño. Más detalles en [Configuración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration), [Consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent) y [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing).

## Elige según tu objetivo publicitario

| Objetivo                                                              | Formato del anuncio                 | Guía                                      |
| ----------------------------------------------------------------- | ------------------------- | ------------------------------------------ |
| Mantener un anuncio visible junto al contenido de la aplicación                          | Banner                    | [Banner Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/banner)             |
| Mostrar un anuncio a pantalla completa en una pausa natural, sin conceder una recompensa | Intersticial              | [Interstitial Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/interstitial) |
| Ofrecer una experiencia específica con recompensa                             | Bonificado                  | [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded)         |
| Ofrecer una recompensa en una transición natural                            | Intersticiales bonificados     | [Rewarded Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded)         |
| Monetizar la apertura de la aplicación                                   | App Open                  | [App Open Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/app-open)         |

## Documentación

Comience con la sección [Instalación](/docs/readme#installation) mencionada anteriormente. Luego, proceda a la sección [Configuración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) y [Consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent). Ejecute el primer anuncio de prueba. Después, utilice la sección [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing) para realizar pruebas en unidades y dispositivos de demostración. Elija un formato de anuncio de la tabla anterior. Las mismas guías también se encuentran en el [sitio de documentación](https://docs.rdlabo.dev/projects/capacitor-admob) (en inglés y japonés). Si abrió este archivo README en npm, utilice ese sitio para consultar las guías; los archivos `docs/` también están incluidos en el paquete. Las señas de métodos se encuentran en la sección API a continuación.

- [Configuración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration) – Opciones de `AdMob.initialize` y del SDK.
- [Consentimiento](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent) – Consentimiento de privacidad y autorización para el rastreo en iOS.
- [Pruebas](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing) – Unidades publicitarias de demostración, dispositivos utilizados en las pruebas, y verificación del consentimiento de los usuarios.
- [Anuncios en banners](https://docs.rdlabo.dev/projects/capacitor-admob/docs/banner) – Opciones de banners, ciclo de vida y eventos relacionados con los anuncios en banners.
- [Anuncios nativos](/docs/native-ads) – ubicación del anuncio, estilo, ciclo de vida y eventos relacionados con el anuncio.
- Anuncios a pantalla completa:
  - [Anuncios intersticiales](https://docs.rdlabo.dev/projects/capacitor-admob/docs/interstitial) — carga, mostrar y manejar múltiples anuncios preparados.
  - [Anuncios recompensados](https://docs.rdlabo.dev/projects/capacitor-admob/docs/rewarded) – Videos recompensados, anuncios intersticiales recompensados, y verificación en el lado del servidor.
- [App Open Ads](https://docs.rdlabo.dev/projects/capacitor-admob/docs/app-open) — carga y muestra anuncios cuando la aplicación pasa a primer plano.
- [Eventos](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events) – Eventos relacionados con el ciclo de vida del producto, errores y datos sobre los ingresos.
- [Guía de migración](https://docs.rdlabo.dev/projects/capacitor-admob/docs/migration) – Pasos para la actualización y los cambios en el comportamiento de la versión 8.2.0 y de las versiones anteriores.

<!-- rdlabo-docs-omit -->
## Índice

<docgen-index>

* [`initialize(...)`](/docs/readme#initialize)
* [`trackingAuthorizationStatus()`](/docs/readme#trackingauthorizationstatus)
* [`requestTrackingAuthorization()`](/docs/readme#requesttrackingauthorization)
* [`setApplicationMuted(...)`](/docs/readme#setapplicationmuted)
* [`setApplicationVolume(...)`](/docs/readme#setapplicationvolume)
* [`loadAppOpen(...)`](/docs/readme#loadappopen)
* [`showAppOpen(...)`](/docs/readme#showappopen)
* [`isAppOpenLoaded(...)`](/docs/readme#isappopenloaded)
* [`addListener(AppOpenAdPluginEvents.Loaded, ...)`](/docs/readme#addlistenerappopenadplugineventsloaded-)
* [`addListener(AppOpenAdPluginEvents.FailedToLoad, ...)`](/docs/readme#addlistenerappopenadplugineventsfailedtoload-)
* [`addListener(AppOpenAdPluginEvents.Opened, ...)`](/docs/readme#addlistenerappopenadplugineventsopened-)
* [`addListener(AppOpenAdPluginEvents.Closed, ...)`](/docs/readme#addlistenerappopenadplugineventsclosed-)
* [`addListener(AppOpenAdPluginEvents.FailedToShow, ...)`](/docs/readme#addlistenerappopenadplugineventsfailedtoshow-)
* [`addListener(AppOpenAdPluginEvents.AdImpression, ...)`](/docs/readme#addlistenerappopenadplugineventsadimpression-)
* [`showBanner(...)`](/docs/readme#showbanner)
* [`hideBanner()`](/docs/readme#hidebanner)
* [`resumeBanner()`](/docs/readme#resumebanner)
* [`removeBanner()`](/docs/readme#removebanner)
* [`prepareBanner(...)`](/docs/readme#preparebanner)
* [`getAdaptiveBannerSize(...)`](/docs/readme#getadaptivebannersize)
* [`getBannerSize()`](/docs/readme#getbannersize)
* [`addListener(BannerAdPluginEvents.SizeChanged, ...)`](/docs/readme#addlistenerbanneradplugineventssizechanged-)
* [`addListener(BannerAdPluginEvents.Loaded, ...)`](/docs/readme#addlistenerbanneradplugineventsloaded-)
* [`addListener(BannerAdPluginEvents.FailedToLoad, ...)`](/docs/readme#addlistenerbanneradplugineventsfailedtoload-)
* [`addListener(BannerAdPluginEvents.Opened, ...)`](/docs/readme#addlistenerbanneradplugineventsopened-)
* [`addListener(BannerAdPluginEvents.Closed, ...)`](/docs/readme#addlistenerbanneradplugineventsclosed-)
* [`addListener(BannerAdPluginEvents.AdImpression, ...)`](/docs/readme#addlistenerbanneradplugineventsadimpression-)
* [`addListener(BannerAdPluginEvents.AdPaid, ...)`](/docs/readme#addlistenerbanneradplugineventsadpaid-)
* [`requestConsentInfo(...)`](/docs/readme#requestconsentinfo)
* [`showPrivacyOptionsForm()`](/docs/readme#showprivacyoptionsform)
* [`showConsentForm()`](/docs/readme#showconsentform)
* [`resetConsentInfo()`](/docs/readme#resetconsentinfo)
* [`prepareInterstitial(...)`](/docs/readme#prepareinterstitial)
* [`showInterstitial(...)`](/docs/readme#showinterstitial)
* [`addListener(InterstitialAdPluginEvents.FailedToLoad, ...)`](/docs/readme#addlistenerinterstitialadplugineventsfailedtoload-)
* [`addListener(InterstitialAdPluginEvents.Loaded, ...)`](/docs/readme#addlistenerinterstitialadplugineventsloaded-)
* [`addListener(InterstitialAdPluginEvents.Dismissed, ...)`](/docs/readme#addlistenerinterstitialadplugineventsdismissed-)
* [`addListener(InterstitialAdPluginEvents.FailedToShow, ...)`](/docs/readme#addlistenerinterstitialadplugineventsfailedtoshow-)
* [`addListener(InterstitialAdPluginEvents.Showed, ...)`](/docs/readme#addlistenerinterstitialadplugineventsshowed-)
* [`addListener(InterstitialAdPluginEvents.AdImpression, ...)`](/docs/readme#addlistenerinterstitialadplugineventsadimpression-)
* [`prepareRewardVideoAd(...)`](/docs/readme#preparerewardvideoad)
* [`showRewardVideoAd(...)`](/docs/readme#showrewardvideoad)
* [`addListener(RewardAdPluginEvents.adClicked, ...)`](/docs/readme#addlistenerrewardadplugineventsadclicked-)
* [`addListener(RewardAdPluginEvents.FailedToLoad, ...)`](/docs/readme#addlistenerrewardadplugineventsfailedtoload-)
* [`addListener(RewardAdPluginEvents.Loaded, ...)`](/docs/readme#addlistenerrewardadplugineventsloaded-)
* [`addListener(RewardAdPluginEvents.Rewarded, ...)`](/docs/readme#addlistenerrewardadplugineventsrewarded-)
* [`addListener(RewardAdPluginEvents.Dismissed, ...)`](/docs/readme#addlistenerrewardadplugineventsdismissed-)
* [`addListener(RewardAdPluginEvents.FailedToShow, ...)`](/docs/readme#addlistenerrewardadplugineventsfailedtoshow-)
* [`addListener(RewardAdPluginEvents.Showed, ...)`](/docs/readme#addlistenerrewardadplugineventsshowed-)
* [`addListener(RewardAdPluginEvents.AdImpression, ...)`](/docs/readme#addlistenerrewardadplugineventsadimpression-)
* [`prepareRewardInterstitialAd(...)`](/docs/readme#preparerewardinterstitialad)
* [`showRewardInterstitialAd(...)`](/docs/readme#showrewardinterstitialad)
* [`addListener(RewardInterstitialAdPluginEvents.FailedToLoad, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsfailedtoload-)
* [`addListener(RewardInterstitialAdPluginEvents.Loaded, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsloaded-)
* [`addListener(RewardInterstitialAdPluginEvents.Rewarded, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsrewarded-)
* [`addListener(RewardInterstitialAdPluginEvents.Dismissed, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsdismissed-)
* [`addListener(RewardInterstitialAdPluginEvents.FailedToShow, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsfailedtoshow-)
* [`addListener(RewardInterstitialAdPluginEvents.Showed, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsshowed-)
* [`addListener(RewardInterstitialAdPluginEvents.AdImpression, ...)`](/docs/readme#addlistenerrewardinterstitialadplugineventsadimpression-)
* [Interfaces](/docs/readme#interfaces)
* [Alias de tipos](/docs/readme#type-aliases)
* [Enumeraciones](/docs/readme#enums)

</docgen-index>

## API

<docgen-api>
<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### initialize(...)

```typescript
initialize(options?: AdMobInitializationOptions | undefined) => Promise<void>
```

Inicializa el SDK de Google Mobile Ads.

| Parámetro         | Tipo                                                                              | Descripción                           |
| ------------- | --------------------------------------------------------------------------------- | ------------------------------------- |
| **`options`** | <code><a href="#admobinitializationoptions">AdMobInitializationOptions</a></code> | Configuración opcional para inicializar el SDK. |

**Desde:** 1.1.2

--------------------


### trackingAuthorizationStatus()

```typescript
trackingAuthorizationStatus() => Promise<TrackingAuthorizationStatusInterface>
```

Devuelve el estado actual de autorización de App Tracking Transparency en iOS 14 o posterior. En versiones anteriores de iOS, en Android y en la web devuelve `authorized`.

**Devuelve:** <code>Promise&lt;<a href="#trackingauthorizationstatusinterface">TrackingAuthorizationStatusInterface</a>&gt;</code>

**Desde:** 3.1.0

--------------------


### requestTrackingAuthorization()

```typescript
requestTrackingAuthorization() => Promise<void>
```

Solicita la autorización de App Tracking Transparency en iOS 14 o posterior. En versiones anteriores de iOS, en Android y en la web, la promesa se resuelve sin realizar ninguna acción.

**Desde:** 5.2.0

--------------------


### setApplicationMuted(...)

```typescript
setApplicationMuted(options: ApplicationMutedOptions) => Promise<void>
```

Comunica al SDK de Google Mobile Ads si el audio de la aplicación está silenciado.

| Parámetro         | Tipo                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| **`options`** | <code><a href="#applicationmutedoptions">ApplicationMutedOptions</a></code> |

**Desde:** 4.1.1

--------------------


### setApplicationVolume(...)

```typescript
setApplicationVolume(options: ApplicationVolumeOptions) => Promise<void>
```

Comunica el volumen de audio de la aplicación al SDK de Google Mobile Ads.

| Parámetro         | Tipo                                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| **`options`** | <code><a href="#applicationvolumeoptions">ApplicationVolumeOptions</a></code> |

**Desde:** 4.1.1

--------------------


### loadAppOpen(...)

```typescript
loadAppOpen(options: AppOpenAdOptions) => Promise<AdLoadInfo>
```

Carga un anuncio de apertura de la aplicación y devuelve el ID de la unidad publicitaria cargada.

| Parámetro         | Tipo                                                          |
| ------------- | ------------------------------------------------------------- |
| **`options`** | <code><a href="#appopenadoptions">AppOpenAdOptions</a></code> |

**Devuelve:** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

--------------------


### showAppOpen(...)

```typescript
showAppOpen(options?: AdShowOptions | undefined) => Promise<void>
```

Muestra el anuncio de apertura de la aplicación cargado.

| Parámetro         | Tipo                                                    | Descripción                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | Opcional. Pasa {adId} para mostrar un anuncio específico, en lugar del anuncio más reciente. |

--------------------


### isAppOpenLoaded(...)

```typescript
isAppOpenLoaded(options?: AdShowOptions | undefined) => Promise<{ value: boolean; }>
```

Comprueba si se ha cargado un anuncio de apertura de la aplicación.

| Parámetro         | Tipo                                                    | Descripción                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | Opcional. Puede pasar un adId para ver un anuncio específico, en lugar del anuncio más reciente. |

**Devuelve:** <code>Promise&lt;{ value: boolean; }&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de carga correcta del anuncio de apertura de la aplicación.

| Parámetro              | Tipo                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>           |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de carga del anuncio de apertura de la aplicación.

| Parámetro              | Tipo                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.Opened, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.Opened, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de presentación del anuncio de apertura de la aplicación.

| Parámetro              | Tipo                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.Opened</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                     |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.Closed, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.Closed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de cierre del anuncio de apertura de la aplicación.

| Parámetro              | Tipo                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.Closed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                     |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de presentación del anuncio de apertura de la aplicación.

| Parámetro              | Tipo                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de ingresos por impresión del anuncio de apertura de la aplicación.

| Parámetro              | Tipo                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>     |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### showBanner(...)

```typescript
showBanner(options: BannerAdOptions) => Promise<void>
```

Muestra un anuncio de banner.

| Parámetro         | Tipo                                                        | Descripción                        |
| ------------- | ----------------------------------------------------------- | ---------------------------------- |
| **`options`** | <code><a href="#banneradoptions">BannerAdOptions</a></code> | <a href="#adoptions">AdOptions</a> |

**Desde:** 1.1.2

--------------------


### hideBanner()

```typescript
hideBanner() => Promise<void>
```

Oculta el banner actual sin destruirlo.

**Desde:** 1.1.2

--------------------


### resumeBanner()

```typescript
resumeBanner() => Promise<void>
```

Vuelve a mostrar un banner previamente oculto.

**Desde:** 1.1.2

--------------------


### removeBanner()

```typescript
removeBanner() => Promise<void>
```

Destruye el banner actual y lo retira de la pantalla.

**Desde:** 1.1.2

--------------------


### prepareBanner(...)

```typescript
prepareBanner(options: BannerAdOptions) => Promise<void>
```

Precarga el siguiente banner sin modificar el que se muestra. La promesa se resuelve al cargarse. Para mostrarlo, llama a showBanner() con las mismas opciones. Una nueva preparación sustituye a la anterior. removeBanner() cancela la preparación.

| Parámetro         | Tipo                                                        |
| ------------- | ----------------------------------------------------------- |
| **`options`** | <code><a href="#banneradoptions">BannerAdOptions</a></code> |

--------------------


### getAdaptiveBannerSize(...)

```typescript
getAdaptiveBannerSize(options?: { width?: number | undefined; } | undefined) => Promise<AdMobBannerSize>
```

Calcula el tamaño de un banner adaptable anclado sin crear ni cargar un anuncio. Si se omite la anchura, utiliza el ancho disponible actual respetando el área segura. Las dimensiones se expresan en dp en Android y en puntos en iOS. Repite el cálculo al rotar la pantalla o cambiar el ancho disponible. Una anchura explícita no modifica el tamaño empleado por showBanner().

| Parámetro         | Tipo                             |
| ------------- | -------------------------------- |
| **`options`** | <code>{ width?: number; }</code> |

**Devuelve:** <code>Promise&lt;<a href="#admobbannersize">AdMobBannerSize</a>&gt;</code>

--------------------


### getBannerSize()

```typescript
getBannerSize() => Promise<AdMobBannerSize>
```

Devuelve el tamaño del banner mostrado en dp (Android) o puntos (iOS). Antes de cargar el banner, o si está oculto, se ha eliminado o ha fallado, las dimensiones son cero. No crea, carga ni muestra anuncios.

**Devuelve:** <code>Promise&lt;<a href="#admobbannersize">AdMobBannerSize</a>&gt;</code>

--------------------


### addListener(BannerAdPluginEvents.SizeChanged, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.SizeChanged, listenerFunc: (info: AdMobBannerSize) => void) => Promise<PluginListenerHandle>
```

Escucha los cambios en las dimensiones del banner mostrado.

| Parámetro              | Tipo                                                                              | Descripción         |
| ------------------ | --------------------------------------------------------------------------------- | ------------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.SizeChanged</a></code> | bannerAdSizeChanged |
| **`listenerFunc`** | <code>(info: <a href="#admobbannersize">AdMobBannerSize</a>) =&gt; void</code>    |                     |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.Loaded, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de carga correcta del anuncio de banner.

| Parámetro              | Tipo                                                                         | Descripción    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.Loaded</a></code> | bannerAdLoaded |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |                |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.FailedToLoad, listenerFunc: (info: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de carga del anuncio de banner.

| Parámetro              | Tipo                                                                               | Descripción          |
| ------------------ | ---------------------------------------------------------------------------------- | -------------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.FailedToLoad</a></code> | bannerAdFailedToLoad |
| **`listenerFunc`** | <code>(info: <a href="#admoberror">AdMobError</a>) =&gt; void</code>               |                      |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.Opened, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.Opened, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha la apertura de la capa superpuesta del banner.

| Parámetro              | Tipo                                                                         | Descripción    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.Opened</a></code> | bannerAdOpened |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |                |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.Closed, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.Closed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha el cierre de la capa superpuesta del banner.

| Parámetro              | Tipo                                                                         | Descripción    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.Closed</a></code> | bannerAdClosed |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |                |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.AdImpression, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha las impresiones del banner.

| Parámetro              | Tipo                                                                               | Descripción  |
| ------------------ | ---------------------------------------------------------------------------------- | ------------ |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.AdImpression</a></code> | AdImpression |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                         |              |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**Desde:** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.AdPaid, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.AdPaid, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de ingresos por impresión del anuncio de banner.

| Parámetro              | Tipo                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.AdPaid</a></code>     |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### requestConsentInfo(...)

```typescript
requestConsentInfo(options?: AdmobConsentRequestOptions | undefined) => Promise<AdmobConsentInfo>
```

Solicitar los datos de consentimiento del usuario

| Parámetro         | Tipo                                                                              | Descripción           |
| ------------- | --------------------------------------------------------------------------------- | --------------------- |
| **`options`** | <code><a href="#admobconsentrequestoptions">AdmobConsentRequestOptions</a></code> | ConsentRequestOptions |

**Devuelve:** <code>Promise&lt;<a href="#admobconsentinfo">AdmobConsentInfo</a>&gt;</code>

**Desde:** 5.0.0

--------------------


### showPrivacyOptionsForm()

```typescript
showPrivacyOptionsForm() => Promise<void>
```

Muestra el formulario de opciones de privacidad de Google generado a partir de la configuración de tu mensaje del RGPD.

**Desde:** 7.0.3

--------------------


### showConsentForm()

```typescript
showConsentForm() => Promise<AdmobConsentInfo>
```

Muestra el formulario de consentimiento de Google generado a partir de la configuración de tu mensaje del RGPD.

**Devuelve:** <code>Promise&lt;<a href="#admobconsentinfo">AdmobConsentInfo</a>&gt;</code>

**Desde:** 5.0.0

--------------------


### resetConsentInfo()

```typescript
resetConsentInfo() => Promise<void>
```

Restablece el estado del SDK de UMP. Vuelve a llamar a requestConsentInfo para que el usuario pueda modificar su consentimiento.

**Desde:** 5.0.0

--------------------


### prepareInterstitial(...)

```typescript
prepareInterstitial(options: AdOptions) => Promise<AdLoadInfo>
```

Carga un anuncio intersticial y devuelve el identificador del bloque cargado.

Si el SDK no puede cargar el anuncio, se rechaza la promesa con el mensaje de error nativo y el campo `code` de tipo cadena. Los códigos dependen de la plataforma. Los eventos FailedToLoad exponen el mismo código como número.

| Parámetro         | Tipo                                            | Descripción                        |
| ------------- | ----------------------------------------------- | ---------------------------------- |
| **`options`** | <code><a href="#adoptions">AdOptions</a></code> | <a href="#adoptions">AdOptions</a> |

**Devuelve:** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

**Desde:** 1.1.2

--------------------


### showInterstitial(...)

```typescript
showInterstitial(options?: AdShowOptions | undefined) => Promise<void>
```

Muestra el anuncio intersticial cargado.

| Parámetro         | Tipo                                                    | Descripción                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | Opcional. Pasa {adId} para mostrar un anuncio específico, en lugar del anuncio más reciente. |

**Desde:** 1.1.2

--------------------


### addListener(InterstitialAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de carga del anuncio intersticial.

| Parámetro              | Tipo                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                          |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de carga correcta del anuncio intersticial.

| Parámetro              | Tipo                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>                     |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.Dismissed, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.Dismissed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de cierre del anuncio intersticial.

| Parámetro              | Tipo                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.Dismissed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                                  |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de presentación del anuncio intersticial.

| Parámetro              | Tipo                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                          |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.Showed, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.Showed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de presentación del anuncio intersticial.

| Parámetro              | Tipo                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.Showed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                               |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de ingresos por impresión del anuncio intersticial.

| Parámetro              | Tipo                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>               |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### prepareRewardVideoAd(...)

```typescript
prepareRewardVideoAd(options: RewardAdOptions) => Promise<AdLoadInfo>
```

Carga un anuncio bonificado y devuelve el identificador del bloque cargado.

Si el SDK no puede cargar el anuncio, se rechaza la promesa con el mensaje de error nativo y el campo `code` de tipo cadena. Los códigos dependen de la plataforma. Los eventos FailedToLoad exponen el mismo código como número.

| Parámetro         | Tipo                                                        | Descripción                                    |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| **`options`** | <code><a href="#rewardadoptions">RewardAdOptions</a></code> | <a href="#rewardadoptions">RewardAdOptions</a> |

**Devuelve:** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

**Desde:** 1.1.2

--------------------


### showRewardVideoAd(...)

```typescript
showRewardVideoAd(options?: AdShowOptions | undefined) => Promise<AdMobRewardItem>
```

Muestra el anuncio recompensado cargado y resuelve la promesa cuando el usuario obtiene la recompensa.

| Parámetro         | Tipo                                                    | Descripción                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | Opcional. Pasa {adId} para mostrar un anuncio específico, en lugar del anuncio más reciente. |

**Devuelve:** <code>Promise&lt;<a href="#admobrewarditem">AdMobRewardItem</a>&gt;</code>

**Desde:** 1.1.2

--------------------


### addListener(RewardAdPluginEvents.adClicked, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.adClicked, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los clics que registra el SDK de anuncios recompensados, incluso después de que se haya obtenido una recompensa. Un clic no indica que el usuario haya obtenido la recompensa.

| Parámetro              | Tipo                                                                            |
| ------------------ | ------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.adClicked</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                      |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de carga del anuncio recompensado.

| Parámetro              | Tipo                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>              |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de carga correcta del anuncio recompensado.

| Parámetro              | Tipo                                                                         |
| ------------------ | ---------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>         |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Rewarded, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Rewarded, listenerFunc: (reward: AdMobRewardItem) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos que indican que el usuario ha obtenido la recompensa.

| Parámetro              | Tipo                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Rewarded</a></code>   |
| **`listenerFunc`** | <code>(reward: <a href="#admobrewarditem">AdMobRewardItem</a>) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Dismissed, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Dismissed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de cierre del anuncio recompensado.

| Parámetro              | Tipo                                                                            |
| ------------------ | ------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Dismissed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                      |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de presentación del anuncio recompensado.

| Parámetro              | Tipo                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>              |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Showed, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Showed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de presentación del anuncio recompensado.

| Parámetro              | Tipo                                                                         |
| ------------------ | ---------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Showed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de ingresos por impresión del anuncio recompensado.

| Parámetro              | Tipo                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>   |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### prepareRewardInterstitialAd(...)

```typescript
prepareRewardInterstitialAd(options: RewardInterstitialAdOptions) => Promise<AdLoadInfo>
```

Carga un anuncio intersticial bonificado y devuelve el identificador del bloque cargado.

Si el SDK no puede cargar el anuncio, se rechaza la promesa con el mensaje de error nativo y el campo `code` de tipo cadena. Los códigos dependen de la plataforma. Los eventos FailedToLoad exponen el mismo código como número.

| Parámetro         | Tipo                                                                                | Descripción                                                            |
| ------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **`options`** | <code><a href="#rewardinterstitialadoptions">RewardInterstitialAdOptions</a></code> | <a href="#rewardinterstitialadoptions">RewardInterstitialAdOptions</a> |

**Devuelve:** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

**Desde:** 1.1.2

--------------------


### showRewardInterstitialAd(...)

```typescript
showRewardInterstitialAd(options?: AdShowOptions | undefined) => Promise<AdMobRewardInterstitialItem>
```

Muestra el anuncio intersticial recompensado cargado y resuelve la promesa cuando el usuario obtiene la recompensa.

| Parámetro         | Tipo                                                    | Descripción                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | Opcional. Pasa {adId} para mostrar un anuncio específico, en lugar del anuncio más reciente. |

**Devuelve:** <code>Promise&lt;<a href="#admobrewardinterstitialitem">AdMobRewardInterstitialItem</a>&gt;</code>

**Desde:** 1.1.2

--------------------


### addListener(RewardInterstitialAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de carga del anuncio intersticial recompensado.

| Parámetro              | Tipo                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                                      |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de carga correcta del anuncio intersticial recompensado.

| Parámetro              | Tipo                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>                                 |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Rewarded, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Rewarded, listenerFunc: (reward: AdMobRewardInterstitialItem) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos que indican que el usuario ha obtenido la recompensa.

| Parámetro              | Tipo                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Rewarded</a></code>   |
| **`listenerFunc`** | <code>(reward: <a href="#admobrewardinterstitialitem">AdMobRewardInterstitialItem</a>) =&gt; void</code> |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Dismissed, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Dismissed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de cierre del anuncio intersticial recompensado.

| Parámetro              | Tipo                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Dismissed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                                              |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de fallo de presentación del anuncio intersticial recompensado.

| Parámetro              | Tipo                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                                      |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Showed, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Showed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de presentación del anuncio intersticial recompensado.

| Parámetro              | Tipo                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Showed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                                           |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

Escucha los eventos de ingresos por impresión del anuncio intersticial recompensado.

| Parámetro              | Tipo                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>                           |

**Devuelve:** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### Interfaces


#### AdMobInitializationOptions

| Propiedad                               | Tipo                                                              | Descripción                                                                                                                                                                                                                                     | Valor predeterminado            | Desde la versión |
| ---------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`testingDevices`**               | <code>string[]</code>                                             | Identificadores de los dispositivos que se registrarán para pruebas cuando {@link <a href="#admobinitializationoptions">AdMobInitializationOptions.initializeForTesting</a>} sea `true`. Las solicitudes de estos dispositivos reciben anuncios de prueba y no generan tráfico no válido. |                    | 1.2.0 |
| **`initializeForTesting`**         | <code>boolean</code>                                              | Indica si se deben registrar como dispositivos de prueba los incluidos en {@link <a href="#admobinitializationoptions">AdMobInitializationOptions.testingDevices</a>}.                                                                                                                | <code>false</code> | 1.2.0 |
| **`tagForChildDirectedTreatment`** | <code>boolean</code>                                              | Para cumplir con la ley estadounidense de protección de la privacidad infantil en Internet (COPPA), existe una opción llamada tagForChildDirectedTreatment.                                                                                                                   |                    | 3.1.0 |
| **`tagForUnderAgeOfConsent`**      | <code>boolean</code>                                              | Al usar esta función, todas las solicitudes de anuncios posteriores incluirán el parámetro Tag For Users under the Age of Consent in Europe (TFUA), que identifica a los usuarios europeos que no alcanzan la edad de consentimiento.                                                                                                        |                    | 3.1.0 |
| **`maxAdContentRating`**           | <code><a href="#maxadcontentrating">MaxAdContentRating</a></code> | Clasificación máxima del contenido publicitario aplicable a todas las solicitudes. Se excluyen anuncios con una clasificación superior.                                                                                                                                                |                    | 3.1.0 |


#### TrackingAuthorizationStatusInterface

Estado actual de autorización de App Tracking Transparency en iOS.

| Propiedad         | Tipo                                                                     | Descripción                                                     |
| ------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| **`status`** | <code>'authorized' \| 'denied' \| 'notDetermined' \| 'restricted'</code> | Estado de autorización que comunica App Tracking Transparency. |


#### ApplicationMutedOptions

| Propiedad        | Tipo                 | Descripción                                                                                                                                                                                                                                                                                           | Desde la versión |
| ----------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`muted`** | <code>boolean</code> | Informa al SDK de que el audio de la aplicación está silenciado. Si el volumen comunicado es 0 o está silenciado, no se devuelven anuncios de vídeo que no puedan reproducirse sin sonido. Esto puede reducir el conjunto de anuncios de vídeo disponibles. | 4.1.1 |


#### ApplicationVolumeOptions

| Propiedad         | Tipo                                                                               | Descripción                                                                                                                                                                                                                                               | Desde la versión |
| ------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`volume`** | <code>0 \| 1 \| 0.1 \| 0.2 \| 0.3 \| 0.4 \| 0.5 \| 0.6 \| 0.7 \| 0.8 \| 0.9</code> | Si tu aplicación tiene controles propios de volumen para la música o los efectos de sonido, comunica el volumen de la aplicación al SDK de Google Mobile Ads. Los anuncios de vídeo podrán respetar ese ajuste. Usa un valor entre 0.0 (silencio) y 1.0 (volumen máximo). | 4.1.1 |


#### AdLoadInfo

Información devuelta cuando se carga correctamente un anuncio.

| Propiedad           | Tipo                | Descripción                      |
| -------------- | ------------------- | -------------------------------- |
| **`adUnitId`** | <code>string</code> | ID de la unidad publicitaria del anuncio cargado. |


#### AppOpenAdOptions

Opciones para cargar el anuncio de apertura de la aplicación.

| Propiedad       | Tipo                | Descripción                      |
| ---------- | ------------------- | -------------------------------- |
| **`adId`** | <code>string</code> | ID de la unidad de anuncio de apertura de la aplicación que se va a cargar. |


#### AdShowOptions

Opciones para seleccionar un anuncio cargado previamente y mostrarlo o inspeccionarlo.

| Propiedad       | Tipo                | Descripción                                                                                                            | Desde la versión |
| ---------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----- |
| **`adId`** | <code>string</code> | ID de la unidad publicitaria del anuncio preparado al que se dirige la operación. Si se omite, se usa el último anuncio preparado. | 8.0.1 |


#### PluginListenerHandle

| Propiedad         | Tipo                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


#### AdMobError

Error devuelto por el SDK de Google Mobile Ads.

| Propiedad          | Tipo                | Descripción                            |
| ------------- | ------------------- | -------------------------------------- |
| **`code`**    | <code>number</code> | Obtiene el código del error.                 |
| **`message`** | <code>string</code> | Obtiene el mensaje que describe el error. |


#### AdMobRevenueData

Ingresos publicitarios por impresión que se notifican en un evento de pago.

| Propiedad               | Tipo                                                          | Descripción                                                                                       |
| ------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **`adUnitId`**     | <code>string</code>                                           | ID de la unidad publicitaria asociada al evento de pago.                                                    |
| **`valueMicros`**  | <code>number</code>                                           | Valor del anuncio en millonésimas de unidad monetaria. Cada 1,000,000 de millonésimas equivale a una unidad monetaria.                          |
| **`currencyCode`** | <code>string</code>                                           | Código de moneda ISO 4217 de `valueMicros`.                                                     |
| **`precision`**    | <code><a href="#advalueprecision">AdValuePrecision</a></code> | Precisión del valor publicitario comunicado.                                                           |
| **`networkName`**  | <code>string</code>                                           | Nombre de la clase del adaptador de mediación que sirvió la impresión, o una cadena vacía si no está disponible. |
| **`impressionId`** | <code>string</code>                                           | Identificador de respuesta asociado con la impresión, o una cadena vacía si no está disponible.      |


#### BannerAdOptions

Opciones para mostrar un anuncio de banner.

Esta interfaz extiende <a href="#adoptions">AdOptions</a>.

| Propiedad                | Tipo                                                          | Descripción                                                                                                                                                             | Valor predeterminado                      | Desde la versión |
| ------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----- |
| **`adSize`**        | <code><a href="#banneradsize">BannerAdSize</a></code>         | Tamaño del banner que se mostrará.                                                                                                                                             | <code>ADAPTIVE_BANNER</code> | 3.0.0 |
| **`position`**      | <code><a href="#banneradposition">BannerAdPosition</a></code> | Posición en la que se muestra el banner.                                                                                                                             | <code>TOP_CENTER</code>      | 1.1.2 |
| **`adId`**          | <code>string</code>                                           | ID de la unidad publicitaria que se va a cargar.                                                                                                                                                 |                              | 1.1.2 |
| **`isTesting`**     | <code>boolean</code>                                          | Indica si se solicita un anuncio de prueba.                                                                                                                                           | <code>false</code>           | 1.1.2 |
| **`margin`**        | <code>number</code>                                           | Margen del banner en unidades lógicas de pantalla (dp en Android y puntos en iOS). Para `BOTTOM_CENTER` corresponde al margen inferior y para `TOP_CENTER`, al superior. | <code>0</code>               | 1.1.2 |
| **`npa`**           | <code>boolean</code>                                          | Indica si se solicitan anuncios no personalizados.                                                                                                                                | <code>false</code>           | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code>                                          | Indica si el anuncio a pantalla completa se mostrará en modo inmersivo en Android.                                                                                                       |                              | 7.0.3 |


#### AdMobBannerSize

Dimensiones visibles del banner en unidades lógicas de pantalla (dp en Android y puntos en iOS). Un banner oculto, eliminado o que no se ha podido cargar puede indicar `0` en ambas dimensiones.

| Propiedad         | Tipo                | Descripción                  |
| ------------ | ------------------- | ---------------------------- |
| **`width`**  | <code>number</code> | Anchura del banner mostrado.  |
| **`height`** | <code>number</code> | Altura del banner mostrado. |


#### AdmobConsentInfo

| Propiedad                                  | Tipo                                                                                        | Descripción                                           | Desde la versión |
| ------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----- |
| **`status`**                          | <code><a href="#admobconsentstatus">AdmobConsentStatus</a></code>                           | Estado de consentimiento del usuario.                       | 5.0.0 |
| **`isConsentFormAvailable`**          | <code>boolean</code>                                                                        | El valor `true` indica que hay un formulario de consentimiento disponible. El valor contrario indica que no lo hay. | 5.0.0 |
| **`canRequestAds`**                   | <code>boolean</code>                                                                        | Si es `true`, se puede mostrar un anuncio.                         | 7.0.3 |
| **`privacyOptionsRequirementStatus`** | <code><a href="#privacyoptionsrequirementstatus">PrivacyOptionsRequirementStatus</a></code> | Estado que indica si se deben ofrecer opciones de privacidad al usuario.       | 7.0.3 |


#### AdmobConsentRequestOptions

| Propiedad                          | Tipo                                                                              | Descripción                                                                                                  | Valor predeterminado            | Desde la versión |
| ----------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------ | ----- |
| **`debugGeography`**          | <code><a href="#admobconsentdebuggeography">AdmobConsentDebugGeography</a></code> | Configura la ubicación simulada de depuración para probar el consentimiento en el entorno local.                                                        |                    | 5.0.0 |
| **`testDeviceIdentifiers`**   | <code>string[]</code>                                                             | Lista de ID de dispositivos de prueba permitidos. En iOS, el ID puede cambiar si se desinstala y se vuelve a instalar la aplicación. |                    | 5.0.0 |
| **`tagForUnderAgeOfConsent`** | <code>boolean</code>                                                              | Establece `true` para ofrecer al usuario la opción de aceptar anuncios personalizados.                     | <code>false</code> | 5.0.0 |


#### AdOptions

Opciones comunes para solicitar anuncios.

| Propiedad                | Tipo                 | Descripción                                                                                                                                                             | Valor predeterminado            | Desde la versión |
| ------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`adId`**          | <code>string</code>  | ID de la unidad publicitaria que se va a cargar.                                                                                                                                                 |                    | 1.1.2 |
| **`isTesting`**     | <code>boolean</code> | Indica si se solicita un anuncio de prueba.                                                                                                                                           | <code>false</code> | 1.1.2 |
| **`margin`**        | <code>number</code>  | Margen del banner en unidades lógicas de pantalla (dp en Android y puntos en iOS). Para `BOTTOM_CENTER` corresponde al margen inferior y para `TOP_CENTER`, al superior. | <code>0</code>     | 1.1.2 |
| **`npa`**           | <code>boolean</code> | Indica si se solicitan anuncios no personalizados.                                                                                                                                | <code>false</code> | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code> | Indica si el anuncio a pantalla completa se mostrará en modo inmersivo en Android.                                                                                                       |                    | 7.0.3 |


#### RewardAdOptions

Opciones para cargar el anuncio recompensado.

| Propiedad                | Tipo                                                                                                                                                                                                     | Descripción                                                                                                                                                             | Valor predeterminado            | Desde la versión |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`ssv`**           | <code><a href="#atleastone">AtLeastOne</a>&lt;{ /** * A user identifier passed to the SSV callback. */ userId: string; /** * Custom data passed to the SSV callback. */ customData: string; }&gt;</code> | Opciones de verificación en el servidor del anuncio recompensado. Proporciona al menos uno de los valores `userId` o `customData`.                                                                 |                    |       |
| **`adId`**          | <code>string</code>                                                                                                                                                                                      | ID de la unidad publicitaria que se va a cargar.                                                                                                                                                 |                    | 1.1.2 |
| **`isTesting`**     | <code>boolean</code>                                                                                                                                                                                     | Indica si se solicita un anuncio de prueba.                                                                                                                                           | <code>false</code> | 1.1.2 |
| **`margin`**        | <code>number</code>                                                                                                                                                                                      | Margen del banner en unidades lógicas de pantalla (dp en Android y puntos en iOS). Para `BOTTOM_CENTER` corresponde al margen inferior y para `TOP_CENTER`, al superior. | <code>0</code>     | 1.1.2 |
| **`npa`**           | <code>boolean</code>                                                                                                                                                                                     | Indica si se solicitan anuncios no personalizados.                                                                                                                                | <code>false</code> | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code>                                                                                                                                                                                     | Indica si el anuncio a pantalla completa se mostrará en modo inmersivo en Android.                                                                                                       |                    | 7.0.3 |


#### AdMobRewardItem

Recompensa que obtiene el usuario tras ver un anuncio recompensado.

| Propiedad         | Tipo                | Descripción                                      |
| ------------ | ------------------- | ------------------------------------------------ |
| **`type`**   | <code>string</code> | Tipo de recompensa configurado para la unidad publicitaria. |
| **`amount`** | <code>number</code> | Cantidad de la recompensa que ha obtenido el usuario.            |


#### RewardInterstitialAdOptions

Opciones para cargar el anuncio intersticial recompensado.

| Propiedad                | Tipo                                                                                                                                                                                                     | Descripción                                                                                                                                                             | Valor predeterminado            | Desde la versión |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`ssv`**           | <code><a href="#atleastone">AtLeastOne</a>&lt;{ /** * A user identifier passed to the SSV callback. */ userId: string; /** * Custom data passed to the SSV callback. */ customData: string; }&gt;</code> | Opciones de verificación en el servidor del anuncio intersticial recompensado. Proporciona al menos uno de los valores `userId` o `customData`.                                                    |                    |       |
| **`adId`**          | <code>string</code>                                                                                                                                                                                      | ID de la unidad publicitaria que se va a cargar.                                                                                                                                                 |                    | 1.1.2 |
| **`isTesting`**     | <code>boolean</code>                                                                                                                                                                                     | Indica si se solicita un anuncio de prueba.                                                                                                                                           | <code>false</code> | 1.1.2 |
| **`margin`**        | <code>number</code>                                                                                                                                                                                      | Margen del banner en unidades lógicas de pantalla (dp en Android y puntos en iOS). Para `BOTTOM_CENTER` corresponde al margen inferior y para `TOP_CENTER`, al superior. | <code>0</code>     | 1.1.2 |
| **`npa`**           | <code>boolean</code>                                                                                                                                                                                     | Indica si se solicitan anuncios no personalizados.                                                                                                                                | <code>false</code> | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code>                                                                                                                                                                                     | Indica si el anuncio a pantalla completa se mostrará en modo inmersivo en Android.                                                                                                       |                    | 7.0.3 |


#### AdMobRewardInterstitialItem

Recompensa que obtiene el usuario tras ver un anuncio intersticial recompensado.

| Propiedad         | Tipo                | Descripción                                      |
| ------------ | ------------------- | ------------------------------------------------ |
| **`type`**   | <code>string</code> | Tipo de recompensa configurado para la unidad publicitaria. |
| **`amount`** | <code>number</code> | Cantidad de la recompensa que ha obtenido el usuario.            |


### Alias de tipos


#### AtLeastOne

<code>{[K in keyof T]: <a href="#pick">Pick</a>&lt;T, K&gt;}[keyof T]</code>


#### Pick

Selecciona de T las propiedades cuyas claves pertenecen a la unión K

<code>{
 [P in K]: T[P];
 }</code>


### Enumeraciones


#### MaxAdContentRating

| Miembros                | Valor                           | Descripción                                                 |
| ---------------------- | ------------------------------- | ----------------------------------------------------------- |
| **`General`**          | <code>'General'</code>          | Contenido apto para todos los públicos, incluidas las familias. |
| **`ParentalGuidance`** | <code>'ParentalGuidance'</code> | Contenido apto para la mayoría del público con orientación parental. |
| **`Teen`**             | <code>'Teen'</code>             | Contenido apto para adolescentes y adultos.              |
| **`MatureAudience`**   | <code>'MatureAudience'</code>   | Contenido apto únicamente para adultos.                 |


#### AppOpenAdPluginEvents

| Miembros            | Valor                                | Descripción                                                           |
| ------------------ | ------------------------------------ | --------------------------------------------------------------------- |
| **`Loaded`**       | <code>'appOpenAdLoaded'</code>       | Se emite cuando se ha cargado el anuncio de apertura de la aplicación.                                 |
| **`FailedToLoad`** | <code>'appOpenAdFailedToLoad'</code> | Se emite cuando no se puede cargar el anuncio de apertura de la aplicación.                              |
| **`Opened`**       | <code>'appOpenAdOpened'</code>       | Se emite cuando se muestra el anuncio de apertura de la aplicación.                                   |
| **`Closed`**       | <code>'appOpenAdClosed'</code>       | Se emite cuando se cierra el anuncio de apertura de la aplicación.                               |
| **`FailedToShow`** | <code>'appOpenAdFailedToShow'</code> | Se emite cuando no se puede mostrar el anuncio de apertura de la aplicación ya cargado.                        |
| **`AdImpression`** | <code>'appOpenAdImpression'</code>   | Emite los ingresos publicitarios por impresión cuando se registra un evento de pago. |


#### AdValuePrecision

| Miembros                 | Valor          | Descripción                                         |
| ----------------------- | -------------- | --------------------------------------------------- |
| **`Unknown`**           | <code>0</code> | Se desconoce la precisión del valor del anuncio.                  |
| **`Estimated`**         | <code>1</code> | El valor del anuncio se estima a partir de datos agregados.     |
| **`PublisherProvided`** | <code>2</code> | El editor ha proporcionado el valor del anuncio.         |
| **`Precise`**           | <code>3</code> | El valor del anuncio corresponde al importe exacto pagado por él. |


#### BannerAdSize

| Miembros                | Valor                           | Descripción                                                                                                              |
| ---------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **`BANNER`**           | <code>'BANNER'</code>           | Tamaño del banner de la Mobile Marketing Association (MMA): 320x50 píxeles independientes de la densidad.                                   |
| **`FULL_BANNER`**      | <code>'FULL_BANNER'</code>      | Formato de anuncio banner completo del Interactive Advertising Bureau (IAB), de 468x60 píxeles independientes de la densidad.                            |
| **`LARGE_BANNER`**     | <code>'LARGE_BANNER'</code>     | Tamaño de un banner grande: 320x100 píxeles independientes de la densidad.                                                               |
| **`MEDIUM_RECTANGLE`** | <code>'MEDIUM_RECTANGLE'</code> | Formato de anuncio rectángulo mediano del Interactive Advertising Bureau (IAB), de 300x250 píxeles independientes de la densidad.                      |
| **`LEADERBOARD`**      | <code>'LEADERBOARD'</code>      | Formato de anuncio leaderboard del Interactive Advertising Bureau (IAB), de 728x90 píxeles independientes de la densidad.                            |
| **`ADAPTIVE_BANNER`**  | <code>'ADAPTIVE_BANNER'</code>  | Banner adaptable que ocupa todo el ancho y ajusta la altura automáticamente.                                                           |
| **`SMART_BANNER`**     | <code>'SMART_BANNER'</code>     | Banner inteligente antiguo que se adapta al ancho de la pantalla. Se conserva por compatibilidad. Para nuevas integraciones, usa `ADAPTIVE_BANNER`. |


#### BannerAdPosition

| Miembros             | Valor                        | Descripción                                              |
| ------------------- | ---------------------------- | -------------------------------------------------------- |
| **`TOP_CENTER`**    | <code>'TOP_CENTER'</code>    | Coloca el banner en el centro del borde superior de la pantalla.    |
| **`CENTER`**        | <code>'CENTER'</code>        | Coloca el banner en el centro de la pantalla.        |
| **`BOTTOM_CENTER`** | <code>'BOTTOM_CENTER'</code> | Coloca el banner en el centro del borde inferior de la pantalla. |


#### BannerAdPluginEvents

| Miembros            | Valor                               | Descripción                                                           |
| ------------------ | ----------------------------------- | --------------------------------------------------------------------- |
| **`SizeChanged`**  | <code>"bannerAdSizeChanged"</code>  | Se emite cuando cambia el tamaño del banner mostrado.                         |
| **`Loaded`**       | <code>"bannerAdLoaded"</code>       | Se emite cuando se ha cargado el anuncio de banner.                                    |
| **`FailedToLoad`** | <code>"bannerAdFailedToLoad"</code> | Se emite cuando no se puede cargar el anuncio de banner.                                 |
| **`Opened`**       | <code>"bannerAdOpened"</code>       | Se emite cuando el banner abre una capa superpuesta después de que el usuario lo toca.          |
| **`Closed`**       | <code>"bannerAdClosed"</code>       | Se emite cuando se cierra la capa superpuesta del banner.                              |
| **`AdImpression`** | <code>"bannerAdImpression"</code>   | Se emite cuando se registra una impresión del banner.               |
| **`AdPaid`**       | <code>"bannerAdPaid"</code>         | Emite los ingresos publicitarios por impresión cuando se registra un evento de pago. |


#### AdmobConsentStatus

| Miembros            | Valor                       | Descripción                                                                           |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------- |
| **`NOT_REQUIRED`** | <code>'NOT_REQUIRED'</code> | No es necesario obtener el consentimiento del usuario.                                                            |
| **`OBTAINED`**     | <code>'OBTAINED'</code>     | Ya se ha obtenido el consentimiento del usuario.                                                        |
| **`REQUIRED`**     | <code>'REQUIRED'</code>     | Se requiere el consentimiento del usuario y aún no se ha obtenido.                                           |
| **`UNKNOWN`**      | <code>'UNKNOWN'</code>      | Estado de consentimiento desconocido. Llama a AdsConsent.requestInfoUpdate para actualizarlo. |


#### PrivacyOptionsRequirementStatus

| Miembros            | Valor                       | Descripción                                    |
| ------------------ | --------------------------- | ---------------------------------------------- |
| **`NOT_REQUIRED`** | <code>'NOT_REQUIRED'</code> | No es necesario ofrecer un acceso a las opciones de privacidad.   |
| **`REQUIRED`**     | <code>'REQUIRED'</code>     | Es obligatorio ofrecer un acceso a las opciones de privacidad.       |
| **`UNKNOWN`**      | <code>'UNKNOWN'</code>      | Se desconoce si es obligatorio ofrecer opciones de privacidad. |


#### AdmobConsentDebugGeography

| Miembros        | Valor          | Descripción                                                   |
| -------------- | -------------- | ------------------------------------------------------------- |
| **`DISABLED`** | <code>0</code> | Simulación geográfica de depuración desactivada.                                     |
| **`EEA`**      | <code>1</code> | Simula que los dispositivos de depuración están en el Espacio Económico Europeo (EEE).                |
| **`NOT_EEA`**  | <code>2</code> | Simula que los dispositivos de depuración están fuera del Espacio Económico Europeo (EEE).            |
| **`US`**       | <code>3</code> | Simula que los dispositivos de depuración están en un estado de EE. UU. sujeto a regulación. |
| **`OTHER`**    | <code>4</code> | Simula la ubicación OTHER para los dispositivos de depuración.           |


#### InterstitialAdPluginEvents

| Miembros            | Valor                                     | Descripción                                                           |
| ------------------ | ----------------------------------------- | --------------------------------------------------------------------- |
| **`Loaded`**       | <code>'interstitialAdLoaded'</code>       | Se emite cuando se ha cargado el anuncio intersticial y está listo para mostrarse.        |
| **`FailedToLoad`** | <code>'interstitialAdFailedToLoad'</code> | Se emite cuando no se puede cargar el anuncio intersticial.                          |
| **`Showed`**       | <code>'interstitialAdShowed'</code>       | Se emite cuando se muestra el anuncio intersticial.                               |
| **`FailedToShow`** | <code>'interstitialAdFailedToShow'</code> | Se emite cuando no se puede mostrar el anuncio intersticial ya cargado.                    |
| **`Dismissed`**    | <code>'interstitialAdDismissed'</code>    | Se emite cuando se cierra el anuncio intersticial.                           |
| **`AdImpression`** | <code>'interstitialAdImpression'</code>   | Emite los ingresos publicitarios por impresión cuando se registra un evento de pago. |


#### RewardAdPluginEvents

| Miembros            | Valor                                        | Descripción                                                                                                                                                        |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`adClicked`**    | <code>'onRewardedVideoAdClicked'</code>      | Se emite cuando el SDK registra un clic en un anuncio recompensado.                                                                                                               |
| **`Loaded`**       | <code>'onRewardedVideoAdLoaded'</code>       | Se emite cuando se ha cargado el anuncio recompensado y está listo para mostrarse.                                                                                                          |
| **`FailedToLoad`** | <code>'onRewardedVideoAdFailedToLoad'</code> | Se emite cuando no se puede cargar el anuncio recompensado.                                                                                                                            |
| **`Showed`**       | <code>'onRewardedVideoAdShowed'</code>       | Se emite cuando se muestra el anuncio recompensado.                                                                                                                                 |
| **`FailedToShow`** | <code>'onRewardedVideoAdFailedToShow'</code> | Se emite cuando no se puede mostrar el anuncio recompensado ya cargado.                                                                                                                     |
| **`Dismissed`**    | <code>'onRewardedVideoAdDismissed'</code>    | Se emite cuando se cierra un anuncio recompensado. El evento no indica si el usuario obtuvo una recompensa. Escucha también `Rewarded` antes de concedérsela. |
| **`Rewarded`**     | <code>'onRewardedVideoAdReward'</code>       | Se emite cuando el usuario obtiene la recompensa anunciada.                                                                                                                   |
| **`AdImpression`** | <code>'onRewardedVideoAdImpression'</code>   | Emite los ingresos publicitarios por impresión cuando se registra un evento de pago.                                                                                              |


#### RewardInterstitialAdPluginEvents

| Miembros            | Valor                                               | Descripción                                                                                                                                                                     |
| ------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`Loaded`**       | <code>'onRewardedInterstitialAdLoaded'</code>       | Se emite cuando se ha cargado el anuncio intersticial recompensado y está listo para mostrarse.                                                                                                          |
| **`FailedToLoad`** | <code>'onRewardedInterstitialAdFailedToLoad'</code> | Se emite cuando no se puede cargar el anuncio intersticial recompensado.                                                                                                                            |
| **`Showed`**       | <code>'onRewardedInterstitialAdShowed'</code>       | Se emite cuando se muestra el anuncio intersticial recompensado.                                                                                                                                 |
| **`FailedToShow`** | <code>'onRewardedInterstitialAdFailedToShow'</code> | Se emite cuando no se puede mostrar el anuncio intersticial recompensado ya cargado.                                                                                                                     |
| **`Dismissed`**    | <code>'onRewardedInterstitialAdDismissed'</code>    | Se emite cuando se cierra un anuncio intersticial recompensado. El evento no indica si el usuario obtuvo una recompensa. Escucha también `Rewarded` antes de concedérsela. |
| **`Rewarded`**     | <code>'onRewardedInterstitialAdReward'</code>       | Se emite cuando el usuario obtiene la recompensa anunciada.                                                                                                                                |
| **`AdImpression`** | <code>'onRewardedInterstitialAdImpression'</code>   | Emite los ingresos publicitarios por impresión cuando se registra un evento de pago.                                                                                                           |

</docgen-api>

## Canales de versiones preliminares

Una pull request abierta que ya no sea un borrador se puede publicar en npm con el dist-tag `beta` una vez que pasen los flujos de trabajo `Validation` y `Package Candidate`. El propietario del repositorio o un responsable de mantenimiento debe añadir un comentario que contenga únicamente lo siguiente:

```text
/beta
```

La solicitud autoriza únicamente la versión de SHA de la cabecera del request de pull que existía en el momento en que se agregó el comentario. El flujo de trabajo vuelve a validar el permiso del propietario o mantenedor y la versión de SHA de la cabecera inmediatamente antes de la publicación. Cualquier nuevo commit requiere que el proceso de CI sea aprobado nuevamente, y que haya un nuevo propietario o mantenedor que haga un comentario en `/beta`. Se admiten request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento. Los request de pull que cambien el flujo de trabajo de bloqueo de lanzamiento no pueden ser publicados en beta hasta que esos cambios se hayan implementado en `main`.

Las versiones beta usan `<base>-beta.pr<PR number>.sha<12-character SHA>`. El candidato se compila en un flujo de solo lectura que carece de credenciales de publicación en npm. El flujo de publicación con privilegios publica únicamente el artefacto de paquete inmutable que se ha validado y desactiva los scripts del ciclo de vida. Un fallo de notificación no invalida una publicación correcta en npm.

Cuando una solicitud de pull se fusiona en `main`, se publica automáticamente en `beta` solo después de que se logre el proceso de CI y el `Package Candidate` sea aceptado para esa commit específica. Las actualizaciones directas a `main` no publican un candidato.

Solo `npm run release` crea una etiqueta de lanzamiento. Las etiquetas estables `vX.Y.Z` se publican en npm `latest`; las etiquetas de revisión/prerelease se publican en `next`. Ni `beta` ni `next` cambian la etiqueta de distribución `latest` de npm.

## Licencia

Capacitor AdMob se distribuye bajo la [licencia MIT](./LICENSE).
<!-- /rdlabo-docs-omit -->
