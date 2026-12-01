---
title: '設定'
code: []
scrollActiveLine: []
---

Stripe Terminal をインストールし、Capacitor のネイティブプロジェクトを同期します。

```bash
npm install --save-exact @capacitor-community/stripe-terminal@9.0.0-0
npx cap sync
```

Capacitor 8 のアプリでは、`npm install @capacitor-community/stripe-terminal@8` で v8 プラグインをインストールし、同じ同期コマンドを実行してください。

このガイドでは Capacitor 9 とプラグイン v9 を使用します。以下の公式デモで動作を確認できます。

- [Tap to Pay / Internet / Bluetooth](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular)
- [Apps on Devices](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/app-on-devices)

| 要件                    | 最小バージョン |
| ----------------------- | -------------- |
| Capacitor               | 9.0.0              |
| iOS                     | 16.0           |
| Android `minSdkVersion` | 26             |

## プラットフォームと接続方式

`discoverReaders` は `TerminalConnectTypes` の値を受け取ります。対応状況はプラットフォームによって異なります。

| `TerminalConnectTypes` | Web                    | iOS                      | Android                 |
| ---------------------- | ---------------------- | ------------------------ | ----------------------- |
| `Internet`             | 対応（唯一の対応方式） | 対応                     | 対応                    |
| `Bluetooth`            | 非対応                 | 対応                     | 対応                    |
| `TapToPay`             | 非対応                 | 対応                     | 対応                    |
| `Usb`                  | 非対応                 | 未実装                   | 対応                    |
| `HandOff`              | 非対応                 | 未実装                   | 対応（Apps on Devices） |
| `Simulated`            | 非対応                 | discover方式として未実装 | Bluetooth探索として扱う |

対応する接続方式でシミュレーションリーダーを使う場合は、すべてのプラットフォームで `initialize` に `isTest: true` を渡します。iOS や Web で `TerminalConnectTypes.Simulated` に依存せず、`Internet`、`Bluetooth`、`TapToPay` と `isTest: true` を組み合わせてください。

Terminal SDK 6 では、`setSimulatorConfiguration({ update })` で指定したシナリオが次の Bluetooth または USB の模擬接続に適用されます。iOS では Tap to Pay の模擬接続にも適用されます。接続前に設定してください。実機のリーダーでは更新シナリオの設定は省略されます。Android の Tap to Pay は、`darkMode` を指定しない限りシステムのテーマに従います。

Web の `discoverReaders` は `Internet` 以外を指定すると unavailable エラーで拒否されます。

### プラットフォーム限定 API

| API                          | Web               | iOS                                 | Android                                         |
| ---------------------------- | ----------------- | ----------------------------------- | ----------------------------------------------- |
| `setTapToPayUxConfiguration` | no-op（ログのみ） | 未実装                              | 対応。`initialize` 後、`connectReader` 前に呼ぶ |
| `isTapToPayAccountLinked`    | 利用不可（例外）  | iOS 16.4以降、`initialize` 後に対応 | 未実装                                          |

設定手順と制限は [Tap to Pay](/docs/tap-to-pay)を参照してください。

### Web の no-op と未対応ライフサイクルメソッド

次のメソッドはプラグインインターフェースに存在しますが、Web の Stripe Terminal JS SDK は操作しません。

- `cancelDiscoverReaders` — no-op
- `setSimulatorConfiguration` — no-op
- `installAvailableUpdate` — no-op
- `cancelInstallUpdate` — no-op
- `rebootReader` — no-op
- `cancelReaderReconnection` — no-op
- `setTapToPayUxConfiguration` — no-op

Web の `isTapToPayAccountLinked` は `unavailable` をスローします。

Web の Internet リーダーでは、`initialize`、`discoverReaders`、`connectReader`、`getConnectedReader`、`disconnectReader`、`collectPaymentMethod`、`cancelCollectPaymentMethod`、`confirmPaymentIntent`、`setReaderDisplay`、`clearReaderDisplay`、`setConnectionToken` と、接続・支払い状態のリスナーを利用できます。

## Web の設定

追加設定は不要です。利用できるのは Internet リーダーだけです。

## iOS の設定

[Stripe Terminal iOS SDK](https://github.com/stripe/stripe-terminal-ios/tree/6.0.0#configure-your-app) の要件に従ってアプリを設定します。

- `Info.plist` に `NSLocationWhenInUseUsageDescription` を追加し、決済に必要な位置情報へのアクセスを有効にします。
- `NSBluetoothAlwaysUsageDescription` に、リーダーとの接続に Bluetooth を使う理由を記載します。
- アプリがバックグラウンドでも Bluetooth リーダーとの接続を維持する場合は、`UIBackgroundModes` 配列に `bluetooth-central` を追加します。

Tap to Pay には、Apple のエンタイトルメントに加え、対応する実機、OS、国、Stripe アカウントが必要です。プラグインの最低要件である iOS 16 を満たしていても、Tap to Pay が利用できるとは限りません。実機で試す前に [Tap to Pay ガイド](/docs/tap-to-pay)を確認してください。

iOS では USB、HandOff、`setTapToPayUxConfiguration` は未実装です。

## Android の設定

`android/app/src/main/AndroidManifest.xml` に権限を追加します。

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
```

実行時に `ACCESS_FINE_LOCATION` が許可されていない場合、`discoverReaders` は拒否されます。

さらに `android/variables.gradle` の `minSdkVersion` を `26` に更新します。

```groovy
ext {
    minSdkVersion = 26
}
```

Stripe Reader S700 などの Stripe Android 端末向けアプリを開発し、`TerminalConnectTypes.HandOff` を使う場合は、[Stripe のクライアント側セットアップガイド](https://docs.stripe.com/terminal/features/apps-on-devices/build?terminal-sdk-platform=android&lang-android=java#setup-app)に従ってください。
