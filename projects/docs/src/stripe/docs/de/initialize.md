---
title: "In Ihrem Projekt initialisieren"
code: []
scrollActiveLine: []
sourceRevision: "4a4117e90cbef96dedbb7a8bdaa81d392efb156a5c2e1f46588504feed585f72"
---
Importieren Sie in jeder JavaScript-Laufzeit `Stripe` und rufen Sie `initialize` mit einem [veröffentlichbaren Schlüssel](https://dashboard.stripe.com/apikeys) auf, bevor Sie eine Zahlungsoberfläche erstellen oder anzeigen.

```ts
import { Stripe } from '@capacitor-community/stripe';

export async function initialize(): Promise<void> {
  await Stripe.initialize({
    publishableKey: 'Your Publishable Key',
  });
}
```

<!-- !::initialize:: -->

<!-- !::StripeInitializationOptions:: -->

Erstellen Sie im [Stripe Dashboard](https://dashboard.stripe.com/register) einen veröffentlichbaren Schlüssel. Liefern Sie den geheimen Schlüssel niemals an den Client aus.

## Stripe Connect

Setzen Sie das optionale `stripeAccount`, um Plugin-API-Aufrufe für ein [verbundenes Konto](https://stripe.com/docs/connect/authentication) auszuführen.

```ts
await Stripe.initialize({
  publishableKey: 'Your Publishable Key',
  stripeAccount: 'acct_xxxxxxxxxxxxx',
});
```

Um unter iOS in derselben App-Sitzung zum Plattformkonto zurückzukehren, rufen Sie vor dem Erstellen der nächsten Zahlungsoberfläche `await Stripe.initialize({ publishableKey })` mit dem veröffentlichbaren Schlüssel der Plattform auf und lassen Sie `stripeAccount` weg.

Unter Android kann Google Pay außerdem `com.getcapacitor.community.stripe.stripe_account` aus Anwendungsmetadaten lesen. Siehe [Google Pay](/docs/google-pay).

## Weiterleitungsbasierte Zahlungsmethoden unter iOS

Zahlungsmethoden, die Ihre Anwendung zur Authentifizierung verlassen, beispielsweise PayPal und einige Bankzahlungsmethoden, benötigen eine Rückkehr-URL. Unter iOS bietet Stripe ansonsten geeignete weiterleitungsbasierte Zahlungsmethoden in PaymentSheet oder PaymentFlow nicht an, wenn `returnURL` nicht konfiguriert ist. Siehe die Stripe-[Anleitung für iOS-Rückkehr-URLs](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios#ios-set-up-return-url).

Registrieren Sie in `ios/App/App/Info.plist` ein eigenes URL-Schema für Ihre Anwendung. Ersetzen Sie `your-app` durch ein Schema, das für Ihre Anwendung eindeutig ist:

```xml plist:ios/App/App/Info.plist
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleTypeRole</key>
    <string>Editor</string>
    <key>CFBundleURLName</key>
    <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>your-app</string>
    </array>
  </dict>
</array>
```

Übergeben Sie eine URL mit diesem Schema an `createPaymentSheet` oder `createPaymentFlow` und leiten Sie anschließend passende App-Open-Ereignisse an Stripe weiter:

```ts
import { App } from '@capacitor/app';
import { Stripe } from '@capacitor-community/stripe';

const STRIPE_RETURN_URL = 'your-app://stripe-redirect';

await App.addListener('appUrlOpen', async ({ url }) => {
  if (url.startsWith(STRIPE_RETURN_URL)) {
    await Stripe.handleURLCallback({ url });
  }
});

await Stripe.createPaymentSheet({
  paymentIntentClientSecret,
  returnURL: STRIPE_RETURN_URL,
});
```

Verwenden Sie dieselbe Einrichtung mit `createPaymentFlow` und `EmbeddedPaymentElement.create()`. Das eigene Schema in `Info.plist`, das Schema in `returnURL` und die vom Listener geprüfte URL müssen übereinstimmen. Die Verfügbarkeit von Zahlungsmethoden hängt außerdem vom Intent, der Währung, dem Land, dem Stripe-Konto, den Dashboard-Einstellungen und der Unterstützung durch das Stripe SDK ab.

### handleURLCallback

`handleURLCallback` ist ausschließlich für iOS verfügbar. Es übergibt die eingehende Rückkehr-URL an das Stripe SDK, damit weiterleitungsbasierte Authentifizierung abgeschlossen und der Browser geschlossen werden kann.

<!-- !::handleURLCallback:: -->

<!-- !::StripeURLHandlingOptions:: -->

Die Methode ist unter Android und im Web nicht implementiert. Übergeben Sie ausschließlich passende Stripe-Rückkehr-URLs. Verarbeitet Stripe die URL nicht, wird das Promise zurückgewiesen und Sie sollten Ihre normale Deep-Link-Verarbeitung fortsetzen.

## Beispiel

### Angular

Warten Sie beim Anwendungsstart mit `provideAppInitializer` auf den Abschluss der Initialisierung. Siehe das [vollständige Angular-Startbeispiel](/docs/angular). Wenn Sie die Initialisierung mit `void` im Konstruktor einer Komponente anstoßen, können Zahlungsaktionen beginnen, bevor das Plugin bereit ist.

### React

`CapacitorStripeProvider` initialisiert das Plugin für Sie. Siehe [React](/docs/react).
