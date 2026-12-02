---
title: "Configuration"
sourceRevision: "4dd8a2872026bb139d6eadafbde420aaf32c366a48408dcc2c6d2b73ddf6ad56"
---
# Configuration

Créez ou sélectionnez une application dans le [tableau de bord Meta](https://developers.facebook.com/apps/), activez Facebook Login et configurez chaque plateforme prise en charge par votre application Capacitor.

Le plugin cible Capacitor 9, iOS 16 ou une version ultérieure, et Android API 26 ou une version ultérieure. Il déclare les dépendances du Facebook SDK natif ; n’ajoutez donc pas une deuxième dépendance à ce SDK.

## Android

Dans `android/app/src/main/AndroidManifest.xml`, ajoutez ce qui suit à l’intérieur de `<application>` :

```xml
<meta-data android:name="com.facebook.sdk.ApplicationId" android:value="@string/facebook_app_id" />
<meta-data android:name="com.facebook.sdk.ClientToken" android:value="@string/facebook_client_token" />
```

Dans `android/app/src/main/res/values/strings.xml` :

```xml
<string name="facebook_app_id">[APP_ID]</string>
<string name="facebook_client_token">[CLIENT_TOKEN]</string>
```

Remplacez `[APP_ID]` et `[CLIENT_TOKEN]` par les valeurs de votre application Meta. Ajoutez le nom du package Android, la classe d’activité et les empreintes de clés de production et de débogage dans le tableau de bord Meta. Consultez le [guide de démarrage Android](https://developers.facebook.com/docs/android/getting-started) de Meta.

### Variables Android

Remplacez les valeurs suivantes dans le `variables.gradle` de votre application uniquement si vous avez besoin d’une version particulière du SDK :

| Variable             | Artefact                              | Valeur par défaut  |
| -------------------- | ------------------------------------- | -------- |
| `facebookSDKVersion` | `com.facebook.android:facebook-login` | `19.0.1` |

## iOS

Le plugin déclare `FBSDKCoreKit` et `FBSDKLoginKit` comme dépendances pour CocoaPods et Swift Package Manager. N’ajoutez pas séparément le Facebook SDK iOS.

Les dépendances CocoaPods utilisent `~> 19.0`, et Swift Package Manager résout les versions
de `19.0.1` jusqu’à la prochaine version majeure exclue.

Initialisez le SDK dans la méthode `application(_:didFinishLaunchingWithOptions:)` du délégué d’application existant. Importez `FBSDKCoreKit` dans ce fichier.

```swift
FBSDKCoreKit.ApplicationDelegate.shared.application(application, didFinishLaunchingWithOptions: launchOptions)
return true
```

Dans le gestionnaire `.onOpenURL` existant de l’application SwiftUI, transmettez l’URL au Facebook SDK et à Capacitor. Dans `App.swift`, importez `FBSDKCoreKit` en plus de `Capacitor`.

```swift
.onOpenURL { url in
    _ = FBSDKCoreKit.ApplicationDelegate.shared.application(UIApplication.shared, open: url, options: [:])
    SceneDelegateProxy.shared.handle(openURL: url)
}
```

Ajoutez ce qui suit dans le `<dict>` le plus externe de `ios/App/App/Info.plist` :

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

Remplacez tous les placeholders par les valeurs de votre application Meta. Ajoutez le bundle ID à la plateforme iOS dans le tableau de bord Meta. Consultez le [guide de connexion iOS](https://developers.facebook.com/docs/facebook-login/ios) de Meta.

## Web

Initialisez le SDK JavaScript Facebook après la disponibilité du DOM et avant l’appel des autres méthodes du plugin :

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

await FacebookLogin.initialize({
  appId: '[APP_ID]',
  locale: 'en_US',
});
```

`initialize` est sans effet sur Android et iOS, car leurs SDK sont configurés nativement. Sur le Web, les valeurs par défaut sont Graph API `v27.0` et la locale `en_US` lorsque ces options sont omises. Consultez le [guide de connexion Web](https://developers.facebook.com/docs/facebook-login/web) de Meta.

## Étapes suivantes

- [Authentification](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication)
- [Événements de l’application](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/app-events)
