---
title: "Banner Ads"
sourceRevision: "ab3604a28e3a1ac57ea9fddc6e1478b44f01ca4570bd62334cf40359ec36621b"
---
# Banner Ads

横幅广告是一种矩形形式的广告，会占据应用界面的一部分空间。这些广告可以在用户使用应用时持续显示在屏幕上，通常位于页面的顶部或底部。Google 为[Android 系统](https://developers.google.com/admob/android/banner)和[iOS 系统](https://developers.google.com/admob/ios/banner)设计的横幅广告模板详细说明了这种广告形式的布局方式。

请在[初始化](https://docs.rdlabo.dev/projects/capacitor-admob/docs/configuration)和[取得同意](https://docs.rdlabo.dev/projects/capacitor-admob/docs/consent)之后调用。插件将横幅绘制在原生屏幕上、Web 视图的上方。请在调用 `showBanner` 之前注册监听器，以免错过首次加载和尺寸事件。

```ts
import {
  AdMob,
  AdMobBannerSize,
  AdMobRevenueData,
  BannerAdOptions,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
} from '@capacitor-community/admob';

const handles = await Promise.all([
  AdMob.addListener(BannerAdPluginEvents.Loaded, () => {
    console.log('Banner loaded');
  }),
  AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size: AdMobBannerSize) => {
    console.log('Banner size', size.width, size.height);
    // 根据 size.height 为布局预留空间，详见下一节。
  }),
  AdMob.addListener(BannerAdPluginEvents.FailedToLoad, (error) => {
    console.error(error);
  }),
  AdMob.addListener(BannerAdPluginEvents.AdPaid, (data: AdMobRevenueData) => {
    // 将每次广告展示的收入发送给分析服务提供商。
    console.log(data);
  }),
]);

const options: BannerAdOptions = {
  adId: 'YOUR_AD_UNIT_ID',
  adSize: BannerAdSize.ADAPTIVE_BANNER,
  position: BannerAdPosition.BOTTOM_CENTER,
  margin: 0,
  // isTesting: true,
  // npa: true,
};
await AdMob.showBanner(options);
```

<!-- !::showBanner:: -->

<!-- !::BannerAdOptions:: -->

<!-- !::BannerAdSize:: -->

<!-- !::BannerAdPosition:: -->

## 预留空间以免横幅遮挡内容

横幅广告由原生界面绘制在 WebView 上方，HTML 布局不会自动让出空间。请按 `size.height`（逻辑像素）为根元素预留空间。`BOTTOM_CENTER` 在底部设置内边距或外边距，`TOP_CENTER` 则在顶部设置。

```html
<main id="content">Your app</main>
```

```ts
import { AdMob, BannerAdPluginEvents } from '@capacitor-community/admob';

const content = document.getElementById('content');

await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => {
  if (!content) {
    return;
  }
  content.style.paddingBottom = size.height > 0 ? `${size.height}px` : '';
});
```

当该元素的高度为`0`时（即该元素被隐藏、移除或失效），则清除其内嵌内容。将这一思路应用到框架中任何占据 WebView 空间的元素上。

关于`isTesting`的相关信息，请参见[测试部分](https://docs.rdlabo.dev/projects/capacitor-admob/docs/testing)。

## 生命周期

- `hideBanner()` 暂时隐藏当前横幅。
- `resumeBanner()` 重新展示已隐藏的横幅。
- 调用`removeBanner()`会删除该横幅。需要的话，可以再次调用`showBanner()`来创建一个新的横幅。

<!-- !::hideBanner:: -->

<!-- !::resumeBanner:: -->

<!-- !::removeBanner:: -->

在持有监听器的页面销毁时释放监听器：

```ts
for (const handle of handles) {
  await handle.remove();
}
await AdMob.removeBanner();
```

横幅广告通过 `BannerAdPluginEvents.AdPaid` 报告每次展示带来的收入。全屏广告通过各自的 `AdImpression` 事件发出相同类型的 `AdMobRevenueData`。详见[广告事件](https://docs.rdlabo.dev/projects/capacitor-admob/docs/events)。

若要移动 Android 上的现有横幅广告，请再次调用 `showBanner()`，使用相同的广告单元和请求选项，传入新的 `position` 或 `margin`。即使省略 `adSize`，也会保留当前尺寸。只改变布局时，当前广告会保留，调用直接完成，不会重新请求广告。移动时请保持请求选项（例如 `npa`）一致。若再次调用 `showBanner()` 时布局未变，或请求选项有变化，仍会按既有逻辑重新加载广告，不会创建第二个横幅。如果没有通过 `prepareBanner()` 预加载匹配的横幅，请先调用 `removeBanner()` 再切换广告尺寸或广告单元。

## 加载自适应横幅前预留空间

计算在不创建横幅或发送广告请求的情况下预期的展示尺寸。

```ts
const { height } = await AdMob.getAdaptiveBannerSize();
content.style.paddingBottom = `${height}px`;
await AdMob.showBanner(options);
```

默认宽度是计入安全区域后当前可用的宽度，使用与 `showBanner()` 计算自适应横幅宽度相同的 SDK 算法。尺寸以逻辑像素表示，在 Android 上为 dp，在 iOS 上为点。设备旋转或可用宽度变化后，请重新计算，并继续使用 `SizeChanged` 获取实际显示尺寸。

可选参数 `{ width: 300 }` 用于按指定的逻辑像素宽度计算尺寸，不会改变 `showBanner()` 使用的宽度。宽度无效时，调用会被拒绝。此计算功能适用于 Android 和 iOS；Web 实现会因该功能不可用而拒绝调用。

## 读取当前横幅尺寸

`getBannerSize()`函数返回横竖屏的显示尺寸，单位以逻辑像素表示。即使初始的尺寸更新事件未能成功触发，该函数依然能够给出正确的显示尺寸。该函数不会主动请求或显示广告。在加载过程中，或者当横幅被隐藏、移除或发生故障时，这两个尺寸值都将为零。

```ts
const { width, height } = await AdMob.getBannerSize();
```

继续关注`BannerAdPluginEvents.SizeChanged`事件，以了解后续的变化情况。

## 预加载但不展示

```ts
await AdMob.prepareBanner(options);
// 稍后，页面准备就绪时：
await AdMob.showBanner(options);
```

`prepareBanner()`函数在下次横幅加载时被调用，此时当前横幅仍然会显示。可以使用与`showBanner()`中相同的广告单元、尺寸以及请求参数来显示该横幅，而无需重新加载；横幅的位置和边距可能会有所不同。如果没有一个可重复使用的预加载横幅，那么`showBanner()`函数的运作方式将保持不变。

再次准备横幅会替换上一次的准备结果。`removeBanner()` 会清除当前显示的横幅和已准备好的横幅。如果尚未完成的准备操作被替换或移除，其 Promise 会被拒绝。在 iOS 上，显示新横幅时会移除旧横幅的视图。在 Android 上，宿主 Activity 销毁时会释放当前显示的横幅以及已准备好的横幅。

在准备过程中，会触发`Loaded`事件，但不会触发`SizeChanged`事件。当显示 banner 时，只有当其显示尺寸发生变化时，才会触发`SizeChanged`事件，而不会重复触发`Loaded`事件。
