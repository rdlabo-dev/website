---
title: "Interstitial Ads"
sourceRevision: "d253aee1b5385f45627b88da3a943947028df5bf356333e74ae92abe4240e79d"
---
# Interstitial Ads

插页广告是一种全屏广告，会覆盖主应用的所有界面。这些广告可以在用户进行不同操作或切换游戏关卡时自动出现。用户可以点击跳过这些广告，或者直接返回到应用中。Google 为[Android 系统](https://developers.google.com/admob/android/interstitial)和[iOS 系统](https://developers.google.com/admob/ios/interstitial)设计的插页广告模板详细说明了其表现形式。

在用户不应获得应用内奖励的情况下，应使用此类广告。请在[初始化](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration)和[同意流程](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)之后调用此函数。提前准备好广告内容，先注册监听器，只有当广告内容准备就绪时才会显示它。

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

当没有传递`adId`参数给`showInterstitial()`函数时，将会显示最近准备好的广告。

## 准备多个广告

```ts
await AdMob.prepareInterstitial({ adId: 'ca-app-pub-xxx/interstitial-1' });
await AdMob.prepareInterstitial({ adId: 'ca-app-pub-xxx/interstitial-2' });

await AdMob.showInterstitial({ adId: 'ca-app-pub-xxx/interstitial-1' });
```

关于`isTesting`的相关信息，请参见[测试部分](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing)。

加载、显示、关闭和失败事件的完整列表见[广告事件](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events)。

已准备好的插页式广告会在一小时后过期。广告过期后调用 `showInterstitial()` 会收到 `AD_EXPIRED` 错误。请先准备新广告再重试。

## Android 沉浸模式

在`prepareInterstitial()`方法中设置`immersiveMode: true`，这样在广告显示时就可以隐藏 Android 系统的各种条带。不过，仅仅隐藏应用界面上的条带并不能实现 Google Mobile Ads SDK 所要求的独立广告展示效果。

```ts
await AdMob.prepareInterstitial({ adId: 'YOUR_AD_UNIT_ID', immersiveMode: true });
await AdMob.showInterstitial();
```

这一点同样适用于`prepareRewardVideoAd()`方法。在沉浸式模式下，系统栏由用户自行控制；广告的宽高比以及任何相关的边框设置则由 SDK 和创意文件来决定。用户仍然可以通过滑动屏幕来显示那些短暂出现的系统栏。
