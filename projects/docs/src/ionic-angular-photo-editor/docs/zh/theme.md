---
title: "主题"
sourceRevision: "0840dac462e019ab9b0870fac587dce5e6f3cab7ac331fe90b6e497f182d85e2"
---
在[安装](https://docs.rdlabo.dev/projects/ionic-angular-photo-editor/docs/readme#installation)之后，可以覆盖编辑器所设定的颜色设置。

默认的颜色在库样式表中已经定义好了。可以使用 CSS 变量来修改这些默认值。

```scss
:root {
  --ion-photo-editor-background: #2a2a2a;
  --ion-photo-editor-background-tint: #414141;

  --ion-photo-editor-color: #f0f0f0;
  --ion-photo-editor-color-tint: #dbdbdb;

  --ion-photo-editor-primary: #4d8dff;
  --ion-photo-editor-danger: #f24c58;
  --ion-photo-editor-success: #2dd55b;

  --ion-photo-editor-header-button-color-on-light: #222428;
  --ion-photo-editor-header-button-color-on-dark: #f4f5f8;
}
```

来源参考：[`core.scss`](https://github.com/rdlabo-dev/ionic-angular-library/blob/v22.0.11/projects/photo-editor/src/lib/pages/core.scss)。

## 工具栏配色方案

`PhotoEditorPage` 和 `PhotoViewerPage` 要求在模态框的 `componentProps` 中设置 `toolbarColorScheme: 'light' | 'dark'`。深色或黑色的 `ion-toolbar` 使用 `dark`，浅色或白色的工具栏使用 `light`。使用方必须自行选择，因为库无法根据 CSS、半透明效果或运行时的主题覆盖可靠地推断最终外观。

对于`@rdlabo/ionic-theme-ios26` v3 版本，请在使用 iOS 26 主题和深色模式样式之后，再引入可选的集成样式表：

```scss
@import '@rdlabo/ionic-theme-ios26/dist/css/ionic-theme-ios26.css';
@import '@ionic/angular/css/palettes/dark.class.css';
@import '@rdlabo/ionic-theme-ios26/dist/css/ionic-theme-ios26-dark-class.css';
@import '@rdlabo/ionic-angular-photo-editor/css/ios26-header-button-color-scheme.css';
```

在适当的情况下，可以使用“Always”或“System”暗模式样式进行导入。图片编辑功能的样式表必须放在最后，这样其局部标题样式就可以覆盖应用的整体样式。那些不使用 iOS 26 主题的应用不需要导入此可选样式表；它们只会受到 Ionic 标准按钮前景颜色设置的影响。
