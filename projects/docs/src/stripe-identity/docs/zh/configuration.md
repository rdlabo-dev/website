---
title: "配置"
code: []
scrollActiveLine: []
sourceRevision: "85eb32a4b9bae70859021c1395fe16d74a29165de6cbab4c133027855716e9ef"
---
安装 Stripe Identity 插件，并同步相关的 Capacitor 本地项目。

```bash
npm install --save-exact @capacitor-community/stripe-identity@9.0.0-0
npx cap sync
```

对于 Capacitor 8 应用，使用 `npm install @capacitor-community/stripe-identity@8` 安装 v8 插件，然后执行相同的同步命令。

`@capacitor-community/stripe-identity` v9 可在 iOS、Android 和 Web 上展示 Stripe Identity Verification Sheet。

| 要求             | 最低要求 |
| ----------------------- | ------- |
| Capacitor               | 9.0.0   |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

## Web 配置

原生项目无需额外配置。在 Web 上，应先用可发布密钥调用 `initialize`，再调用 `create` 和 `present`。原生平台上的 `initialize` 不使用该密钥即可正常完成。

## iOS 配置

在`Info.plist`文件中添加`NSCameraUsageDescription`属性，并注明应用为何需要访问相机权限。请参阅[Stripe 的 iOS 相机授权指南](https://stripe.com/docs/identity/verify-identity-documents?platform=ios&type=new-integration#set-up-camera-authorization)。

iOS 实现从 `Info.plist`（`CFBundleIcons` → `CFBundlePrimaryIcon` → `CFBundleIconFiles`）读取应用主图标，并将第一个文件名作为 `brandLogo` 传给 Stripe Identity。若缺少这些键，`create` 会被拒绝，并触发 `FailedToLoad`，消息为 `CFBundleIcons or CFBundlePrimaryIcon or CFBundleIconFiles is not found. You should check ios image assets`。

请在 iOS 资源目录中保留主 App Icon，以便 Xcode 写入 `CFBundleIconFiles`。缺少该图标目录时，应用无法创建验证面板。

## Android 配置

在`android/app/src/main/res/values/styles.xml`文件中使用 Material Components 主题：

```xml:android/app/src/main/res/values/styles.xml
<style name="AppTheme" parent="Theme.MaterialComponents.DayNight">
  <!-- 现有的主题配置项 -->
</style>
```

可以使用任何“Material Components”父主题。详情请参阅[Material Components 主题相关说明](https://m2.material.io/develop/android/theming/dark/)以及[Stripe 的 Android Material 主题指南](https://stripe.com/docs/identity/verify-identity-documents?platform=android&type=new-integration#set-up-material-theme)。

Android 实现使用应用的 `ic_launcher` mipmap 资源作为 Identity Verification Sheet 的图标。只需配置标准启动器图标，无需额外设置。
