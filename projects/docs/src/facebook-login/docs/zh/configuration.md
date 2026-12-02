---
title: "配置"
sourceRevision: "4dd8a2872026bb139d6eadafbde420aaf32c366a48408dcc2c6d2b73ddf6ad56"
---
# 配置

在 [Meta App Dashboard](https://developers.facebook.com/apps/) 中创建或选择一个应用，启用 Facebook Login，并为 Capacitor 应用支持的每个平台进行配置。

该插件适用于 Capacitor 9、iOS 16 及更高版本，以及 Android API 26 及更高版本。该插件已经包含了必要的 Facebook 原生 SDK 依赖项，因此无需再添加额外的 Facebook SDK 依赖项。

## Android

在`android/app/src/main/AndroidManifest.xml`文件中，在`<application>`标签内添加以下内容：

```xml
<meta-data android:name="com.facebook.sdk.ApplicationId" android:value="@string/facebook_app_id" />
<meta-data android:name="com.facebook.sdk.ClientToken" android:value="@string/facebook_client_token" />
```

在 `android/app/src/main/res/values/strings.xml` 中：

```xml
<string name="facebook_app_id">[APP_ID]</string>
<string name="facebook_client_token">[CLIENT_TOKEN]</string>
```

请将 `[APP_ID]` 和 `[CLIENT_TOKEN]` 替换为来自您自己的 Meta 应用的值。在 Meta App Dashboard 中输入您的 Android 应用包名、活动类代码以及发布/调试密钥的哈希值。更多详细信息，请参考 Meta 提供的[Android 入门指南](https://developers.facebook.com/docs/android/getting-started)。

### Android 变量

仅在需要特定 SDK 版本时，才在应用的`variables.gradle`文件中覆盖以下配置。

| 变量             | 构件                              | 默认值  |
| -------------------- | ------------------------------------- | -------- |
| `facebookSDKVersion` | `com.facebook.android:facebook-login` | `19.0.1` |

## iOS

该插件声明了`FBSDKCoreKit`和`FBSDKLoginKit`作为 CocoaPods 和 Swift Package Manager 的依赖库。请无需单独添加 Facebook iOS SDK。

CocoaPods 依赖使用版本约束 `~> 19.0`；Swift Package Manager 从 `19.0.1` 起解析兼容版本，直至下一个主版本（不含）。

在现有应用的`application(_:didFinishLaunchingWithOptions:)`方法中初始化 SDK。同时，请在该文件中导入`FBSDKCoreKit`模块。

```swift
FBSDKCoreKit.ApplicationDelegate.shared.application(application, didFinishLaunchingWithOptions: launchOptions)
return true
```

在 SwiftUI 应用的`.onOpenURL`处理程序中，将 URL 转发给 Facebook SDK 和 Capacitor。请在`App.swift`文件中同时导入`FBSDKCoreKit`和`Capacitor`模块。

```swift
.onOpenURL { url in
    _ = FBSDKCoreKit.ApplicationDelegate.shared.application(UIApplication.shared, open: url, options: [:])
    SceneDelegateProxy.shared.handle(openURL: url)
}
```

在 `ios/App/App/Info.plist` 文件的最外层 `<dict>` 标签内添加以下内容：

```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>fb[APP_ID]</string>
    </array>
  </dict>
</array>
<key>FacebookAppID</key>
<string>[APP_ID]</string>
<key>FacebookClientToken</key>
<string>[CLIENT_TOKEN]</string>
<key>FacebookDisplayName</key>
<string>[APP_NAME]</string>
<key>LSApplicationQueriesSchemes</key>
<array>
  <string>fbapi</string>
  <string>fbapi20130214</string>
  <string>fbapi20130410</string>
  <string>fbapi20130702</string>
  <string>fbapi20131010</string>
  <string>fbapi20131219</string>
  <string>fbapi20140410</string>
  <string>fbapi20140116</string>
  <string>fbapi20150313</string>
  <string>fbapi20150629</string>
  <string>fbapi20160328</string>
  <string>fbauth</string>
  <string>fb-messenger-share-api</string>
  <string>fbauth2</string>
  <string>fbshareextension</string>
</array>
```

请将所有占位符替换为来自你的 Meta 应用中的相应值。将 bundle ID 添加到 Meta App Dashboard 的 iOS 平台相关设置中。详情请参阅 Meta 的[iOS 登录指南](https://developers.facebook.com/docs/facebook-login/ios)。

## Web

待 DOM 可用后，请先初始化 Facebook JavaScript SDK，再调用其他插件方法：

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

await FacebookLogin.initialize({
  appId: '[APP_ID]',
  locale: 'en_US',
});
```

在 Android 和 iOS 上，`initialize`函数实际上是一个无实际功能的函数，因为这些 SDK 已经内置了相应的配置。当这些选项被忽略时，Web 会默认使用 Graph API 的`v27.0`版本以及`en_US`语言环境。更多详细信息请参考 Meta 提供的[Web 登录指南](https://developers.facebook.com/docs/facebook-login/web)。

## 后续步骤

- [身份验证](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication)
- [App Events](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/app-events)
