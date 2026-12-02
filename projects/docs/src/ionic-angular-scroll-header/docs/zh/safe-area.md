---
title: "安全区"
sourceRevision: "087da82956e73bbc2ab6b291bca176d1cf2ba6b3485a0b183b6f01bf9729ac46"
---
隐藏安全区域标题和始终可见的原生标题。

从[IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content)上的滚动感知标题开始，然后为您的布局选择下面的标题结构。

## 为什么要为安全区设置隐藏的页头？

当然，也可以在离子内容中设置安全区域，具体方法如下。

```css
ion-content {
  padding-top: var(--ion-safe-area-top, 0);
}
```

但我更倾向于为安全区域显式地设置 ion-header 和 ion-toolbar。

## 如何在随滚动隐藏的页头之外，再保留一个始终可见的页头？

可以这样做：通过在类名中添加`native-header`，可以更平滑地拥有两个标题。

```diff
- <ion-header class="hidden"><ion-toolbar></ion-toolbar></ion-header>
+ <ion-header class="native-header">
+   <ion-toolbar><ion-title>Native Header</ion-title></ion-toolbar>
+ </ion-header>
```
