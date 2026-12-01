---
title: "Configuration"
code: []
scrollActiveLine: []
sourceRevision: "8621737db317654b2d0c1d7fff1d2e188899c5771c9170a25a23fa0aa195c5b9"
---
Installez Stripe Terminal et synchronisez les projets Capacitor natifs.

```bash
npm install --save-exact @capacitor-community/stripe-terminal@9.0.0-0
npx cap sync
```

Pour une application Capacitor 8, installez la version 8 du plugin avec `npm install @capacitor-community/stripe-terminal@8`, puis exécutez la même commande de synchronisation.

Ce guide utilise la version 9 du plugin avec Capacitor 9. Consultez les démonstrations officielles ci-dessous.

- [Tap to Pay / Internet / Bluetooth](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/angular)
- [Apps on Devices](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/app-on-devices)

| Prérequis             | Minimum |
| ----------------------- | ------- |
| Capacitor               | 9.0.0       |
| iOS                     | 16.0    |
| Android `minSdkVersion` | 26      |

## Plateformes et types de connexion

`discoverReaders` reçoit une valeur `TerminalConnectTypes`. La prise en charge diffère selon la plateforme.

| `TerminalConnectTypes` | Web                               | iOS                              | Android                        |
| ---------------------- | --------------------------------- | -------------------------------- | ------------------------------ |
| `Internet`             | Oui — **seul type pris en charge** | Oui                              | Oui                            |
| `Bluetooth`            | Non                                | Oui                              | Oui                            |
| `TapToPay`             | Non                                | Oui                              | Oui                            |
| `Usb`                  | Non                                | Non implémenté                    | Oui                            |
| `HandOff`              | Non                                | Non implémenté                    | Oui (Apps on Devices)          |
| `Simulated`            | Non                                | Non implémenté comme type de recherche | Traité comme une recherche Bluetooth |

Sur chaque plateforme, transmettez `isTest: true` à `initialize` pour utiliser des lecteurs simulés avec un type de connexion **pris en charge**. Ne vous appuyez pas sur `TerminalConnectTypes.Simulated` sur iOS ou le Web ; utilisez plutôt `Internet`, `Bluetooth` ou `TapToPay` avec `isTest: true`.

Avec Terminal SDK 6, `setSimulatorConfiguration({ update })` applique le scénario à la prochaine connexion Bluetooth ou USB simulée, ainsi qu’à Tap to Pay sur iOS. Configurez le scénario avant la connexion. Les paramètres de mise à jour sont omis pour les lecteurs physiques. Sur Android, Tap to Pay utilise le thème du système, sauf si vous définissez `darkMode`.

Sur le Web, `discoverReaders` rejette tout type autre que `Internet` avec une erreur indiquant son indisponibilité.

### API propres à une plateforme

| API                          | Web                  | iOS                                 | Android                                               |
| ---------------------------- | -------------------- | ----------------------------------- | ----------------------------------------------------- |
| `setTapToPayUxConfiguration` | Sans effet (journalisation uniquement)    | Non implémenté                       | Oui — après `initialize`, avant `connectReader` |
| `isTapToPayAccountLinked`    | Indisponible (lève une erreur) | Oui — iOS 16.4+, après `initialize` | Non implémenté                                         |

Consultez [Tap to Pay](/docs/tap-to-pay) pour l’ordre de configuration et les limitations.

### Méthodes de cycle de vie sans effet ou non prises en charge sur le Web

Ces méthodes existent dans l’interface du plugin, mais ne pilotent pas le SDK JavaScript Stripe Terminal sur le Web :

- `cancelDiscoverReaders` — sans effet
- `setSimulatorConfiguration` — sans effet
- `installAvailableUpdate` — sans effet
- `cancelInstallUpdate` — sans effet
- `rebootReader` — sans effet
- `cancelReaderReconnection` — sans effet
- `setTapToPayUxConfiguration` — sans effet

`isTapToPayAccountLinked` lève `unavailable` sur le Web.

Les lecteurs Internet sur le Web prennent toujours en charge `initialize`, `discoverReaders`, `connectReader`, `getConnectedReader`, `disconnectReader`, `collectPaymentMethod`, `cancelCollectPaymentMethod`, `confirmPaymentIntent`, `setReaderDisplay`, `clearReaderDisplay`, `setConnectionToken` ainsi que les écouteurs d’état de connexion et de paiement.

## Configuration Web

Aucune étape supplémentaire n’est nécessaire. Seuls les lecteurs Internet sont disponibles.

## Configuration iOS

Configurez l’application hôte selon les exigences du [SDK Stripe Terminal pour iOS](https://github.com/stripe/stripe-terminal-ios/tree/6.0.0#configure-your-app).

- Ajoutez `NSLocationWhenInUseUsageDescription` à `Info.plist` et activez l’accès à la localisation pour permettre le traitement des paiements.
- Ajoutez `NSBluetoothAlwaysUsageDescription` et expliquez pourquoi la connexion au lecteur nécessite le Bluetooth.
- Si l’application doit maintenir la connexion au lecteur Bluetooth en arrière-plan, ajoutez `bluetooth-central` au tableau `UIBackgroundModes`.

Tap to Pay nécessite également une autorisation d’Apple, un appareil physique et un système compatibles, un pays pris en charge et un compte Stripe éligible. Le minimum requis par le plugin, iOS 16, ne garantit pas la disponibilité de Tap to Pay. Consultez le [guide Tap to Pay](/docs/tap-to-pay) avant d’utiliser un appareil physique.

USB, HandOff et `setTapToPayUxConfiguration` ne sont pas implémentés sur iOS.

## Configuration Android

Ajoutez les autorisations à votre fichier `android/app/src/main/AndroidManifest.xml` :

```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
```

`discoverReaders` est rejeté si `ACCESS_FINE_LOCATION` n’a pas été accordée à l’exécution.

Mettez également `minSdkVersion` à `26` dans votre fichier `android/variables.gradle` :

```groovy
ext {
    minSdkVersion = 26
}
```

Si vous développez des applications pour des appareils Android Stripe (par exemple Stripe Reader S700) avec `TerminalConnectTypes.HandOff`, suivez le [guide de configuration côté client de Stripe](https://docs.stripe.com/terminal/features/apps-on-devices/build?terminal-sdk-platform=android&lang-android=java#setup-app).
