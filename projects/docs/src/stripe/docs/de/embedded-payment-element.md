---
title: "Embedded Payment Element"
sourceRevision: "48b70497c1db160b8be1d1fe17c9de48550fb098b3d212ec863eeedc2cf3a02f"
---

# Zahlungsmethoden in die Bestellansicht einbetten

Mit dem nativen Embedded Payment Element von Stripe können Sie die Bestellübersicht und die Bezahlschaltfläche im Weblayout Ihrer iOS- oder Android-App platzieren. Wenn der Kunde eine Zahlungsmethode auswählt, kann sich ein natives Sheet von Stripe öffnen, in dem der Kunde die Angaben zur gewählten Zahlungsmethode eingibt.

## Installation

Payment 9.0.0 verwendet WebView Native UI Engine 1.2.0, die Capacitor 9 unterstützt. Android und Swift Package Manager lösen die passende native Abhängigkeit automatisch auf. Für einen eingebetteten Checkout mit CocoaPods müssen Sie zusätzlich den passenden lokalen Pod installieren.

```sh
npm install --save-exact @webview-native-ui/engine@1.2.0
```

Fügen Sie im Podfile die folgenden Zeilen im vorhandenen App-Target nach dem Aufruf von `capacitor_pods` ein und führen Sie `npx cap sync ios` aus. Passen Sie bei einer abweichenden Projektstruktur beide Pfade an.

```ruby
pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
pod 'CapacitorCommunityStripe/Embedded', :path => '../../node_modules/@capacitor-community/stripe'
```

## Ionic-Overlays

Wenn Ihre Ionic-App modale Dialoge, Warnmeldungen oder andere Overlays über der Zahlungsmethodenauswahl anzeigt, installieren Sie `@webview-native-ui/engine@1.2.0` als App-Abhängigkeit. Aktivieren Sie die Overlay-Erkennung einmal beim Start, bevor Sie das erste Overlay anzeigen.

```ts
import { enableSupportIonicOverlays } from '@webview-native-ui/engine/ionic';

enableSupportIonicOverlays();
```

## Auswahl einbinden und Zahlung bestätigen

[Initialisieren Sie Stripe](initialize.md) einmal. Lassen Sie Ihr Backend den Gesamtbetrag der Bestellung berechnen und einen PaymentIntent erstellen. Es gibt dessen Client Secret, den Betrag in der kleinsten Währungseinheit und die Währung zurück. Verwenden Sie dieselben Werte beim Einbinden der Auswahl.

```html
<div id="payment-methods" style="min-height: 1px"></div>
<button id="pay" disabled>Pay</button>
```

```ts
import { EmbeddedPaymentElement, EmbeddedPaymentElementEventsEnum, Stripe } from '@capacitor-community/stripe';

const host = document.querySelector<HTMLElement>('#payment-methods')!;
const pay = document.querySelector<HTMLButtonElement>('#pay')!;
const listener = await Stripe.addListener(EmbeddedPaymentElementEventsEnum.Change, ({ ready, height }) => {
  pay.disabled = !ready;
  if (height) host.style.height = `${height}px`;
});
const payment = await EmbeddedPaymentElement.create(host, {
  merchantDisplayName: 'My store',
  amount: order.amount,
  currency: order.currency,
  paymentIntentClientSecret: order.clientSecret,
});

pay.onclick = async () => {
  pay.disabled = true;
  const { paymentResult } = await payment.confirm();
  showPaymentStatus(paymentResult);
};
```

Warten Sie auf den Abschluss von `create()`, um das eingebundene Element zu erhalten, und fangen Sie Fehler bei der Einrichtung ab. Das Feld `ready` im Change-Ereignis zeigt an, wann Sie `confirm()` aufrufen können.

Übergeben Sie bei Zahlungen mit Weiterleitung unter iOS die Option `returnURL` an `create()` und leiten Sie die eingehende URL an `Stripe.handleURLCallback()` weiter. Siehe [Rückkehr-URL unter iOS einrichten](initialize.md#redirect-based-payment-methods-on-ios).

Im Web wird das von `create()` zurückgegebene Promise mit dem Capacitor-Fehler `UNIMPLEMENTED` abgelehnt. Binden Sie unter iOS und Android immer nur ein Element ein. Warten Sie auf den Abschluss von `destroy()`, bevor Sie es ersetzen. Registrieren Sie den Change-Listener vor dem Aufruf von `create()`, damit er den Anfangszustand empfängt.

Binden Sie das Element erst ein, wenn der Host sichtbar ist. Übergeben Sie einen rechteckigen Block im Hauptdokument, dessen Breite und Höhe größer als null sind. Für einen leeren Block können Sie die oben gezeigte Mindesthöhe verwenden. Richten Sie die Seiten parallel zu den Achsen des Viewports aus und lassen Sie den Block wachsen, wenn Stripe die Inhaltshöhe meldet. Das Element bleibt eingebunden, bis die Bestellansicht geschlossen wird. Geben Sie beim Verlassen der Seite beide Ressourcen frei, auch wenn Ionic die Seite bei der Navigation im Cache behält.

```ts
await listener.remove();
await payment.destroy();
```

Beim Wechsel zu einem anderen Dokument wird die native Auswahl freigegeben. Stellt die App das Checkout-Dokument aus dem Back-Forward-Cache wieder her, binden Sie die Auswahl beim Ereignis `pageshow` erneut ein, wenn `event.persisted` den Wert true hat.

Die Bestätigung gibt in `paymentResult` einen der Werte Completed, Canceled oder Failed aus `EmbeddedPaymentElementEventsEnum` zurück. Das zugehörige Ereignis wird ebenfalls ausgelöst. Abonnieren Sie `EmbeddedPaymentElementEventsEnum.Failed`, um die Fehlermeldung des SDK in `{ error }` zu erhalten.

Wird das Element während der Bestätigung entfernt, wird das Promise für die Bestätigung abgelehnt und das Plugin stellt keine weiteren Ergebnisereignisse für diesen Vorgang zu. Bei Stripe kann die Zahlung dennoch abgeschlossen werden.

Unter Android kann die Activity während der Authentifizierung des Kunden neu erstellt werden. Die wiederhergestellte Checkout-Ansicht kann dadurch das Ergebnis der Bestätigung verpassen. Bewahren Sie die Bestell-ID über die Neuerstellung hinweg auf und fragen Sie Ihr Backend nach dem Status des ursprünglichen PaymentIntent, bevor Sie die Bezahlschaltfläche wieder freigeben. Zeigen Sie die Bestellung gegebenenfalls als bezahlt oder in Bearbeitung an. Bieten Sie einen neuen Versuch nur an, wenn das Backend bestätigt, dass für die Bestellung weiterhin eine Zahlung erforderlich ist.

Das Ergebnis der Bestätigung beschreibt den Ablauf auf dem Client. Lösen Sie die Erfüllung der Bestellung über einen verifizierten Stripe-Webhook aus. Siehe [Serverintegration](server-integration.md).

## Überlappungen mit App-Leisten vermeiden

Wenn Inhalt unter einer durchscheinenden Kopfzeile oder einer schwebenden Tableiste scrollt, übergeben Sie einen `visibleArea`-Callback an `create()`. Geben Sie darin das verfügbare Rechteck in CSS-Pixeln relativ zum Viewport zurück. Die Platzierung folgt beweglichen Leisten, auch wenn der Host seine Position behält. Nur in der Schnittfläche mit dem verfügbaren Bereich ist die native Auswahl sichtbar und nimmt Berührungen entgegen. Geben Sie `undefined` zurück, um die übliche Begrenzung durch Viewport und Scrollcontainer zu verwenden.

```ts
const payment = await EmbeddedPaymentElement.create(host, {
  ...paymentOptions,
  visibleArea: () => {
    const top = header.getBoundingClientRect().bottom;
    const bottom = tabBar.getBoundingClientRect().top;
    return { x: 0, y: top, width: window.innerWidth, height: Math.max(0, bottom - top) };
  },
});
```
