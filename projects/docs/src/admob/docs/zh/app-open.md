---
title: "App Open Ads"
sourceRevision: "f51fbbaeae898550f5341aa74b1a943b2691f175f965fad7c99a774dd439de04"
---
# App Open Ads

这些广告会在应用打开时显示，旨在吸引用户的注意力。用户可以随时关闭这些广告。Google 为[Android 系统](https://developers.google.com/admob/android/app-open)和[iOS 系统](https://developers.google.com/admob/ios/app-open)提供的应用打开广告指南中详细说明了这种广告的形式。

请在执行[初始化](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration)和[同意操作](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)之后进行调用。请提前加载广告，并在展示之前确认广告已加载完毕。在等待广告加载的过程中，请不要无限期地阻止应用的启动。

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

不存在`isTesting`这个标志；在开发过程中，请将`adId`设置为 Google 的[应用开放广告单元](https://developers.google.com/admob/android/test-ads#demo_ad_units)。

可以使用`Closed`事件来恢复应用的流程，并开始加载下一个广告。

当没有向`showAppOpen()`或`isAppOpenLoaded()`传递`adId`时，将会显示最近加载过的广告。有关事件列表，请参见[广告事件](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events)。

开屏广告在加载四小时后过期。对于已过期的广告，`isAppOpenLoaded()` 返回 `{ value: false }`。请再次调用 `loadAppOpen()` 加载新广告后再展示。
