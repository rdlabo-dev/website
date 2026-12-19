---
title: "API"
sourceRevision: "8326a65afcfdb2d3ac44f96384302850315995d116565a3f82971c8b0545d304"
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
* [接口](#interfaces)
* [类型别名](#type-aliases)
* [枚举](#enums)

<!--Update the source file JSDoc comments and rerun docgen to update the docs below-->

### initialize(...)

```typescript
initialize(options?: AdMobInitializationOptions | undefined) => Promise<void>
```

初始化 Google Mobile Ads SDK。

| 参数         | 类型                                                                              | 说明                           |
| ------------- | --------------------------------------------------------------------------------- | ------------------------------------- |
| **`options`** | <code><a href="#admobinitializationoptions">AdMobInitializationOptions</a></code> | 可选的 SDK 初始化设置。 |

**起始版本：** 1.1.2

--------------------


### trackingAuthorizationStatus()

```typescript
trackingAuthorizationStatus() => Promise<TrackingAuthorizationStatusInterface>
```

在 iOS 14 及以上版本返回当前的 App Tracking Transparency 授权状态。在较早的 iOS 版本、Android 和 Web 上返回 `authorized`。

**返回值：** <code>Promise&lt;<a href="#trackingauthorizationstatusinterface">TrackingAuthorizationStatusInterface</a>&gt;</code>

**起始版本：** 3.1.0

--------------------


### requestTrackingAuthorization()

```typescript
requestTrackingAuthorization() => Promise<void>
```

在 iOS 14 或更高版本上请求 App Tracking Transparency 授权。在较早的 iOS 版本、Android 和 Web 上，不执行任何操作，Promise 正常完成。

**起始版本：** 5.2.0

--------------------


### setApplicationMuted(...)

```typescript
setApplicationMuted(options: ApplicationMutedOptions) => Promise<void>
```

向 Google Mobile Ads SDK 报告应用音频是否已静音。

| 参数         | 类型                                                                        |
| ------------- | --------------------------------------------------------------------------- |
| **`options`** | <code><a href="#applicationmutedoptions">ApplicationMutedOptions</a></code> |

**起始版本：** 4.1.1

--------------------


### setApplicationVolume(...)

```typescript
setApplicationVolume(options: ApplicationVolumeOptions) => Promise<void>
```

向 Google Mobile Ads SDK 报告应用音量。

| 参数         | 类型                                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| **`options`** | <code><a href="#applicationvolumeoptions">ApplicationVolumeOptions</a></code> |

**起始版本：** 4.1.1

--------------------


### loadAppOpen(...)

```typescript
loadAppOpen(options: AppOpenAdOptions) => Promise<AdLoadInfo>
```

加载开屏广告并返回已加载的广告单元 ID。

| 参数         | 类型                                                          |
| ------------- | ------------------------------------------------------------- |
| **`options`** | <code><a href="#appopenadoptions">AppOpenAdOptions</a></code> |

**返回值：** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

--------------------


### showAppOpen(...)

```typescript
showAppOpen(options?: AdShowOptions | undefined) => Promise<void>
```

展示已加载的开屏广告。

| 参数         | 类型                                                    | 说明                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | 可选功能。可以通过传递{adId}来显示特定的广告，而不是最新的广告。 |

--------------------


### isAppOpenLoaded(...)

```typescript
isAppOpenLoaded(options?: AdShowOptions | undefined) => Promise<{ value: boolean; }>
```

检查是否已加载开屏广告。

| 参数         | 类型                                                    | 说明                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | 可选。传入 adId 可检查指定的已准备广告；省略时检查最近准备的广告。 |

**返回：** <code>Promise&lt;{ value: boolean; }&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

监听开屏广告加载成功事件。

| 参数              | 类型                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>           |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听开屏广告加载失败事件。

| 参数              | 类型                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.Opened, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.Opened, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听开屏广告展示事件。

| 参数              | 类型                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.Opened</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                     |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.Closed, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.Closed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听开屏广告关闭事件。

| 参数              | 类型                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.Closed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                     |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听开屏广告展示失败事件。

| 参数              | 类型                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(AppOpenAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: AppOpenAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

监听开屏广告的单次展示收入事件。

| 参数              | 类型                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| **`eventName`**    | <code><a href="#appopenadpluginevents">AppOpenAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>     |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### showBanner(...)

```typescript
showBanner(options: BannerAdOptions) => Promise<void>
```

展示横幅广告。

| 参数         | 类型                                                        | 说明                        |
| ------------- | ----------------------------------------------------------- | ---------------------------------- |
| **`options`** | <code><a href="#banneradoptions">BannerAdOptions</a></code> | <a href="#adoptions">AdOptions</a> |

**起始版本：** 1.1.2

--------------------


### hideBanner()

```typescript
hideBanner() => Promise<void>
```

隐藏当前横幅而不销毁它。

**起始版本：** 1.1.2

--------------------


### resumeBanner()

```typescript
resumeBanner() => Promise<void>
```

重新展示先前隐藏的横幅。

**起始版本：** 1.1.2

--------------------


### removeBanner()

```typescript
removeBanner() => Promise<void>
```

销毁当前横幅并将其从屏幕移除。

**起始版本：** 1.1.2

--------------------


### prepareBanner(...)

```typescript
prepareBanner(options: BannerAdOptions) => Promise<void>
```

预加载下一个横幅，不改变当前展示内容。加载完成时 Promise 正常完成。调用 showBanner() 并传入匹配的选项即可展示。重新准备会替换前一次结果，removeBanner() 会取消准备。

| 参数         | 类型                                                        |
| ------------- | ----------------------------------------------------------- |
| **`options`** | <code><a href="#banneradoptions">BannerAdOptions</a></code> |

--------------------


### getAdaptiveBannerSize(...)

```typescript
getAdaptiveBannerSize(options?: { width?: number | undefined; } | undefined) => Promise<AdMobBannerSize>
```

计算锚定自适应横幅的尺寸，不会创建或加载广告。未指定宽度时，使用当前安全区域内的可用宽度。Android 以 dp 为单位，iOS 以点为单位。屏幕旋转或可用宽度改变后，请重新计算。此处显式指定的宽度不会改变 showBanner() 的展示尺寸。

| 参数         | 类型                             |
| ------------- | -------------------------------- |
| **`options`** | <code>{ width?: number; }</code> |

**返回值：** <code>Promise&lt;<a href="#admobbannersize">AdMobBannerSize</a>&gt;</code>

--------------------


### getBannerSize()

```typescript
getBannerSize() => Promise<AdMobBannerSize>
```

返回当前展示的横幅尺寸，Android 以 dp 为单位，iOS 以点为单位。加载前、已隐藏、已移除或失败时，各维度均返回零。此方法不会创建、加载或展示广告。

**返回值：** <code>Promise&lt;<a href="#admobbannersize">AdMobBannerSize</a>&gt;</code>

--------------------


### addListener(BannerAdPluginEvents.SizeChanged, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.SizeChanged, listenerFunc: (info: AdMobBannerSize) => void) => Promise<PluginListenerHandle>
```

监听已展示横幅的尺寸变化。

| 参数              | 类型                                                                              | 说明         |
| ------------------ | --------------------------------------------------------------------------------- | ------------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.SizeChanged</a></code> | bannerAdSizeChanged |
| **`listenerFunc`** | <code>(info: <a href="#admobbannersize">AdMobBannerSize</a>) =&gt; void</code>    |                     |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.Loaded, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听横幅广告加载成功事件。

| 参数              | 类型                                                                         | 说明    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.Loaded</a></code> | bannerAdLoaded |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |                |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.FailedToLoad, listenerFunc: (info: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听横幅广告加载失败事件。

| 参数              | 类型                                                                               | 说明          |
| ------------------ | ---------------------------------------------------------------------------------- | -------------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.FailedToLoad</a></code> | bannerAdFailedToLoad |
| **`listenerFunc`** | <code>(info: <a href="#admoberror">AdMobError</a>) =&gt; void</code>               |                      |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.Opened, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.Opened, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听横幅广告覆盖层打开事件。

| 参数              | 类型                                                                         | 说明    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.Opened</a></code> | bannerAdOpened |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |                |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.Closed, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.Closed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听横幅广告覆盖层关闭事件。

| 参数              | 类型                                                                         | 说明    |
| ------------------ | ---------------------------------------------------------------------------- | -------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.Closed</a></code> | bannerAdClosed |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |                |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.AdImpression, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听横幅广告的展示记录事件。

| 参数              | 类型                                                                               | 说明  |
| ------------------ | ---------------------------------------------------------------------------------- | ------------ |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.AdImpression</a></code> | AdImpression |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                         |              |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

**起始版本：** 3.0.0

--------------------


### addListener(BannerAdPluginEvents.AdPaid, ...)

```typescript
addListener(eventName: BannerAdPluginEvents.AdPaid, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

监听横幅广告的单次展示收入事件。

| 参数              | 类型                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#banneradpluginevents">BannerAdPluginEvents.AdPaid</a></code>     |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### requestConsentInfo(...)

```typescript
requestConsentInfo(options?: AdmobConsentRequestOptions | undefined) => Promise<AdmobConsentInfo>
```

请求用户同意状态信息

| 参数         | 类型                                                                              | 说明           |
| ------------- | --------------------------------------------------------------------------------- | --------------------- |
| **`options`** | <code><a href="#admobconsentrequestoptions">AdmobConsentRequestOptions</a></code> | ConsentRequestOptions |

**返回值：** <code>Promise&lt;<a href="#admobconsentinfo">AdmobConsentInfo</a>&gt;</code>

**起始版本：** 5.0.0

--------------------


### showPrivacyOptionsForm()

```typescript
showPrivacyOptionsForm() => Promise<void>
```

根据 GDPR 消息配置展示 Google 隐私选项表单。

**起始版本：** 7.0.3

--------------------


### showConsentForm()

```typescript
showConsentForm() => Promise<AdmobConsentInfo>
```

根据 GDPR 消息配置展示 Google 用户同意表单。

**返回值：** <code>Promise&lt;<a href="#admobconsentinfo">AdmobConsentInfo</a>&gt;</code>

**起始版本：** 5.0.0

--------------------


### resetConsentInfo()

```typescript
resetConsentInfo() => Promise<void>
```

重置 UMP SDK 状态。再次调用 requestConsentInfo，让用户可以修改同意设置。

**起始版本：** 5.0.0

--------------------


### prepareInterstitial(...)

```typescript
prepareInterstitial(options: AdOptions) => Promise<AdLoadInfo>
```

加载插屏广告并返回已加载的广告单元 ID。

在 SDK 加载过程中出现失败时，会收到包含原生错误信息的提示，同时还会看到一个字符串`code`作为错误代码。这些错误代码是特定于平台的；使用“FailedToLoad”事件可以像处理数字一样来处理这些错误代码。

| 参数         | 类型                                            | 说明                        |
| ------------- | ----------------------------------------------- | ---------------------------------- |
| **`options`** | <code><a href="#adoptions">AdOptions</a></code> | <a href="#adoptions">AdOptions</a> |

**返回值：** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

**起始版本：** 1.1.2

--------------------


### showInterstitial(...)

```typescript
showInterstitial(options?: AdShowOptions | undefined) => Promise<void>
```

展示已加载的插屏广告。

| 参数         | 类型                                                    | 说明                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | 可选功能。可以通过传递{adId}来显示特定的广告，而不是最新的广告。 |

**起始版本：** 1.1.2

--------------------


### addListener(InterstitialAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听插屏广告加载失败事件。

| 参数              | 类型                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                          |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

监听插屏广告加载成功事件。

| 参数              | 类型                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>                     |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.Dismissed, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.Dismissed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听插屏广告关闭事件。

| 参数              | 类型                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.Dismissed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                                  |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听插屏广告展示失败事件。

| 参数              | 类型                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                          |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.Showed, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.Showed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听插屏广告展示事件。

| 参数              | 类型                                                                                     |
| ------------------ | ---------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.Showed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                               |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(InterstitialAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: InterstitialAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

监听插屏广告的单次展示收入事件。

| 参数              | 类型                                                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#interstitialadpluginevents">InterstitialAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>               |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### prepareRewardVideoAd(...)

```typescript
prepareRewardVideoAd(options: RewardAdOptions) => Promise<AdLoadInfo>
```

加载激励广告并返回已加载的广告单元 ID。

在 SDK 加载过程中出现失败时，会收到包含原生错误信息的提示，同时还会看到一个字符串`code`作为错误代码。这些错误代码是特定于平台的；使用“FailedToLoad”事件可以像处理数字一样来处理这些错误代码。

| 参数         | 类型                                                        | 说明                                    |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| **`options`** | <code><a href="#rewardadoptions">RewardAdOptions</a></code> | <a href="#rewardadoptions">RewardAdOptions</a> |

**返回值：** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

**起始版本：** 1.1.2

--------------------


### showRewardVideoAd(...)

```typescript
showRewardVideoAd(options?: AdShowOptions | undefined) => Promise<AdMobRewardItem>
```

展示已加载的激励广告，当用户获得奖励时，Promise 正常完成。

| 参数         | 类型                                                    | 说明                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | 可选功能。可以通过传递{adId}来显示特定的广告，而不是最新的广告。 |

**返回值：** <code>Promise&lt;<a href="#admobrewarditem">AdMobRewardItem</a>&gt;</code>

**起始版本：** 1.1.2

--------------------


### addListener(RewardAdPluginEvents.adClicked, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.adClicked, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听激励广告 SDK 记录的点击，包括用户获得奖励后的点击。点击本身不表示用户已获得奖励。

| 参数              | 类型                                                                            |
| ------------------ | ------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.adClicked</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                      |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听激励广告加载失败事件。

| 参数              | 类型                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>              |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

监听激励广告加载成功事件。

| 参数              | 类型                                                                         |
| ------------------ | ---------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>         |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Rewarded, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Rewarded, listenerFunc: (reward: AdMobRewardItem) => void) => Promise<PluginListenerHandle>
```

监听用户获得奖励的事件。

| 参数              | 类型                                                                             |
| ------------------ | -------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Rewarded</a></code>   |
| **`listenerFunc`** | <code>(reward: <a href="#admobrewarditem">AdMobRewardItem</a>) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Dismissed, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Dismissed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听激励广告关闭事件。

| 参数              | 类型                                                                            |
| ------------------ | ------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Dismissed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                      |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听激励广告展示失败事件。

| 参数              | 类型                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>              |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.Showed, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.Showed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听激励广告展示事件。

| 参数              | 类型                                                                         |
| ------------------ | ---------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.Showed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                   |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: RewardAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

监听激励广告的单次展示收入事件。

| 参数              | 类型                                                                               |
| ------------------ | ---------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardadpluginevents">RewardAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>   |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### prepareRewardInterstitialAd(...)

```typescript
prepareRewardInterstitialAd(options: RewardInterstitialAdOptions) => Promise<AdLoadInfo>
```

加载一个带有奖励的插页广告，并返回已加载的广告单元 ID。

在 SDK 加载过程中出现失败时，会收到包含原生错误信息的提示，同时还会看到一个字符串`code`作为错误代码。这些错误代码是特定于平台的；使用“FailedToLoad”事件可以像处理数字一样来处理这些错误代码。

| 参数         | 类型                                                                                | 说明                                                            |
| ------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **`options`** | <code><a href="#rewardinterstitialadoptions">RewardInterstitialAdOptions</a></code> | <a href="#rewardinterstitialadoptions">RewardInterstitialAdOptions</a> |

**返回值：** <code>Promise&lt;<a href="#adloadinfo">AdLoadInfo</a>&gt;</code>

**起始版本：** 1.1.2

--------------------


### showRewardInterstitialAd(...)

```typescript
showRewardInterstitialAd(options?: AdShowOptions | undefined) => Promise<AdMobRewardInterstitialItem>
```

展示已加载的插屏激励广告，当用户获得奖励时，Promise 正常完成。

| 参数         | 类型                                                    | 说明                                                                            |
| ------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| **`options`** | <code><a href="#adshowoptions">AdShowOptions</a></code> | 可选功能。可以通过传递{adId}来显示特定的广告，而不是最新的广告。 |

**返回值：** <code>Promise&lt;<a href="#admobrewardinterstitialitem">AdMobRewardInterstitialItem</a>&gt;</code>

**起始版本：** 1.1.2

--------------------


### addListener(RewardInterstitialAdPluginEvents.FailedToLoad, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.FailedToLoad, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听插屏激励广告加载失败事件。

| 参数              | 类型                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.FailedToLoad</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                                      |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Loaded, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Loaded, listenerFunc: (info: AdLoadInfo) => void) => Promise<PluginListenerHandle>
```

监听插屏激励广告加载成功事件。

| 参数              | 类型                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Loaded</a></code> |
| **`listenerFunc`** | <code>(info: <a href="#adloadinfo">AdLoadInfo</a>) =&gt; void</code>                                 |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Rewarded, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Rewarded, listenerFunc: (reward: AdMobRewardInterstitialItem) => void) => Promise<PluginListenerHandle>
```

监听用户获得奖励的事件。

| 参数              | 类型                                                                                                     |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Rewarded</a></code>   |
| **`listenerFunc`** | <code>(reward: <a href="#admobrewardinterstitialitem">AdMobRewardInterstitialItem</a>) =&gt; void</code> |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Dismissed, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Dismissed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听插屏激励广告关闭事件。

| 参数              | 类型                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Dismissed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                                              |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.FailedToShow, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.FailedToShow, listenerFunc: (error: AdMobError) => void) => Promise<PluginListenerHandle>
```

监听插屏激励广告展示失败事件。

| 参数              | 类型                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.FailedToShow</a></code> |
| **`listenerFunc`** | <code>(error: <a href="#admoberror">AdMobError</a>) =&gt; void</code>                                      |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.Showed, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.Showed, listenerFunc: () => void) => Promise<PluginListenerHandle>
```

监听插屏激励广告展示事件。

| 参数              | 类型                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.Showed</a></code> |
| **`listenerFunc`** | <code>() =&gt; void</code>                                                                           |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### addListener(RewardInterstitialAdPluginEvents.AdImpression, ...)

```typescript
addListener(eventName: RewardInterstitialAdPluginEvents.AdImpression, listenerFunc: (data: AdMobRevenueData) => void) => Promise<PluginListenerHandle>
```

监听插屏激励广告的单次展示收入事件。

| 参数              | 类型                                                                                                       |
| ------------------ | ---------------------------------------------------------------------------------------------------------- |
| **`eventName`**    | <code><a href="#rewardinterstitialadpluginevents">RewardInterstitialAdPluginEvents.AdImpression</a></code> |
| **`listenerFunc`** | <code>(data: <a href="#admobrevenuedata">AdMobRevenueData</a>) =&gt; void</code>                           |

**返回值：** <code>Promise&lt;<a href="#pluginlistenerhandle">PluginListenerHandle</a>&gt;</code>

--------------------


### 接口


#### AdMobInitializationOptions

| 属性                               | 类型                                                              | 说明                                                                                                                                                                                                                                     | 默认值            | 起始版本 |
| ---------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`testingDevices`**               | <code>string[]</code>                                             | 当 {@link <a href="#admobinitializationoptions">AdMobInitializationOptions.initializeForTesting</a>} 为 `true` 时，注册为测试设备的设备 ID。这些设备的请求只会收到测试广告，不会产生无效流量。 |                    | 1.2.0 |
| **`initializeForTesting`**         | <code>boolean</code>                                              | 是否将 {@link <a href="#admobinitializationoptions">AdMobInitializationOptions.testingDevices</a>} 中的设备注册为测试设备。                                                                                                                | <code>false</code> | 1.2.0 |
| **`coarseLocationCollectionEnabled`** | <code>boolean</code> | 如果应用已获得位置权限，允许 Google Mobile Ads 在 Android 上为广告请求收集大致位置。此选项不会请求权限，在 iOS 上无效。 | <code>false</code> | 9.1.0 |
| **`tagForChildDirectedTreatment`** | <code>boolean</code>                                              | 为配合美国《儿童在线隐私保护法》(COPPA)，提供名为 tagForChildDirectedTreatment 的设置。                                                                                                                   |                    | 3.1.0 |
| **`tagForUnderAgeOfConsent`**      | <code>boolean</code>                                              | 启用此功能后，后续所有广告请求都将包含 Tag For Users under the Age of Consent in Europe (TFUA) 参数，用于标记欧洲未达同意年龄的用户。                                                                                                        |                    | 3.1.0 |
| **`maxAdContentRating`**           | <code><a href="#maxadcontentrating">MaxAdContentRating</a></code> | 适用于所有广告请求的最高内容分级。超出此级别的广告会被排除。                                                                                                                                                |                    | 3.1.0 |


#### TrackingAuthorizationStatusInterface

iOS 当前的 App Tracking Transparency 授权状态。

| 属性         | 类型                                                                     | 说明                                                     |
| ------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------- |
| **`status`** | <code>'authorized' \| 'denied' \| 'notDetermined' \| 'restricted'</code> | App Tracking Transparency 报告的授权状态。 |


#### ApplicationMutedOptions

| 属性        | 类型                 | 说明                                                                                                                                                                                                                                                                                           | 起始版本 |
| ----------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`muted`** | <code>boolean</code> | 通知 SDK 应用已静音。如果报告的应用音量为 0 或已静音，广告请求不会返回不适合静音展示的视频广告，可供投放的视频广告可能因此减少。 | 4.1.1 |


#### ApplicationVolumeOptions

| 属性         | 类型                                                                               | 说明                                                                                                                                                                                                                                               | 起始版本 |
| ------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| **`volume`** | <code>0 \| 1 \| 0.1 \| 0.2 \| 0.3 \| 0.4 \| 0.5 \| 0.6 \| 0.7 \| 0.8 \| 0.9</code> | 如果应用有自己的音量控制（例如单独设置音乐或音效音量），请将应用音量告知 Google Mobile Ads SDK，以便视频广告遵循该设置。支持的值从 0.0（静音）到 1.0（最大音量）。 | 4.1.1 |


#### AdLoadInfo

广告成功加载后返回的信息。

| 属性           | 类型                | 说明                      |
| -------------- | ------------------- | -------------------------------- |
| **`adUnitId`** | <code>string</code> | 已加载广告的广告单元 ID。 |


#### AppOpenAdOptions

加载开屏广告的选项。

| 属性       | 类型                | 说明                      |
| ---------- | ------------------- | -------------------------------- |
| **`adId`** | <code>string</code> | 要加载的开屏广告单元 ID。 |


#### AdShowOptions

选择先前加载的广告以进行展示或检查的选项。

| 属性       | 类型                | 说明                                                                                                            | 起始版本 |
| ---------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----- |
| **`adId`** | <code>string</code> | 指定操作目标的广告单元 ID，对应先前准备的广告。省略时使用最近准备的广告。 | 8.0.1 |


#### PluginListenerHandle

| 属性         | 类型                                      |
| ------------ | ----------------------------------------- |
| **`remove`** | <code>() =&gt; Promise&lt;void&gt;</code> |


#### AdMobError

Google Mobile Ads SDK 返回的错误。

| 属性          | 类型                | 说明                            |
| ------------- | ------------------- | -------------------------------------- |
| **`code`**    | <code>number</code> | 获取错误码。                 |
| **`message`** | <code>string</code> | 获取错误描述信息。 |


#### AdMobRevenueData

付费事件中报告的单次广告展示收入数据。

| 属性               | 类型                                                          | 说明                                                                                       |
| ------------------ | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| **`adUnitId`**     | <code>string</code>                                           | 与付费事件关联的广告单元 ID。                                                    |
| **`valueMicros`**  | <code>number</code>                                           | 以百万分之一货币单位表示的广告价值。1,000,000 个这样的单位等于一个货币单位。                          |
| **`currencyCode`** | <code>string</code>                                           | `valueMicros` 使用的 ISO 4217 货币代码。                                                     |
| **`precision`**    | <code><a href="#advalueprecision">AdValuePrecision</a></code> | 所报告广告价值的精度。                                                           |
| **`networkName`**  | <code>string</code>                                           | 提供这次广告展示的聚合适配器类名，不可用时为空字符串。 |
| **`impressionId`** | <code>string</code>                                           | 与该次广告展示关联的响应标识符，不可用时为空字符串。      |


#### BannerAdOptions

展示横幅广告的选项。

此接口继承 <a href="#adoptions">AdOptions</a>。

| 属性                | 类型                                                          | 说明                                                                                                                                                             | 默认值                      | 起始版本 |
| ------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----- |
| **`adSize`**        | <code><a href="#banneradsize">BannerAdSize</a></code>         | 要展示的横幅尺寸。                                                                                                                                             | <code>ADAPTIVE_BANNER</code> | 3.0.0 |
| **`position`**      | <code><a href="#banneradposition">BannerAdPosition</a></code> | 横幅展示位置。                                                                                                                             | <code>TOP_CENTER</code>      | 1.1.2 |
| **`adId`**          | <code>string</code>                                           | 要加载的广告单元 ID。                                                                                                                                                 |                              | 1.1.2 |
| **`isTesting`**     | <code>boolean</code>                                          | 是否请求测试广告。                                                                                                                                           | <code>false</code>           | 1.1.2 |
| **`margin`**        | <code>number</code>                                           | 以屏幕逻辑单位表示的横幅边距（Android 上为 dp，iOS 上为点）。对于 `BOTTOM_CENTER`，该值为下边距；对于 `TOP_CENTER`，则为上边距。 | <code>0</code>               | 1.1.2 |
| **`npa`**           | <code>boolean</code>                                          | 是否请求非个性化广告。                                                                                                                                | <code>false</code>           | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code>                                          | 在 Android 上是否以沉浸模式展示全屏广告。                                                                                                       |                              | 7.0.3 |


#### AdMobBannerSize

以屏幕逻辑单位表示的横幅展示尺寸（Android 上为 dp，iOS 上为点）。对于已隐藏、已移除或加载失败的横幅，宽度和高度均可能为 `0`。

| 属性         | 类型                | 说明                  |
| ------------ | ------------------- | ---------------------------- |
| **`width`**  | <code>number</code> | 已展示横幅的宽度。  |
| **`height`** | <code>number</code> | 已展示横幅的高度。 |


#### AdmobConsentInfo

| 属性                                  | 类型                                                                                        | 说明                                           | 起始版本 |
| ------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----- |
| **`status`**                          | <code><a href="#admobconsentstatus">AdmobConsentStatus</a></code>                           | 用户的同意状态。                       | 5.0.0 |
| **`isConsentFormAvailable`**          | <code>boolean</code>                                                                        | 为 `true` 表示有可用的同意表单，否则表示没有。 | 5.0.0 |
| **`canRequestAds`**                   | <code>boolean</code>                                                                        | 为 `true` 时可以展示广告。                         | 7.0.3 |
| **`privacyOptionsRequirementStatus`** | <code><a href="#privacyoptionsrequirementstatus">PrivacyOptionsRequirementStatus</a></code> | 指示是否必须向该用户提供隐私选项的状态。       | 7.0.3 |


#### AdmobConsentRequestOptions

| 属性                          | 类型                                                                              | 说明                                                                                                  | 默认值            | 起始版本 |
| ----------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------ | ----- |
| **`debugGeography`**          | <code><a href="#admobconsentdebuggeography">AdmobConsentDebugGeography</a></code> | 设置调试地理位置，以便在本地测试用户同意流程。                                                        |                    | 5.0.0 |
| **`testDeviceIdentifiers`**   | <code>string[]</code>                                                             | 允许的测试设备 ID 数组。在 iOS 上，卸载并重新安装应用后，ID 可能发生变化。 |                    | 5.0.0 |
| **`tagForUnderAgeOfConsent`** | <code>boolean</code>                                                              | 设为 `true` 可让用户选择是否同意展示个性化广告。                     | <code>false</code> | 5.0.0 |


#### AdOptions

请求广告的通用选项。

| 属性                | 类型                 | 说明                                                                                                                                                             | 默认值            | 起始版本 |
| ------------------- | -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`adId`**          | <code>string</code>  | 要加载的广告单元 ID。                                                                                                                                                 |                    | 1.1.2 |
| **`isTesting`**     | <code>boolean</code> | 是否请求测试广告。                                                                                                                                           | <code>false</code> | 1.1.2 |
| **`margin`**        | <code>number</code>  | 以屏幕逻辑单位表示的横幅边距（Android 上为 dp，iOS 上为点）。对于 `BOTTOM_CENTER`，该值为下边距；对于 `TOP_CENTER`，则为上边距。 | <code>0</code>     | 1.1.2 |
| **`npa`**           | <code>boolean</code> | 是否请求非个性化广告。                                                                                                                                | <code>false</code> | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code> | 在 Android 上是否以沉浸模式展示全屏广告。                                                                                                       |                    | 7.0.3 |


#### RewardAdOptions

加载激励广告的选项。

| 属性                | 类型                                                                                                                                                                                                     | 说明                                                                                                                                                             | 默认值            | 起始版本 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`ssv`**           | <code><a href="#atleastone">AtLeastOne</a>&lt;{ /** * A user identifier passed to the SSV callback. */ userId: string; /** * Custom data passed to the SSV callback. */ customData: string; }&gt;</code> | 激励广告的服务端验证选项。至少提供 `userId` 或 `customData` 中的一项。                                                                 |                    |       |
| **`adId`**          | <code>string</code>                                                                                                                                                                                      | 要加载的广告单元 ID。                                                                                                                                                 |                    | 1.1.2 |
| **`isTesting`**     | <code>boolean</code>                                                                                                                                                                                     | 是否请求测试广告。                                                                                                                                           | <code>false</code> | 1.1.2 |
| **`margin`**        | <code>number</code>                                                                                                                                                                                      | 以屏幕逻辑单位表示的横幅边距（Android 上为 dp，iOS 上为点）。对于 `BOTTOM_CENTER`，该值为下边距；对于 `TOP_CENTER`，则为上边距。 | <code>0</code>     | 1.1.2 |
| **`npa`**           | <code>boolean</code>                                                                                                                                                                                     | 是否请求非个性化广告。                                                                                                                                | <code>false</code> | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code>                                                                                                                                                                                     | 在 Android 上是否以沉浸模式展示全屏广告。                                                                                                       |                    | 7.0.3 |


#### AdMobRewardItem

用户观看激励广告后获得的奖励。

| 属性         | 类型                | 说明                                      |
| ------------ | ------------------- | ------------------------------------------------ |
| **`type`**   | <code>string</code> | 为广告单元配置的奖励类型。 |
| **`amount`** | <code>number</code> | 用户获得的奖励数量。            |


#### RewardInterstitialAdOptions

加载插屏激励广告的选项。

| 属性                | 类型                                                                                                                                                                                                     | 说明                                                                                                                                                             | 默认值            | 起始版本 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | ----- |
| **`ssv`**           | <code><a href="#atleastone">AtLeastOne</a>&lt;{ /** * A user identifier passed to the SSV callback. */ userId: string; /** * Custom data passed to the SSV callback. */ customData: string; }&gt;</code> | 插屏激励广告的服务端验证选项。至少提供 `userId` 或 `customData` 中的一项。                                                    |                    |       |
| **`adId`**          | <code>string</code>                                                                                                                                                                                      | 要加载的广告单元 ID。                                                                                                                                                 |                    | 1.1.2 |
| **`isTesting`**     | <code>boolean</code>                                                                                                                                                                                     | 是否请求测试广告。                                                                                                                                           | <code>false</code> | 1.1.2 |
| **`margin`**        | <code>number</code>                                                                                                                                                                                      | 以屏幕逻辑单位表示的横幅边距（Android 上为 dp，iOS 上为点）。对于 `BOTTOM_CENTER`，该值为下边距；对于 `TOP_CENTER`，则为上边距。 | <code>0</code>     | 1.1.2 |
| **`npa`**           | <code>boolean</code>                                                                                                                                                                                     | 是否请求非个性化广告。                                                                                                                                | <code>false</code> | 1.2.0 |
| **`immersiveMode`** | <code>boolean</code>                                                                                                                                                                                     | 在 Android 上是否以沉浸模式展示全屏广告。                                                                                                       |                    | 7.0.3 |


#### AdMobRewardInterstitialItem

用户观看插屏激励广告后获得的奖励。

| 属性         | 类型                | 说明                                      |
| ------------ | ------------------- | ------------------------------------------------ |
| **`type`**   | <code>string</code> | 为广告单元配置的奖励类型。 |
| **`amount`** | <code>number</code> | 用户获得的奖励数量。            |


### 类型别名


#### AtLeastOne

<code>{[K in keyof T]: <a href="#pick">Pick</a>&lt;T, K&gt;}[keyof T]</code>


#### Pick

从 T 中选取键属于联合类型 K 的属性。

<code>{
 [P in K]: T[P];
 }</code>


### 枚举


#### MaxAdContentRating

| 成员                | 值                           | 说明                                                 |
| ---------------------- | ------------------------------- | ----------------------------------------------------------- |
| **`General`**          | <code>'General'</code>          | 适合包括家庭在内的一般受众的内容。 |
| **`ParentalGuidance`** | <code>'ParentalGuidance'</code> | 适合大多数受众、建议由家长指导观看的内容。 |
| **`Teen`**             | <code>'Teen'</code>             | 适合青少年及以上年龄受众的内容。              |
| **`MatureAudience`**   | <code>'MatureAudience'</code>   | 仅适合成年受众的内容。                 |


#### AppOpenAdPluginEvents

| 成员            | 值                                | 说明                                                           |
| ------------------ | ------------------------------------ | --------------------------------------------------------------------- |
| **`Loaded`**       | <code>'appOpenAdLoaded'</code>       | 开屏广告已加载时触发。                                 |
| **`FailedToLoad`** | <code>'appOpenAdFailedToLoad'</code> | 开屏广告加载失败时触发。                              |
| **`Opened`**       | <code>'appOpenAdOpened'</code>       | 开屏广告展示时触发。                                   |
| **`Closed`**       | <code>'appOpenAdClosed'</code>       | 开屏广告关闭时触发。                               |
| **`FailedToShow`** | <code>'appOpenAdFailedToShow'</code> | 已加载的开屏广告无法展示时触发。                        |
| **`AdImpression`** | <code>'appOpenAdImpression'</code>   | 记录付费事件时，报告单次广告展示的收入数据。 |


#### AdValuePrecision

| 成员                 | 值          | 说明                                         |
| ----------------------- | -------------- | --------------------------------------------------- |
| **`Unknown`**           | <code>0</code> | 广告价值的精度未知。                  |
| **`Estimated`**         | <code>1</code> | 根据汇总数据估算广告价值。     |
| **`PublisherProvided`** | <code>2</code> | 广告价值由发布商提供。         |
| **`Precise`**           | <code>3</code> | 广告价值为该广告实际支付的准确金额。 |


#### BannerAdSize

| 成员                | 值                           | 说明                                                                                                              |
| ---------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **`BANNER`**           | <code>'BANNER'</code>           | Mobile Marketing Association (MMA) 定义的横幅广告尺寸（320x50 密度无关像素）。                                   |
| **`FULL_BANNER`**      | <code>'FULL_BANNER'</code>      | Interactive Advertising Bureau (IAB) 定义的全横幅广告尺寸（468x60 密度无关像素）。                            |
| **`LARGE_BANNER`**     | <code>'LARGE_BANNER'</code>     | 大型横幅广告尺寸（320x100 密度无关像素）。                                                               |
| **`MEDIUM_RECTANGLE`** | <code>'MEDIUM_RECTANGLE'</code> | Interactive Advertising Bureau (IAB) 定义的中矩形广告尺寸（300x250 密度无关像素）。                      |
| **`LEADERBOARD`**      | <code>'LEADERBOARD'</code>      | Interactive Advertising Bureau (IAB) 定义的排行榜横幅广告尺寸（728x90 密度无关像素）。                            |
| **`ADAPTIVE_BANNER`**  | <code>'ADAPTIVE_BANNER'</code>  | 宽度占满可用空间、高度自动适配的动态横幅。                                                           |
| **`SMART_BANNER`**     | <code>'SMART_BANNER'</code>     | 按屏幕宽度调整的旧式智能横幅，仅为兼容性保留。新集成请使用 `ADAPTIVE_BANNER`。 |


#### BannerAdPosition

| 成员             | 值                        | 说明                                              |
| ------------------- | ---------------------------- | -------------------------------------------------------- |
| **`TOP_CENTER`**    | <code>'TOP_CENTER'</code>    | 将横幅放在屏幕顶部中央。    |
| **`CENTER`**        | <code>'CENTER'</code>        | 将横幅放在屏幕中央。        |
| **`BOTTOM_CENTER`** | <code>'BOTTOM_CENTER'</code> | 将横幅放在屏幕底部中央。 |


#### BannerAdPluginEvents

| 成员            | 值                               | 说明                                                           |
| ------------------ | ----------------------------------- | --------------------------------------------------------------------- |
| **`SizeChanged`**  | <code>"bannerAdSizeChanged"</code>  | 已展示横幅的尺寸变化时触发。                         |
| **`Loaded`**       | <code>"bannerAdLoaded"</code>       | 横幅广告已加载时触发。                                    |
| **`FailedToLoad`** | <code>"bannerAdFailedToLoad"</code> | 横幅广告加载失败时触发。                                 |
| **`Opened`**       | <code>"bannerAdOpened"</code>       | 用户点击横幅并打开覆盖层时触发。          |
| **`Closed`**       | <code>"bannerAdClosed"</code>       | 横幅广告的覆盖层关闭时触发。                              |
| **`AdImpression`** | <code>"bannerAdImpression"</code>   | 记录到一次横幅广告展示时触发。               |
| **`AdPaid`**       | <code>"bannerAdPaid"</code>         | 记录付费事件时，报告单次广告展示的收入数据。 |


#### AdmobConsentStatus

| 成员            | 值                       | 说明                                                                           |
| ------------------ | --------------------------- | ------------------------------------------------------------------------------------- |
| **`NOT_REQUIRED`** | <code>'NOT_REQUIRED'</code> | 无需取得用户同意。                                                            |
| **`OBTAINED`**     | <code>'OBTAINED'</code>     | 已获得用户同意。                                                        |
| **`REQUIRED`**     | <code>'REQUIRED'</code>     | 需要取得用户同意，当前尚未获得。                                           |
| **`UNKNOWN`**      | <code>'UNKNOWN'</code>      | 同意状态未知。请调用 AdsConsent.requestInfoUpdate 更新状态。 |


#### PrivacyOptionsRequirementStatus

| 成员            | 值                       | 说明                                    |
| ------------------ | --------------------------- | ---------------------------------------------- |
| **`NOT_REQUIRED`** | <code>'NOT_REQUIRED'</code> | 无需提供隐私选项入口。   |
| **`REQUIRED`**     | <code>'REQUIRED'</code>     | 必须提供隐私选项入口。       |
| **`UNKNOWN`**      | <code>'UNKNOWN'</code>      | 是否必须提供隐私选项尚不明确。 |


#### AdmobConsentDebugGeography

| 成员        | 值          | 说明                                                   |
| -------------- | -------------- | ------------------------------------------------------------- |
| **`DISABLED`** | <code>0</code> | 已停用调试地理位置模拟。                                     |
| **`EEA`**      | <code>1</code> | 将调试设备的地理位置模拟为欧洲经济区（EEA）内。                |
| **`NOT_EEA`**  | <code>2</code> | 将调试设备的地理位置模拟为欧洲经济区（EEA）以外。            |
| **`US`**       | <code>3</code> | 将调试设备的地理位置模拟为美国受监管州。 |
| **`OTHER`**    | <code>4</code> | 将调试设备的地理位置模拟为 OTHER。           |


#### InterstitialAdPluginEvents

| 成员            | 值                                     | 说明                                                           |
| ------------------ | ----------------------------------------- | --------------------------------------------------------------------- |
| **`Loaded`**       | <code>'interstitialAdLoaded'</code>       | 插屏广告加载完成、可供展示时触发。        |
| **`FailedToLoad`** | <code>'interstitialAdFailedToLoad'</code> | 插屏广告加载失败时触发。                          |
| **`Showed`**       | <code>'interstitialAdShowed'</code>       | 插屏广告展示时触发。                               |
| **`FailedToShow`** | <code>'interstitialAdFailedToShow'</code> | 已加载的插屏广告无法展示时触发。                    |
| **`Dismissed`**    | <code>'interstitialAdDismissed'</code>    | 插屏广告关闭时触发。                           |
| **`AdImpression`** | <code>'interstitialAdImpression'</code>   | 记录付费事件时，报告单次广告展示的收入数据。 |


#### RewardAdPluginEvents

| 成员            | 值                                        | 说明                                                                                                                                                        |
| ------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **`adClicked`**    | <code>'onRewardedVideoAdClicked'</code>      | SDK 记录到激励广告点击时触发。                                                                                                               |
| **`Loaded`**       | <code>'onRewardedVideoAdLoaded'</code>       | 激励广告加载完成、可供展示时触发。                                                                                                          |
| **`FailedToLoad`** | <code>'onRewardedVideoAdFailedToLoad'</code> | 激励广告加载失败时触发。                                                                                                                            |
| **`Showed`**       | <code>'onRewardedVideoAdShowed'</code>       | 激励广告展示时触发。                                                                                                                                 |
| **`FailedToShow`** | <code>'onRewardedVideoAdFailedToShow'</code> | 已加载的激励广告无法展示时触发。                                                                                                                     |
| **`Dismissed`**    | <code>'onRewardedVideoAdDismissed'</code>    | 用户关闭激励广告时触发。此事件不表示用户已获得奖励，请另行监听 `Rewarded` 后再发放奖励。 |
| **`Rewarded`**     | <code>'onRewardedVideoAdReward'</code>       | 用户获得广告承诺的奖励时触发。                                                                                                                   |
| **`AdImpression`** | <code>'onRewardedVideoAdImpression'</code>   | 记录付费事件时，报告单次广告展示的收入数据。                                                                                              |


#### RewardInterstitialAdPluginEvents

| 成员            | 值                                               | 说明                                                                                                                                                                     |
| ------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`Loaded`**       | <code>'onRewardedInterstitialAdLoaded'</code>       | 插屏激励广告加载完成、可供展示时触发。                                                                                                          |
| **`FailedToLoad`** | <code>'onRewardedInterstitialAdFailedToLoad'</code> | 插屏激励广告加载失败时触发。                                                                                                                            |
| **`Showed`**       | <code>'onRewardedInterstitialAdShowed'</code>       | 插屏激励广告展示时触发。                                                                                                                                 |
| **`FailedToShow`** | <code>'onRewardedInterstitialAdFailedToShow'</code> | 已加载的插屏激励广告无法展示时触发。                                                                                                                     |
| **`Dismissed`**    | <code>'onRewardedInterstitialAdDismissed'</code>    | 用户关闭插屏激励广告时触发。此事件不表示用户已获得奖励，请另行监听 `Rewarded` 后再发放奖励。 |
| **`Rewarded`**     | <code>'onRewardedInterstitialAdReward'</code>       | 用户获得广告承诺的奖励时触发。                                                                                                                                |
| **`AdImpression`** | <code>'onRewardedInterstitialAdImpression'</code>   | 记录付费事件时，报告单次广告展示的收入数据。                                                                                                           |
