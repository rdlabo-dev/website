---
title: "Instalación"
sourceRevision: "bcab6d9ff6386e3fa93664b442e74cbbfd2b91c82632395847a2f39427cc905f"
---
# Instalación

## Instalación

```
npm install @rdlabo/capacitor-brotherprint
```

El paquete de complementos publicado declara una dependencia de SPM con un kit **local** de Brother, ubicado en la raíz de tu aplicación.

`ios/LocalPackages/BRLMPrinterKit`

Esa ruta es relativa a `node_modules/@rdlabo/capacitor-brotherprint` (`../../../ios/LocalPackages/BRLMPrinterKit`). Coloca el SDK de Brother para iOS en el árbol de directorios `ios` de tu aplicación Capacitor, como se indica a continuación, y ejecuta `npx cap sync`. El plugin requiere **iOS 16** y solo admite **Swift Package Manager**. No se utiliza CocoaPods ni se modifica un Podfile.

El plugin no redistribuye el SDK de Brother. Descarga la versión correspondiente a tu plataforma desde el sitio oficial de Brother.

## Inicializa el SDK de Brother

### Configuración de Android

1. Copia los siguientes archivos en la carpeta android del proyecto de Capacitor:

- `android/BrotherPrintLibrary/BrotherPrintLibrary.aar`
- `android/BrotherPrintLibrary/build.gradle`

Descargue el SDK para Android de Brother: https://support.brother.co.jp/j/s/es/dev/ja/mobilesdk/android/index.html?c=jp&lang=ja&navi=offall&comple=on&redirect=on#ver4

2. En `android/BrotherPrintLibrary/build.gradle`, incluye:

```
configurations.maybeCreate("default")
artifacts.add("default", file('BrotherPrintLibrary.aar'))
```

3. Abre `android/settings.gradle` y añade:

```
include ':BrotherPrintLibrary'
project(':BrotherPrintLibrary').projectDir = new File('./BrotherPrintLibrary/')
```

### Configuración de iOS

1. En tu aplicación de Capacitor, fuera de `node_modules`, coloca:

- `ios/LocalPackages/BRLMPrinterKit/Sources/BRLMPrinterKit.xcframework`
- `ios/LocalPackages/BRLMPrinterKit/Package.swift`

Descargue el SDK para iOS de Brother: https://support.brother.com/g/s/es/dev/en/mobilesdk/ios/index.html

2. Cree el archivo `ios/LocalPackages/BRLMPrinterKit/Package.swift` para ese paquete binario local. Se requiere que el sistema iOS esté en la versión mínima 16 para que el plugin funcione correctamente.

```swift
// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "BRLMPrinterKit",
    platforms: [
        .iOS(.v16)
    ],
    products: [
        .library(name: "BRLMPrinterKit", targets: ["BRLMPrinterKit"])
    ],
    targets: [
        .binaryTarget(
            name: "BRLMPrinterKit",
            path: "Sources/BRLMPrinterKit.xcframework"
        )
    ]
)
```

3. Después de que los archivos del SDK estén listos, ejecute `npx cap sync` para que el proyecto de aplicación para iOS pueda captar el plugin y la ruta del paquete local.

## Configuración de permisos

### Configuración de Android

Actualiza `AndroidManifest.xml` para incluir los siguientes permisos:

```diff
- <manifest xmlns:android="http://schemas.android.com/apk/res/android">
+ <manifest xmlns:android="http://schemas.android.com/apk/res/android"
+    xmlns:tools="http://schemas.android.com/tools">
...
+     <!-- Para Bluetooth -->
+     <uses-permission android:name="android.permission.BLUETOOTH" />
+     <uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
+     <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />

+     <!-- Para Bluetooth Low Energy en Android 11 y versiones anteriores -->
+     <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
+     <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />

+     <!-- Para Bluetooth Low Energy en Android 12 y versiones posteriores -->
+     <uses-permission android:name="android.permission.BLUETOOTH_SCAN"
+         android:usesPermissionFlags="neverForLocation"
+         tools:targetApi="s" />
```

Más información: https://support.brother.co.jp/j/s/support/html/mobilesdk/guide/getting-started/getting-started-android.html

### Configuración de iOS

Añade las siguientes claves a `Info.plist`. El valor de `UISupportedExternalAccessoryProtocols` debe ser un **array de cadenas**.

```diff
+ <key>NSBluetoothAlwaysUsageDescription</key>
+ <string>【Why use Bluetooth for your app.】</string>
+ <key>NSBluetoothPeripheralUsageDescription</key>
+ <string>【Why use Bluetooth for your app.】</string>
+ <key>NSBonjourServices</key>
+ <array>
+ 	<string>_pdl-datastream._tcp</string>
+ 	<string>_printer._tcp</string>
+ 	<string>_ipp._tcp</string>
+ </array>
+ <key>NSLocalNetworkUsageDescription</key>
+ <string>【Why use WiFi for your app.】</string>
+ <key>UISupportedExternalAccessoryProtocols</key>
+ <array>
+ 	<string>com.brother.ptcbp</string>
+ </array>
```

#### Tipos de plist para Bluetooth (verificados el 9 de septiembre de 2026)

El valor de `UISupportedExternalAccessoryProtocols` debe ser un **array de cadenas**, incluso si `com.brother.ptcbp` es el único protocolo. En versiones anteriores, el ejemplo de este repositorio usaba un solo elemento `<string>` por error. Esto hacía que la búsqueda por Bluetooth fallara con `-[__NSCFString count]: unrecognized selector`. Usa el elemento `<array>` del ejemplo anterior. Consulta la [definición del tipo en la documentación de Apple](https://developer.apple.com/documentation/bundleresources/information-property-list/uisupportedexternalaccessoryprotocols).

Los valores de `NSBluetoothAlwaysUsageDescription` y `NSBluetoothPeripheralUsageDescription` son **cadenas**, no arrays. A fecha de 9 de septiembre de 2026, los ejemplos para estas claves de la [guía oficial de configuración de Brother para iOS](https://support.brother.com/g/s/es/htmldoc/mobilesdk/guide/getting-started/getting-started-ios.html) son correctos y no causaron este cierre inesperado. En otra sección, la guía indica que debes añadir `com.brother.ptcbp` como elemento de `UISupportedExternalAccessoryProtocols`. Solo exige añadir `NSBluetoothPeripheralUsageDescription` si la versión mínima de despliegue es anterior a iOS 13.

Más información: https://support.brother.co.jp/j/s/support/html/mobilesdk/guide/getting-started/getting-started-ios.html
