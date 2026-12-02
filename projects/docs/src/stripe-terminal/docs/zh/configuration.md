---
title: "配置"
code: []
scrollActiveLine: []
sourceRevision: "8621737db317654b2d0c1d7fff1d2e188899c5771c9170a25a23fa0aa195c5b9"
---
安装 Stripe Terminal 软件，并同步现有的 Capacitor 项目。

```bash
npm install --save-exact @capacitor-community/stripe-terminal@9.0.0-0
npx cap sync
```

对于 Capacitor 8 应用，请使用`npm install @capacitor-community/stripe-terminal@8`安装 v8 插件，然后再次运行相同的同步命令。

此指南适用于搭配 Capacitor 9 的 v9 版插件。官方示例：

- [Tap to Pay / Internet / Bluetooth](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular)
- [Apps on Devices](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/app-on-devices)

| 要求             | 最低要求 |
| ----------------------- | ------- |
| Capacitor               | 9.0.0   |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

## 平台和连接类型

`discoverReaders`函数需要一个`TerminalConnectTypes`类型的参数。不同平台对这项功能的支持程度各不相同。

| `TerminalConnectTypes` | Web                               | iOS                              | Android                        |
| ---------------------- | --------------------------------- | -------------------------------- | ------------------------------ |
| `Internet`             | 支持，且**仅支持此类型** | 是                              | 是                            |
| `Bluetooth`            | 否                                | 是                              | 是                            |
| `TapToPay`             | 否                                | 是                              | 是                            |
| `Usb`                  | 否                                | 未实现                    | 是                            |
| `HandOff`              | 否                                | 未实现                    | 支持（Apps on Devices）          |
| `Simulated`            | 否                                | 尚未作为发现类型实现 | 按 Bluetooth 发现处理 |

在所有平台上，若要为**受支持的**连接类型使用模拟读卡器，请将 `isTest: true` 传给 `initialize`。不要在 iOS 或 Web 上依赖 `TerminalConnectTypes.Simulated`；应改为使用 `Internet`、`Bluetooth` 或 `TapToPay`，并配合 `isTest: true`。

在 Terminal SDK 6 中，`setSimulatorConfiguration({ update })` 将场景应用于下一次模拟 Bluetooth 或 USB 连接，iOS 上也适用于 Tap to Pay。请在连接前配置。真机读卡器会省略读卡器更新设置。在 Android 上，Tap to Pay 默认使用系统主题，除非设置 `darkMode`。

在 Web 上，除 `Internet` 外的所有类型都会导致 `discoverReaders` 被拒绝，并提示不可用。

### 平台专用 API

| API                          | Web                  | iOS                                 | Android                                               |
| ---------------------------- | -------------------- | ----------------------------------- | ----------------------------------------------------- |
| `setTapToPayUxConfiguration` | 不执行操作（仅记录日志）    | 未实现                       | 支持，在 `initialize` 之后、`connectReader` 之前调用 |
| `isTapToPayAccountLinked`    | 不可用（抛出异常） | 支持，要求 iOS 16.4 或更高版本，在 `initialize` 之后调用 | 未实现                                         |

关于设置步骤和限制，请参阅 [Tap to Pay](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/tap-to-pay)。

### Web 上不执行操作或不受支持的生命周期方法

这些方法存在于插件接口中，但并不会触发 Stripe Terminal JS SDK 在网页上的运行。

- `cancelDiscoverReaders` — no-op
- `setSimulatorConfiguration` — no-op
- `installAvailableUpdate` — no-op
- `cancelInstallUpdate` — no-op
- `rebootReader` — no-op
- `cancelReaderReconnection` — no-op
- `setTapToPayUxConfiguration` — no-op

在 Web 上，`isTapToPayAccountLinked` 会抛出 `unavailable`。

Web 上的互联网读卡器仍支持 `initialize`、`discoverReaders`、`connectReader`、`getConnectedReader`、`disconnectReader`、`collectPaymentMethod`、`cancelCollectPaymentMethod`、`confirmPaymentIntent`、`setReaderDisplay`、`clearReaderDisplay`、`setConnectionToken`，以及连接状态和付款状态监听器。

## Web 配置

无需额外配置。仅可使用互联网读卡器。

## iOS 配置

根据[Stripe Terminal iOS SDK](https://github.com/stripe/stripe-terminal-ios/tree/6.0.0#configure-your-app)的要求来配置主机应用。

- 将 `NSLocationWhenInUseUsageDescription` 添加到 `Info.plist`，并启用位置访问，以便处理付款。
- 添加`NSBluetoothAlwaysUsageDescription`属性，并附上关于设备与读取器之间连接情况的说明。
- 如果需要在后台保持 Bluetooth 读卡器连接，请在 `UIBackgroundModes` 数组中包含 `bluetooth-central`。

Tap to Pay 还需要 Apple 的相应授权，以及受支持的真机、操作系统、国家或地区和 Stripe 账户。此包要求的最低 iOS 16 版本并不保证 Tap to Pay 可用。使用真机前请参阅 [Tap to Pay 指南](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/tap-to-pay)。

iOS 未实现 USB、HandOff 和 `setTapToPayUxConfiguration`。

## Android 配置

在您的`android/app/src/main/AndroidManifest.xml`文件中添加相关权限声明：

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
```

如果运行时未获授 `ACCESS_FINE_LOCATION`，`discoverReaders` 会被拒绝。

同时，在`android/variables.gradle`文件中将`minSdkVersion`的值更新为`26`。

```groovy
ext {
    minSdkVersion = 26
}
```

如果您正在为 Stripe 的 Android 设备（例如 Stripe Reader S700）开发应用，并且使用了`TerminalConnectTypes.HandOff`这个接口，请参考[Stripe 提供的客户端设置指南](https://docs.stripe.com/terminal/features/apps-on-devices/build?terminal-sdk-platform=android&lang-android=java#setup-app)。
