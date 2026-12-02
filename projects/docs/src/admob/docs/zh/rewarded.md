---
title: "Rewarded Ads"
sourceRevision: "75b07af03f55314dc39c157e67ce1d9da91a5a6d455a0f80796e0e15bf6f81d1"
---
# Rewarded Ads

奖励式广告允许您通过用户与视频广告、可播放的广告或调查互动来获得应用内物品。Google 为[Android 系统](https://developers.google.com/admob/android/rewarded)和[iOS 系统](https://developers.google.com/admob/ios/rewarded)提供的奖励式广告说明详细介绍了这种形式的运作方式。

应按奖励流程处理激励广告，而不是按普通插屏广告处理。请在[初始化](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration)和[取得同意](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)后调用。仅可根据返回结果或 `Rewarded` 事件发放奖励，不能依据 `Dismissed` 发放。

用户获得奖励时，`showRewardVideoAd()` 和 `showRewardInterstitialAd()` 都会正常完成并返回奖励。如果用户在获得奖励前关闭广告，Promise 会以错误码 `REWARDED_AD_CANCELLED` 被拒绝。展示失败也会被拒绝，原生 SDK 的错误码因平台而异。请处理拒绝结果，以便在取消后恢复应用按钮和加载状态。现有 `Rewarded`、`Dismissed` 和 `FailedToShow` 事件仍会触发。关闭或失败后，需要先准备新广告再展示。

## 激励视频

在专门的奖励流程中使用激励广告。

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
// 使用此结果或 Rewarded 事件发放一次奖励，二者选其一。
console.log(rewardItem);
```

<!-- !::prepareRewardVideoAd:: -->

<!-- !::showRewardVideoAd:: -->

<!-- !::RewardAdOptions:: -->

<!-- !::AdMobRewardItem:: -->

当没有向`showRewardVideoAd()`传递`adId`时，将会显示最近准备好的广告。

### 点击事件（自 8.2.0 起）

展示激励广告前注册 `adClicked`。它转发 SDK 记录的点击，包括用户获得奖励后广告仍在展示期间的点击。点击本身不表示用户获得奖励；此事件也不适用于插屏激励广告。

```ts
const clickListener = await AdMob.addListener(RewardAdPluginEvents.adClicked, () => {
  console.log('Rewarded ad clicked');
});

// 当所属页面被销毁时：
await clickListener.remove();
```

### 准备多个广告

```ts
await AdMob.prepareRewardVideoAd({ adId: 'ca-app-pub-xxx/reward-1' });
await AdMob.prepareRewardVideoAd({ adId: 'ca-app-pub-xxx/reward-2' });

const reward = await AdMob.showRewardVideoAd({ adId: 'ca-app-pub-xxx/reward-1' });
```

## 插屏激励广告

插屏激励广告是在应用自然过渡时展示的全屏激励广告。与激励视频不同，用户不需要事先选择观看。详见 Google 的 [Android](https://developers.google.com/admob/android/rewarded-interstitial) 和 [iOS](https://developers.google.com/admob/ios/rewarded-interstitial) 插屏激励广告指南。

当奖励机制相关的功能属于应用中自然衔接的一部分时，建议使用奖励式插页广告。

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

关于`isTesting`的相关信息，请参见[测试部分](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing)。

## 服务端验证

服务端验证（SSV）可让后端核实用户已获得奖励。参见 Google 的 [SSV 文档](https://support.google.com/admob/answer/9603226)。回调仅由生产广告触发，测试广告不会调用 SSV 端点。

为了对`ssv`负载内容进行本地验证，你可以在`RewardAdPluginEvents.Rewarded`之后发送一个模拟请求。将`ENVIRONMENT_IS_DEVELOPMENT`替换为你的开发标志。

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

在 Android 上，将 `immersiveMode: true` 传给 `prepareRewardVideoAd()`，可在广告期间隐藏系统栏。应在准备广告时设置此选项，展示时设置无效；仅在宿主应用中隐藏系统栏不会配置 SDK 的广告 Activity。
