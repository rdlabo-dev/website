---
title: "Plattformkonfiguration"
code: []
scrollActiveLine: []
sourceRevision: "0a58f43121be9deef0c055188da8782ae1c1a4b66b0624e3493bf20ae4bcc19d"
---
Installieren Sie `@capacitor-community/stripe` und synchronisieren Sie die nativen Projekte. Capacitor 9 registriert das Plugin automatisch. Sie müssen daher weder `MainActivity` bearbeiten noch einen manuellen Aufruf `registerPlugin` hinzufügen.

```bash
npm install --save-exact @capacitor-community/stripe@9.0.0
npx cap sync
```

Installieren Sie für eine Capacitor-8-App die Version 8 des Plugins mit `npm install @capacitor-community/stripe@8` und führen Sie anschließend denselben Synchronisierungsbefehl aus. Für Webzahlungen verwendet Payment 8.4.0 `stripe-pwa-elements@^4.1.0` und `@stripe/stripe-js@^9.17.0`.

Diese Anleitung gilt für die Capacitor-9-Version des Plugins. Im Web wird die Peer-Abhängigkeit `stripe-pwa-elements` benötigt. Bewahren Sie den geheimen Stripe-Schlüssel ausschließlich auf dem Server auf. Siehe [Serverintegration](/docs/server-integration).

| Anforderung | Mindestwert |
| --- | --- |
| Capacitor | 9 |
| iOS | 16.0 |
| Android-`minSdkVersion` | 26 |

Wie Sie unter iOS oder Android eine eigene Checkout-Ansicht erstellen, erfahren Sie im [Leitfaden zum Embedded Payment Element](/docs/embedded-payment-element). Er erläutert die Einrichtung mit CocoaPods, das Einbinden der Zahlungsmethodenauswahl und ihre Begrenzung auf den verfügbaren Bildschirmbereich.

## Android-Konfiguration

Für das Plugin selbst sind keine zusätzlichen Gradle-Einstellungen oder Registrierungen in `MainActivity` erforderlich.

Google Pay unter Android muss vor dem Laden des Plugins über Anwendungsmetadaten konfiguriert werden. Folgen Sie [Google Pay](/docs/google-pay).

Optionales Stripe Connect: Ergänzen Sie die Metadaten `com.getcapacitor.community.stripe.stripe_account`, wenn Google Pay unter Android gegen ein verbundenes Konto arbeiten soll. Native und Web-Versionen von PaymentSheet, PaymentFlow, Apple Pay und Google Pay akzeptieren außerdem `stripeAccount` an `initialize`.

## iOS-Konfiguration

Damit PaymentSheet Karten scannen kann, fügen Sie die folgenden Einträge im obersten `dict` von `Info.plist` ein.

```xml plist:ios/App/App/Info.plist
<key>NSCameraUsageDescription</key>
<string>Camera access lets you scan your payment card.</string>
```

Das Plugin wird unter iOS automatisch geladen. Apple Pay benötigt zusätzlich eine Apple Merchant ID und ein Zertifikat. Folgen Sie [Apple Pay](/docs/apple-pay).

Registrieren Sie für PayPal, 3D Secure und andere weiterleitungsbasierte Zahlungsmethoden ein eigenes URL-Schema, setzen Sie beim Erstellen von PaymentSheet, PaymentFlow oder einem Embedded Payment Element `returnURL` und rufen Sie `handleURLCallback` aus Ihrem App-URL-Handler auf. Ohne Rückkehr-URL bietet Stripe unter iOS ansonsten geeignete weiterleitungsbasierte Zahlungsmethoden nicht an. Siehe [Initialisierung](/docs/initialize#redirect-based-payment-methods-on-ios).

## Web-Konfiguration

Installieren Sie `stripe-pwa-elements@^5.3.0`. Rufen Sie beim Start einmal `defineCustomElements()` auf. Stellen Sie die Anwendung in Entwicklung und Produktion über HTTPS bereit.

- [Vanilla-JS-Schnellstart](/docs/vanilla-js)
- [Angular-Schnellstart](/docs/angular)
- [React-Schnellstart](/docs/react)
