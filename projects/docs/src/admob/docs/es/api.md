---
title: "API"
sourceRevision: "8df38a0f82a40427561ea517d78c0d33f5deff34539ebb398e16591449231128"
---
* [`initialize(...)`](#initialize)
* [`trackingAuthorizationStatus()`](#trackingauthorizationstatus)
* [`requestTrackingAuthorization()`](#requesttrackingauthorization)
* [`setApplicationMuted(...)`](#setapplicationmuted)
* [`setApplicationVolume(...)`](#setapplicationvolume)
* [`loadAppOpen(...)`](#loadappopen)
* [`showAppOpen(...)`](#showappopen)
* [`isAppOpenLoaded(...)`](#isappopenloaded)
* [`addListener(AppOpenAdPluginEvents.Loaded, ...)`](#addlistenerappopenadplugineventsloaded-)
* [`addListener(AppOpenAdPluginEvents.FailedToLoad, ...)`](#addlistenerappopenadplugineventsfailedtoload-)
* [`addListener(AppOpenAdPluginEvents.Opened, ...)`](#addlistenerappopenadplugineventsopened-)
* [`addListener(AppOpenAdPluginEvents.Closed, ...)`](#addlistenerappopenadplugineventsclosed-)
* [`addListener(AppOpenAdPluginEvents.FailedToShow, ...)`](#addlistenerappopenadplugineventsfailedtoshow-)
* [`addListener(AppOpenAdPluginEvents.AdImpression, ...)`](#addlistenerappopenadplugineventsadimpression-)
* [`showBanner(...)`](#showbanner)
* [`hideBanner()`](#hidebanner)
* [`resumeBanner()`](#resumebanner)
* [`removeBanner()`](#removebanner)
* [`prepareBanner(...)`](#preparebanner)
* [`getAdaptiveBannerSize(...)`](#getadaptivebannersize)
* [`getBannerSize()`](#getbannersize)
* [`addListener(BannerAdPluginEvents.SizeChanged, ...)`](#addlistenerbanneradplugineventssizechanged-)
* [`addListener(BannerAdPluginEvents.Loaded, ...)`](#addlistenerbanneradplugineventsloaded-)
* [`addListener(BannerAdPluginEvents.FailedToLoad, ...)`](#addlistenerbanneradplugineventsfailedtoload-)
* [`addListener(BannerAdPluginEvents.Opened, ...)`](#addlistenerbanneradplugineventsopened-)
* [`addListener(BannerAdPluginEvents.Closed, ...)`](#addlistenerbanneradplugineventsclosed-)
* [`addListener(BannerAdPluginEvents.AdImpression, ...)`](#addlistenerbanneradplugineventsadimpression-)
* [`addListener(BannerAdPluginEvents.AdPaid, ...)`](#addlistenerbanneradplugineventsadpaid-)
* [`requestConsentInfo(...)`](#requestconsentinfo)
* [`showPrivacyOptionsForm()`](#showprivacyoptionsform)
* [`showConsentForm()`](#showconsentform)
* [`resetConsentInfo()`](#resetconsentinfo)
* [`prepareInterstitial(...)`](#prepareinterstitial)
* [`showInterstitial(...)`](#showinterstitial)
* [`addListener(InterstitialAdPluginEvents.FailedToLoad, ...)`](#addlistenerinterstitialadplugineventsfailedtoload-)
* [`addListener(InterstitialAdPluginEvents.Loaded, ...)`](#addlistenerinterstitialadplugineventsloaded-)
* [`addListener(InterstitialAdPluginEvents.Dismissed, ...)`](#addlistenerinterstitialadplugineventsdismissed-)
* [`addListener(InterstitialAdPluginEvents.FailedToShow, ...)`](#addlistenerinterstitialadplugineventsfailedtoshow-)
* [`addListener(InterstitialAdPluginEvents.Showed, ...)`](#addlistenerinterstitialadplugineventsshowed-)
* [`addListener(InterstitialAdPluginEvents.AdImpression, ...)`](#addlistenerinterstitialadplugineventsadimpression-)
* [`prepareRewardVideoAd(...)`](#preparerewardvideoad)
* [`showRewardVideoAd(...)`](#showrewardvideoad)
* [`addListener(RewardAdPluginEvents.adClicked, ...)`](#addlistenerrewardadplugineventsadclicked-)
* [`addListener(RewardAdPluginEvents.FailedToLoad, ...)`](#addlistenerrewardadplugineventsfailedtoload-)
* [`addListener(RewardAdPluginEvents.Loaded, ...)`](#addlistenerrewardadplugineventsloaded-)
* [`addListener(RewardAdPluginEvents.Rewarded, ...)`](#addlistenerrewardadplugineventsrewarded-)
* [`addListener(RewardAdPluginEvents.Dismissed, ...)`](#addlistenerrewardadplugineventsdismissed-)
* [`addListener(RewardAdPluginEvents.FailedToShow, ...)`](#addlistenerrewardadplugineventsfailedtoshow-)
* [`addListener(RewardAdPluginEvents.Showed, ...)`](#addlistenerrewardadplugineventsshowed-)
* [`addListener(RewardAdPluginEvents.AdImpression, ...)`](#addlistenerrewardadplugineventsadimpression-)
* [`prepareRewardInterstitialAd(...)`](#preparerewardinterstitialad)
* [`showRewardInterstitialAd(...)`](#showrewardinterstitialad)
* [`addListener(RewardInterstitialAdPluginEvents.FailedToLoad, ...)`](#addlistenerrewardinterstitialadplugineventsfailedtoload-)
* [`addListener(RewardInterstitialAdPluginEvents.Loaded, ...)`](#addlistenerrewardinterstitialadplugineventsloaded-)
* [`addListener(RewardInterstitialAdPluginEvents.Rewarded, ...)`](#addlistenerrewardinterstitialadplugineventsrewarded-)
* [`addListener(RewardInterstitialAdPluginEvents.Dismissed, ...)`](#addlistenerrewardinterstitialadplugineventsdismissed-)
* [`addListener(RewardInterstitialAdPluginEvents.FailedToShow, ...)`](#addlistenerrewardinterstitialadplugineventsfailedtoshow-)
* [`addListener(RewardInterstitialAdPluginEvents.Showed, ...)`](#addlistenerrewardinterstitialadplugineventsshowed-)
* [`addListener(RewardInterstitialAdPluginEvents.AdImpression, ...)`](#addlistenerrewardinterstitialadplugineventsadimpression-)
* [Interfaces](#interfaces)
* [Alias de tipos](#type-aliases)
* [Enumeraciones](#enums)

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
