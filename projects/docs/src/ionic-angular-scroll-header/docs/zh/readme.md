---
title: "快速入门"
sourceRevision: "3f6662f334a27de4d8bcde24e0c9c7f864782efe3edcaf0bec4d000e5c476ead"
---
# @rdlabo/ionic-angular-scroll-header

在滚动时能够隐藏或显示 Ionic 框架中的标题的指令。

## 安装

```bash
npm install @rdlabo/ionic-angular-scroll-header
```

将该 CSS 指令全局导入（例如放在`styles.css`文件中）：

```css
@import '@rdlabo/ionic-angular-scroll-header/css/scroll-header.directive.css';
```

在使用 CDK 虚拟滚动功能时，还需要设置一个有限制的视口范围。

```css
cdk-virtual-scroll-viewport {
  width: 100%;
  height: 100%;
  .cdk-virtual-scroll-content-wrapper {
    padding-top: inherit;
  }
}
```

## 首次运行：IonContent

请创建一个具有足够多可滚动行的页面，同时页面标题也要能够完全显示在视口中。完整的代码示例可以在[IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content)中找到。

向下滚动——内容标题会隐藏起来。向上滚动——这些标题又会重新出现。关于安全区域和始终可见的标题的信息，请参考[安全区域](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area)。CDK 的视窗功能使用了[虚拟滚动](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/virtual-scroll)技术。

## 按页头布局选择

| 目标 | 指南 |
| --- | --- |
| 在 IonContent 中隐藏和显示页头 | [IonContent](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/ion-content) |
| 将页头与 CDK 虚拟滚动联动 | [Virtual Scroll](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/virtual-scroll) |
| 始终让原生标题保持可见状态。 | [安全区](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header/docs/safe-area) |

<!-- rdlabo-docs-omit -->
**完整文档：** [https://docs.rdlabo.dev/projects/ionic-angular-scroll-header](https://docs.rdlabo.dev/projects/ionic-angular-scroll-header)
<!-- /rdlabo-docs-omit -->
