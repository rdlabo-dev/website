---
title: "ApplePay"
code: ["/docs/stripe/apple-pay/apple-pay.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"1.-isapplepayavailable","activeLine":{"apple-pay.ts":[4,10]}},{"id":"2.-createapplepay","activeLine":{"apple-pay.ts":[15,31]}},{"id":"3.-presentapplepay","activeLine":{"apple-pay.ts":[31,37]}},{"id":"4.-addlistener","activeLine":{"apple-pay.ts":[11,14]}}]
sourceRevision: "c92b0ff8010840d7cc2ec6d6000bdb2d51aaa25b6fca4bef53ca857f27c1fa75"
---
Apple Pay confirma un PaymentIntent en una sola presentación.

https://stripe.com/docs/apple-pay

[![Image from Gyazo](https://i.gyazo.com/d632147e6d3b33dcc8e28f3ecc898a99.gif)](https://gyazo.com/d632147e6d3b33dcc8e28f3ecc898a99)

## Plataformas compatibles

| Plataforma | Apple Pay                                      |
| -------- | ---------------------------------------------- |
| iOS      | `STPApplePayContext` nativo                    |
| Android  | Sin implementar                                |
| Web      | Payment Request Button (`stripe-pwa-elements`) |

`updateApplePaySheet` y las actualizaciones del contacto de envío solo funcionan en iOS. En la web, `updateApplePaySheet` lanza un error que indica que no está implementado. Android rechaza `isApplePayAvailable`, `createApplePay` y `presentApplePay`.

## Prepara la configuración

- Registra un Apple Merchant ID
- Crea un certificado de Apple Pay
- Habilita Apple Pay en Xcode

https://stripe.com/docs/apple-pay#merchantid

En `createApplePay`, el valor de `merchantIdentifier` debe coincidir con el identificador de comercio registrado en la cuenta de [Apple Developer](https://developer.apple.com/account/resources/identifiers/add/merchant) y en Xcode. No pases `merchantDisplayName` aquí. Esa opción corresponde a PaymentSheet y PaymentFlow.

## 1. isApplePayAvailable

Comprueba el dispositivo antes de crear una solicitud. La promesa se resuelve cuando Apple Pay está disponible y se rechaza en caso contrario.

```ts
import { ApplePayEventsEnum, Stripe } from '@capacitor-community/stripe';

try {
  await Stripe.isApplePayAvailable();
} catch {
  return;
}
```

<!-- !::isApplePayAvailable:: -->

## 2. createApplePay

`paymentSummaryItems.amount` usa la unidad principal de la moneda: `10.99` equivale a 10,99 USD. En cambio, el importe del PaymentIntent de Stripe en el servidor se expresa en la unidad mínima (`1099` para ese mismo importe en USD). El total mostrado debe corresponder al importe del Intent en el servidor.

Obtén un secreto de cliente de PaymentIntent de tu servidor según la guía de [integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration). A continuación, pasa `paymentIntentClientSecret`, `paymentSummaryItems`, `merchantIdentifier`, `countryCode` y `currency`.

```ts
import { firstValueFrom } from 'rxjs';

const { paymentIntent } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createApplePay({
  paymentIntentClientSecret: paymentIntent,
  paymentSummaryItems: [
    {
      label: 'Product Name',
      amount: 10.99,
    },
  ],
  merchantIdentifier: 'merchant.com.getcapacitor.stripe',
  countryCode: 'US',
  currency: 'USD',
});
```

<!-- !::createApplePay:: -->

<!-- !::CreateApplePayOption:: -->

`requiredShippingContactFields` solicita a Apple Pay la dirección postal, el teléfono, el correo electrónico o el nombre. `allowedCountries` rechaza los países de envío que no figuran en la lista.

## 3. presentApplePay

```ts
const result = await Stripe.presentApplePay();
if (result.paymentResult === ApplePayEventsEnum.Completed) {
  // Actualiza solo la interfaz. Antes de entregar el pedido, verifica el pago en el servidor mediante webhooks.
}
```

<!-- !::presentApplePay:: -->

<!-- !::ApplePayResultInterface:: -->

Trata `Canceled` como cancelación y `Failed` como error.

## 4. addListener

Registra los listeners al arrancar la aplicación. Consulta [Listeners de eventos](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners).

```ts
Stripe.addListener(ApplePayEventsEnum.Completed, () => {
  console.log('ApplePayEventsEnum.Completed');
});
```

<!-- !::ApplePayEventsEnum:: -->

## 5. updateApplePaySheet

En iOS, `DidSelectShippingContact` incluye `contact` y `updateId`. Recalcula los totales y llama a `updateApplePaySheet` con ese `updateId`. Si JavaScript no responde en 25 segundos, la hoja nativa conserva las últimas partidas aceptadas. Las actualizaciones mantienen los métodos de envío actuales.

El ejemplo de envío supone que el servidor también actualiza el total del Intent a 15,99 USD. `updateApplePaySheet` solo modifica el resumen mostrado. No modifica el PaymentIntent en el servidor.

`paymentSummaryItems` debe ser una lista. Envía una lista vacía (`[]`) para reconocer la selección actual sin cambiar las partidas existentes. En una lista no vacía, cada partida debe tener una etiqueta de texto no vacía y un importe numérico finito. Se permiten descuentos negativos, pero el total final debe ser igual o superior a cero. Los datos no válidos se rechazan sin consumir la actualización pendiente y se pueden corregir y reenviar antes de que venza el plazo. Solo se acepta el `updateId` de la selección de contacto más reciente. Se rechazan los intentos duplicados u obsoletos.

```ts
Stripe.addListener(ApplePayEventsEnum.DidSelectShippingContact, async (data) => {
  await Stripe.updateApplePaySheet({
    updateId: data.updateId,
    paymentSummaryItems: [
      { label: 'Product Name', amount: 10.99 },
      { label: 'Shipping', amount: 5.0 },
      { label: 'Total', amount: 15.99 },
    ],
  });
});
```

<!-- !::updateApplePaySheet:: -->

<!-- !::DidSelectShippingContact:: -->

<!-- !::PaymentSummaryItem:: -->

La propiedad `DidCreatePaymentMethod` incluye la información de contacto de envío, después de que Apple haya creado el método de pago. Apple no devuelve la dirección completa del destinatario hasta que el pago sea exitoso.

<!-- !::DidCreatePaymentMethod:: -->

<!-- !::ShippingContact:: -->

## Referencia

- [Apple Pay (iOS)](https://stripe.com/docs/apple-pay)
- [Nombre del comercio en la hoja de Apple Pay](https://github.com/capacitor-community/stripe/issues/115)
