---
title: "Konfiguration"
code: []
scrollActiveLine: []
sourceRevision: "8621737db317654b2d0c1d7fff1d2e188899c5771c9170a25a23fa0aa195c5b9"
---
Installieren Sie Stripe Terminal und synchronisieren Sie die nativen Capacitor-Projekte.

```bash
npm install --save-exact @capacitor-community/stripe-terminal@9.0.0-0
npx cap sync
```

Installieren Sie für eine Capacitor-8-App die Version 8 des Plugins mit `npm install @capacitor-community/stripe-terminal@8` und führen Sie anschließend denselben Synchronisierungsbefehl aus.

Diese Anleitung gilt für Version 9 des Plugins mit Capacitor 9. Die folgenden offiziellen Demos zeigen die Integration.

- [Tap to Pay / Internet / Bluetooth](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular)
- [Apps on Devices](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/app-on-devices)

| Voraussetzung             | Minimum |
| ----------------------- | ------- |
| Capacitor               | 9.0.0       |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

## Plattformen und Verbindungstypen

`discoverReaders` erhält einen Wert aus `TerminalConnectTypes`. Die Unterstützung unterscheidet sich je nach Plattform.

| `TerminalConnectTypes` | Web                               | iOS                              | Android                        |
| ---------------------- | --------------------------------- | -------------------------------- | ------------------------------ |
| `Internet`             | Ja — **der einzige unterstützte Typ** | Ja                              | Ja                            |
| `Bluetooth`            | Nein                                | Ja                              | Ja                            |
| `TapToPay`             | Nein                                | Ja                              | Ja                            |
| `Usb`                  | Nein                                | Nicht implementiert                    | Ja                            |
| `HandOff`              | Nein                                | Nicht implementiert                    | Ja (Apps on Devices)          |
| `Simulated`            | Nein                                | Als Suchtyp nicht implementiert | Wird als Bluetooth-Suche behandelt |

Übergeben Sie auf jeder Plattform `isTest: true` an `initialize`, wenn Sie simulierte Lesegeräte für einen **unterstützten** Verbindungstyp verwenden möchten. Verlassen Sie sich unter iOS oder im Web nicht auf `TerminalConnectTypes.Simulated`; verwenden Sie stattdessen `Internet`, `Bluetooth` oder `TapToPay` mit `isTest: true`.

Mit Terminal SDK 6 gilt das über `setSimulatorConfiguration({ update })` festgelegte Szenario für die nächste simulierte Bluetooth- oder USB-Verbindung, unter iOS auch für Tap to Pay. Legen Sie das Szenario vor dem Verbindungsaufbau fest. Bei physischen Lesegeräten entfallen die Einstellungen für simulierte Updates. Unter Android verwendet Tap to Pay das Systemdesign, sofern Sie `darkMode` nicht setzen.

Im Web weist `discoverReaders` alle Typen außer `Internet` mit einem Fehler wegen Nichtverfügbarkeit zurück.

### Plattformspezifische APIs

| API                          | Web                  | iOS                                 | Android                                               |
| ---------------------------- | -------------------- | ----------------------------------- | ----------------------------------------------------- |
| `setTapToPayUxConfiguration` | Ohne Wirkung (nur Protokollierung)    | Nicht implementiert                       | Ja — nach `initialize`, vor `connectReader` aufrufen |
| `isTapToPayAccountLinked`    | Nicht verfügbar (löst einen Fehler aus) | Ja — iOS 16.4+, nach `initialize` | Nicht implementiert                                         |

Die Einrichtungsreihenfolge und Einschränkungen finden Sie unter [Tap to Pay](/docs/tap-to-pay).

### Wirkungslose und nicht unterstützte Lebenszyklusmethoden im Web

Diese Methoden sind in der Plugin-Schnittstelle vorhanden, steuern im Web jedoch nicht das Stripe Terminal JS SDK:

- `cancelDiscoverReaders` — ohne Wirkung
- `setSimulatorConfiguration` — ohne Wirkung
- `installAvailableUpdate` — ohne Wirkung
- `cancelInstallUpdate` — ohne Wirkung
- `rebootReader` — ohne Wirkung
- `cancelReaderReconnection` — ohne Wirkung
- `setTapToPayUxConfiguration` — ohne Wirkung

`isTapToPayAccountLinked` löst im Web `unavailable` aus.

Internet-Lesegeräte im Web unterstützen weiterhin `initialize`, `discoverReaders`, `connectReader`, `getConnectedReader`, `disconnectReader`, `collectPaymentMethod`, `cancelCollectPaymentMethod`, `confirmPaymentIntent`, `setReaderDisplay`, `clearReaderDisplay`, `setConnectionToken` sowie die Listener für Verbindungs- und Zahlungsstatus.

## Webkonfiguration

Es sind keine weiteren Schritte erforderlich. Nur Internet-Lesegeräte sind verfügbar.

## iOS-Konfiguration

Richten Sie die App gemäß den Anforderungen des [Stripe Terminal iOS SDK](https://github.com/stripe/stripe-terminal-ios/tree/6.0.0#configure-your-app) ein.

- Fügen Sie `NSLocationWhenInUseUsageDescription` zu `Info.plist` hinzu und aktivieren Sie den Standortzugriff für die Zahlungsabwicklung.
- Erklären Sie mit `NSBluetoothAlwaysUsageDescription`, warum die App Bluetooth für die Verbindung zum Lesegerät benötigt.
- Soll die Verbindung zu einem Bluetooth-Lesegerät im Hintergrund bestehen bleiben, ergänzen Sie das Array `UIBackgroundModes` um `bluetooth-central`.

Tap to Pay erfordert zusätzlich eine Berechtigung von Apple, ein unterstütztes physisches Gerät und Betriebssystem sowie ein unterstütztes Land und ein berechtigtes Stripe-Konto. Die Mindestversion iOS 16 allein gewährleistet die Verfügbarkeit von Tap to Pay nicht. Beachten Sie die [Anleitung zu Tap to Pay](/docs/tap-to-pay), bevor Sie ein physisches Gerät verwenden.

USB, HandOff und `setTapToPayUxConfiguration` sind unter iOS nicht implementiert.

## Android-Konfiguration

Fügen Sie Ihrem Dokument `android/app/src/main/AndroidManifest.xml` die Berechtigungen hinzu:

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
```

`discoverReaders` wird abgewiesen, wenn `ACCESS_FINE_LOCATION` nicht zur Laufzeit erteilt wurde.

Setzen Sie außerdem `minSdkVersion` in Ihrer Datei `android/variables.gradle` auf `26`:

```groovy
ext {
    minSdkVersion = 26
}
```

Wenn Sie Apps für Stripe-Android-Geräte (etwa Stripe Reader S700) entwickeln und `TerminalConnectTypes.HandOff` verwenden, folgen Sie der [Anleitung von Stripe zur clientseitigen Einrichtung](https://docs.stripe.com/terminal/features/apps-on-devices/build?terminal-sdk-platform=android&lang-android=java#setup-app).
