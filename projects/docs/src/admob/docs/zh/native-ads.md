---
title: "Native Ads"
sourceRevision: "8d030867fc679a87a306193b2bd883afa7e3ca628a534f6a168d9e877ce4e580"
---
# Native Ads

原生广告是通过该插件的 Google Mobile Ads SDK 来显示的。您的应用会预留一个 HTML 模板位置，并提供一个唯一的标识符；在 Kotlin 或 Swift 代码中，应用不会使用`NativeAdView`组件来展示广告，也不会使用 JavaScript 来渲染广告内容。

原生广告可以在 iOS 和 Android 平台上使用。目前，虚拟滚动功能尚未支持。原生广告会显示在 WebView 的上方，因此当用户点击广告区域时，可能无法正常滚动到 WebView 的滚动区域。虽然系统可以随着 WebView 的滚动来更新广告的显示位置，但这仍然无法解决初始手势操作时的问题。

浏览器和移动应用无法使用此功能。`NativeAdFeed.create()`方法会直接返回错误，而不会创建空的广告位。

## 创建信息流

初始化 AdMob 并取得用户同意后，为每个可见的信息流页面创建一个管理器。

```ts
import { NativeAdFeed, NativeAdPluginEvents, NativeAdTemplate } from '@capacitor-community/admob';

const nativeAds = await NativeAdFeed.create({
  feedId: 'home-feed',
  template: NativeAdTemplate.Medium,
  isTesting: true,
  style: {
    backgroundColor: '#ffffff',
    cornerRadius: 12,
    headlineColor: '#111827',
    callToActionBackgroundColor: '#2563eb',
  },
});

const paidHandle = await nativeAds.addListener(NativeAdPluginEvents.AdPaid, (event) => {
  console.log(event.slotKey, event.valueMicros, event.currencyCode);
});
```

在信息流标记中使用不依赖框架的元素。`slot-key` 必须标识逻辑广告项，不能使用数组下标或复用的 DOM 节点来标识。

```html
<capacitor-admob-native feed-id="home-feed" slot-key="sponsored-after-article-42"></capacitor-admob-native>
```

只有在应用 CSS 未指定高度时，元素才会为 `Medium` 预留 `320px`、为 `Small` 预留 `120px`。它会遵循应用设置的 `display: none` 和显式高度规则。`Small` 广告位不得小于 `120×120px`；`Medium` 广告位不得小于 `144×300px`。尺寸更小的广告位不会加载。这些是下限，并不能保证所有素材和字号都能放下。在 Android 上，如果实测媒体区域小于 `120×120dp`，`Medium` 将保持隐藏。请增大广告位，为文字、设备字体缩放和像素取整留出空间。不要对广告位高度做动画或动态测量。

`Small` 不含视频区域。如果 SDK 为此模板返回视频广告，加载会失败并触发 `NativeAdPluginEvents.FailedToLoad`（错误码 `-1`）；广告不会展示，也不会自动重试。提供视频广告的广告单元应使用 `Medium`。

如果某个框架不接受自定义元素，那么可以添加一个普通的元素来代替：

```ts
nativeAds.attach('sponsored-after-article-42', element);

// 在销毁元素或将其复用于另一个逻辑项之前：
nativeAds.detach(element);
```

随页面一同销毁管理器：

```ts
await paidHandle.remove();
await nativeAds.destroy();
```

## 虚拟滚动集成实验

使用稳定键管理生命周期，旨在方便今后用 Angular CDK 虚拟滚动、React Virtuoso 和 Vue Virtual Scroller 进行验证。以下集成示例供实验使用，尚未承诺支持：

- 将逻辑广告 ID 放置在`slot-key`中（适用于 Angular 绑定、React 的 prop/ref，或者 Vue 中的`:slot-key`）。切勿使用渲染后的索引值。
- 保持广告行的高度固定不变，并将这个高度纳入虚拟滚动器的元素尺寸计算中。
- 当图书馆回收某一行数据时，需要在使用新的键调用`attach`方法之前，先更新该键或调用`detach`方法。在加载新数据之前，插件会隐藏旧的数据。
- 建议使用单一的垂直滚动条结构。嵌套的滚动容器、水平虚拟列表、可移动的父元素以及动画化的行高度效果不在初始支持范围内。

对于 Angular 框架，需要在负责处理数据流的独立组件或 NgModule 中添加`CUSTOM_ELEMENTS_SCHEMA`配置项。然后，在虚拟行中绑定属性（而非属性值）：

```html
<capacitor-admob-native feed-id="home-feed" [attr.slot-key]="item.stableAdKey"></capacitor-admob-native>
```

通过 React，使用`createElement`可以安全地保留自定义的大写属性名称，而无需在插件中添加任何与框架相关的依赖项。

```tsx
import { createElement } from 'react';

const NativeAdRow = ({ slotKey }: { slotKey: string }) =>
  createElement('capacitor-admob-native', {
    'feed-id': 'home-feed',
    'slot-key': slotKey,
  });
```

对于 Vue 来说，需要在 Vue 编译器中将该标签标记为自定义元素，并绑定相应的稳定键：

```ts
// vite.config.ts
vue({
  template: {
    compilerOptions: {
      isCustomElement: (tag) => tag === 'capacitor-admob-native',
    },
  },
});
```

```html
<capacitor-admob-native feed-id="home-feed" :slot-key="item.stableAdKey" />
```

可以使用普通的 HTML 结构来实现`overflow: auto`效果，或者利用 Ionic 框架中的`ion-content`组件。在 Android 平台上，无需特别设置滚动相关的选项。广告会遵循固定的位置以及裁剪边界，但可能会在快速滚动时出现延迟。新的广告会在滚动状态稳定之后才加载进来。

每个信息流最多保留三个原生广告，包括仍已挂载但在屏幕外的广告位；多出的可见广告位需等待空位。同时最多只能有两个活跃管理器。广告不会自动刷新，加载失败也不会静默重试。仅在产品明确定义的重试或刷新时机调用 `reload(slotKey)`。已解除挂载的广告位仍会保留加载的广告，直至需要腾出容量；若需立即销毁，可调用 `release(slotKey)`，例如将元素移至刚加载的广告位后。

## 布局与覆盖层生命周期

在应用驱动的布局变化发生后，应调用`invalidateLayout()`方法。这类布局变化包括在不进行滚动操作的情况下移动插槽，比如展开手风琴式布局时。插槽大小的变化以及图像加载事件的触发都会被自动检测到。

原生广告会显示在 WebView 内容的上方，因此无法判断是否有 Ionic 模态窗口、弹出窗口、菜单、加载指示器或路由切换等操作占据了该位置。在显示覆盖层之前，应先隐藏广告内容；在覆盖层关闭后，再重新显示广告内容。

```ts
await nativeAds.pause();
await modal.present();
await modal.onDidDismiss();
nativeAds.resume();
```

在离开屏幕时调用`destroy()`方法。在显示覆盖层之前，需要等待`pause()`方法的执行完成；如果原生隐藏操作失败，则该方法会拒绝执行。`resume()`方法则会在视口稳定后，才再次显示可用的放置位置。`invalidateLayout()`方法同样只有在旧的放置位置被隐藏后，才会被执行。

## API

| 成员                                         | 用途                                                        |
| ---------------------------------------------- | -------------------------------------------------------------- |
| `NativeAdFeed.create(options)`                 | 启动原生信息流会话。除 iOS 和 Android 以外的平台会拒绝调用。 |
| `feedId`                                       | 自定义元素使用的规范化信息流标识符。         |
| `addListener(event, listener)`                 | 添加仅接收此信息流会话事件的监听器。                 |
| `attach(slotKey, element)` / `detach(element)` | 普通元素的高级生命周期控制。                    |
| `reload(slotKey)`                              | 显式移除并重新加载一个已注册的广告位。            |
| `release(slotKey)`                             | 销毁已解除挂载广告位上的广告，并移除该广告位记录。            |
| `pause(): Promise<void>` / `resume(): void`    | 显示 Web 覆盖层或页面处于非活跃状态时隐藏广告位。  |
| `invalidateLayout(): Promise<void>`            | 在应用触发布局重排后隐藏广告位并重新测量。       |
| `destroy()`                                    | 移除监听器并释放此会话的全部原生资源。    |

`NativeAdFeedOptions` 包含 `feedId`、`adId`、`template`、`style`、`isTesting`、`npa`、iOS 可选的 `scrollElement`、Android 的 `androidScrollSnapshot`，以及 `visibleArea`。设置 `isTesting: true` 可使用 Google 为相应平台提供的测试广告单元。展示正式广告时，将该平台的原生广告单元 ID 填入 `adId`，并省略 `isTesting` 或设为 `false`。除非 `isTesting` 为 `true`，否则必须提供 `adId`。`feedId` 和每个 `slotKey` 都必须非空且保持稳定。WebView 重新加载后，请继续使用相同的信息流 ID，以便安全替换过期的原生会话。

## 渲染与政策边界

插件负责 `Small` 和 `Medium` 模板、广告归属标识、AdChoices、媒体内容及可点击素材的注册。公共样式 API 仅提供一组跨平台样式参数，不支持任意原生布局或使用 HTML 渲染广告素材。这样，展示和点击始终由 Google 原生 SDK 处理。

两个平台的样式颜色均使用 CSS 格式的 `#RRGGBB` 或 `#RRGGBBAA`。尺寸以逻辑像素表示，字号在 iOS 上以点为单位，在 Android 上以 `sp` 为单位。颜色无效时使用模板的默认值。负数尺寸按零处理。标题、正文和行动号召按钮的字号分别限定在 `12–24`、`10–18` 和 `12–18` 范围内。

请遵循 Google 关于原生广告的政策以及针对[Android 系统](https://developers.google.com/admob/android/native/advanced)和[iOS 系统](https://developers.google.com/admob/ios/native/advanced)的实施方案指南。

## iOS 滚动容器

对于单个 Ionic 滚动容器，在创建订阅源时，需要传递其实际的滚动元素。

```ts
const feed = await NativeAdFeed.create({
  feedId: 'articles',
  isTesting: true,
  scrollElement: await ionContent.getScrollElement(),
});
```

在 iOS 平台上，指定`scrollElement`选项后，系统会为该容器提供原生滚动跟踪功能，包括从原生广告开始的所有滚动操作。Google SDK 的视图仍然保留着其原生点击处理机制。不过，布局的更改仍需重新测量；在应用发起的更改之后，应调用`invalidateLayout()`方法来更新布局信息。滚动容器内的裁剪区域以及其可见边界的裁剪效果仍然会被保留。`pause()`和`destroy()`方法会停止对滚动操作的跟踪。其他平台则忽略此选项，继续采用 JavaScript 进行坐标更新。

如果无法明确识别指定的容器，那么更新将会失败，其广告也会保持隐藏状态。请使用一种未经转换、未缩放的滚动容器；嵌套滚动、通过此选项进行文档滚动，以及虚拟滚动功能均不受支持。

## Android 滚动快照

那些以原生广告形式出现的广告，是通过 Engine 的滚动机制传递给 WebView 的。而点击操作则仍然由 Google SDK 负责处理。

将`androidScrollSnapshot: true`设置为 true 后，在滚动网页时，系统会显示缓存的图像；而当滚动停止时，又会恢复原生广告的显示效果。该功能在 Android 设备上默认是启用的。

```ts
const feed = await NativeAdFeed.create({
  feedId: 'articles',
  adId: 'YOUR_ANDROID_NATIVE_AD_UNIT_ID',
  androidScrollSnapshot: true,
});
```

在开发阶段，可以使用`isTesting: true`来请求 Google 的测试广告。而在实际生产环境中，则需要在`adId`中提供你的原生广告单元 ID，并忽略`isTesting`参数，或者将其设置为`false`。两种模式下都可以使用快照功能。该选项仅适用于 Android 平台。

### 避免广告遮挡应用栏

原生广告绘制在 WebView 上方。因此，即使页面内容会滚动到半透明页头或悬浮标签栏的下方，这些栏位也遮不住原生广告。传入 `visibleArea` 可将信息流中每个广告裁剪至两栏之间的可见区域。每次更新位置时都会用 CSS 像素读取此范围；完全位于范围外的广告会被隐藏。无论使用 JavaScript 定位还是 iOS 的 `scrollElement` 跟踪，这个选项都有效。在 Android 上，设置 `visibleArea` 会停用滚动快照，使裁剪范围始终与当前位置一致。

```ts
const feed = await NativeAdFeed.create({
  feedId: 'home',
  adId: 'YOUR_NATIVE_AD_UNIT_ID',
  visibleArea: () => {
    const top = document.querySelector('ion-header')?.getBoundingClientRect().bottom ?? 0;
    // 只有底部边缘的栏会限制此区域，侧边或顶部的标签栏不会。
    const bar = document.querySelector('ion-tab-bar')?.getBoundingClientRect();
    const alongBottom = bar && bar.width > bar.height && bar.top > window.innerHeight / 2;
    const bottom = alongBottom ? bar.top : window.innerHeight;
    return { x: 0, y: top, width: window.innerWidth, height: bottom - top };
  },
});
```

WebView Native UI 引擎负责处理快照的捕获工作，同时能够在这两种显示方式之间切换。每个广告位都有独立的显示效果。当广告被重新加载或布局发生变化时，相关图片会重新显示；而当广告位被暂停、分离或删除时，相应的显示效果也会随之隐藏或移除。

视频素材以及半透明的背景层仍然能够保持原有的追踪功能。如果某个视频片段无法被显示，或者尺寸不符合要求，那么原有的追踪功能依然会持续生效。原生 SDK 界面可以处理广告相关的交互操作；而视频片段则无法传递点击信息或计算展示次数。
