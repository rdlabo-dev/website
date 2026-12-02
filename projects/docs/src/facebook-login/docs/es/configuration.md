---
title: "Configuración"
sourceRevision: "4dd8a2872026bb139d6eadafbde420aaf32c366a48408dcc2c6d2b73ddf6ad56"
---
# Configuración

Cree o seleccione una aplicación en el [Panel de Control de Aplicaciones de Meta](https://developers.facebook.com/apps/). Habilite el inicio de sesión en Facebook y configure cada plataforma que su aplicación Capacitor soporta.

El plugin está diseñado para Capacitor 9, iOS 16 o versiones posteriores, y Android API 26 o versiones posteriores. El plugin incluye las dependencias nativas del SDK de Facebook. Por lo tanto, no es necesario agregar otra dependencia relacionada con el SDK de Facebook.

## Android

En `android/app/src/main/AndroidManifest.xml`, añade lo siguiente dentro de `<application>`:

```xml
<meta-data android:name="com.facebook.sdk.ApplicationId" android:value="@string/facebook_app_id" />
<meta-data android:name="com.facebook.sdk.ClientToken" android:value="@string/facebook_client_token" />
```

En `android/app/src/main/res/values/strings.xml`:

```xml
<string name="facebook_app_id">[APP_ID]</string>
<string name="facebook_client_token">[CLIENT_TOKEN]</string>
```

Reemplace `[APP_ID]` y `[CLIENT_TOKEN]` con los valores correspondientes a su aplicación Meta. Agregue el nombre del paquete de Android, la clase de actividad y los hash de las claves de lanzamiento/debug en el panel de control de la aplicación Meta. Consulte la [guía de inicio de uso de Android de Meta](https://developers.facebook.com/docs/android/getting-started).

### Variables de Android

Cambia los siguientes valores en el archivo `variables.gradle` de tu aplicación solo si necesitas una versión concreta del SDK:

| Variable             | Artefacto                              | Valor predeterminado  |
| -------------------- | ------------------------------------- | -------- |
| `facebookSDKVersion` | `com.facebook.android:facebook-login` | `19.0.1` |

## iOS

El plugin declara `FBSDKCoreKit` y `FBSDKLoginKit` como dependencias de CocoaPods y Swift Package Manager. No añadas el SDK de Facebook para iOS por separado.

Las dependencias de CocoaPods usan `~> 19.0`. Swift Package Manager admite desde `19.0.1` hasta la siguiente versión principal, sin incluirla.

Inicializa el SDK en el método `application(_:didFinishLaunchingWithOptions:)` del delegado existente de tu aplicación. Importa `FBSDKCoreKit` en ese archivo.

```swift
FBSDKCoreKit.ApplicationDelegate.shared.application(application, didFinishLaunchingWithOptions: launchOptions)
return true
```

En el manejarador `.onOpenURL` que ya existe en la aplicación SwiftUI, reenvíe la URL tanto al SDK de Facebook como a Capacitor. Importe `FBSDKCoreKit` junto con `Capacitor` en el archivo `App.swift`.

```swift
.onOpenURL { url in
    _ = FBSDKCoreKit.ApplicationDelegate.shared.application(UIApplication.shared, open: url, options: [:])
    SceneDelegateProxy.shared.handle(openURL: url)
}
```

Añade lo siguiente dentro del `<dict>` más externo de `ios/App/App/Info.plist`:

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

Sustituye todos los marcadores por los valores de tu aplicación de Meta. Añade el identificador del bundle a la plataforma iOS en Meta App Dashboard. Consulta la [guía de Meta para el inicio de sesión en iOS](https://developers.facebook.com/docs/facebook-login/ios).

## Web

Inicialice el SDK de JavaScript de Facebook después de que el DOM esté disponible, y antes de llamar a otros métodos del plugin.

```ts
import { FacebookLogin } from '@capacitor-community/facebook-login';

await FacebookLogin.initialize({
  appId: '[APP_ID]',
  locale: 'en_US',
});
```

`initialize` no tiene efecto en Android ni en iOS porque los SDK se configuran de forma nativa. En la web, si omites esas opciones se utilizan Graph API `v27.0` y la configuración regional `en_US`. Consulta la [guía de Meta para el inicio de sesión en la web](https://developers.facebook.com/docs/facebook-login/web).

## Próximos pasos

- [Autenticación](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/authentication)
- [App Events](https://docs.rdlabo.dev/projects/capacitor-facebook-login/docs/app-events)
