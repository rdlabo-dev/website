---
title: "广告事件"
sourceRevision: "c82642b160a974c1f99282a8699e9469e84db5f18a0d7e7b21513ab9f6383556"
---
# 广告事件

Google 会在每个格式页面的相关页面上列出这些生命周期回调函数的详细信息，例如[广告展示事件](https://developers.google.com/admob/android/banner#ad_events)。这个插件将这些功能以下表中的名称进行展示，而不是使用原生`AdListener`函数的名称。关于付费内容的收益情况，请参考[广告展示相关的收入](https://developers.google.com/admob/android/impression-level-ad-revenue)（[iOS 版](https://developers.google.com/admob/ios/impression-level-ad-revenue)）。

在加载或显示广告之前先注册听众信息，这样就不会错过第一次的生命周期事件和展示事件。

## 添加和移除监听器

`AdMob.addListener`返回一个处理对象。需要等待该注册操作完成之后，在所属屏幕被销毁时调用`remove()`方法。

```ts
import { AdMob, BannerAdPluginEvents } from '@capacitor-community/admob';

const handle = await AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
  console.log('Banner loaded');
});

await handle.remove();
```

<!-- !::PluginListenerHandle:: -->

## 常见生命周期事件

| 事件                     | 触发时机                                           |
| ------------------------- | ------------------------------------------------------ |
| `Loaded`                  | 广告加载完成，可以展示。          |
| `FailedToLoad`            | 广告加载失败。详情见 `AdMobError`。 |
| `Showed` / `Opened`       | 广告开始对用户可见。                     |
| `FailedToShow`            | 已加载的广告展示失败。                         |
| `Dismissed` / `Closed`    | 用户关闭了全屏广告或覆盖层。         |
| `adClicked`               | SDK 记录到激励广告点击（自 8.2.0 起）。 |
| `Rewarded`                | 用户获得了广告承诺的奖励。                 |
| `SizeChanged`             | 横幅尺寸发生变化。                             |
| `AdImpression` / `AdPaid` | 记录了一次广告展示。收入事件请见下文。  |

## 错误

`FailedToLoad`和`FailedToShow`等事件监听器会接收到`AdMobError`类型的错误信息。这些错误代码都是与特定平台相关的数值。从 8.2.0 版本开始，当 SDK 在加载广告时出现失败时，也会返回相同的错误代码；而 iOS 平台上的加载失败事件则会显示具体的错误代码，而不是默认的`0`。

<!-- !::AdMobError:: -->

## 单次展示收入

全屏广告格式通过 `AdImpression` 事件发送 `AdMobRevenueData`。横幅广告通过 `AdPaid` 发送相同的数据。横幅的 `AdImpression` 事件不附带数据，仅表示已记录一次展示。

`valueMicros` 是整数，表示按 `currencyCode` 指定的货币计价的金额，单位为该货币单位的百万分之一。除以 `1_000_000` 即可换算为货币单位。8.2.0 版本修正了 iOS 的换算。如果你的分析逻辑曾对旧值进行补偿，请参阅[迁移指南](https://docs.rdlabo.dev/projects/capacitor-admob/docs/migration)。

<!-- !::AdMobRevenueData:: -->

## 各广告格式指南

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
