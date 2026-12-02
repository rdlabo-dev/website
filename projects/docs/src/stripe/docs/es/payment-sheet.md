---
title: "PaymentSheet"
code: ["/docs/stripe/payment-sheet/payment-sheet.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"1.-createpaymentsheet","activeLine":{"payment-sheet.ts":[9,22]}},{"id":"2.-presentpaymentsheet","activeLine":{"payment-sheet.ts":[22,28]}},{"id":"3.-addlistener","activeLine":{"payment-sheet.ts":[4,8]}}]
sourceRevision: "2ef0f896a6b2286f80cef952b32ae1c8a7ce6140ef3014406df1847915897203"
---
PaymentSheet recopila los detalles de pago y confirma la intención de pago en una sola presentación. Si necesita un proceso de pago que incluya una confirmación posterior, utilice [PaymentFlow](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/payment-flow).

[![Image from Gyazo](https://i.gyazo.com/4356878ec43a90178ec3d831d6b47b10.gif)](https://gyazo.com/4356878ec43a90178ec3d831d6b47b10)

Usa un [PaymentIntent](https://stripe.com/docs/payments/payment-intents) para cobrar ahora o un [SetupIntent](https://stripe.com/docs/payments/save-and-reuse?platform=web) para guardar un método de pago para más adelante. Crea estos objetos en tu servidor. Consulta [Integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration).

## Plataformas compatibles

| Plataforma | PaymentSheet |
| --- | --- |
| iOS | PaymentSheet nativo de Stripe |
| Android | PaymentSheet nativo de Stripe |
| Web | Modal de tarjeta de `stripe-pwa-elements` |

En la web no se muestra la PaymentSheet nativa. `createPaymentSheet` utiliza `paymentIntentClientSecret` y, opcionalmente, `withZipCode`. Actualmente la implementación web no admite SetupIntent e ignora opciones exclusivas de plataformas nativas, como `defaultBillingDetails`, `shippingDetails`, `billingDetailsCollectionConfiguration`, `enableApplePay`, `enableGooglePay`, `style` y `returnURL`.

## 1. createPaymentSheet

Obtén del servidor los secretos que se pueden enviar al cliente y llama a `createPaymentSheet`. El complemento no accede a la API secreta de Stripe. Puedes usar `HttpClient`, `fetch` o cualquier cliente HTTP.

En iOS y Android, proporciona **solo uno** de estos dos valores: `paymentIntentClientSecret` o `setupIntentClientSecret`. En la web, proporciona `paymentIntentClientSecret`. `customerId` y `customerEphemeralKeySecret` son opcionales como pareja. Si indicas `customerId`, también debes indicar `customerEphemeralKeySecret`. Un PaymentIntent sin Customer es válido. Consulta la respuesta `intent/without-customer` de la demo en [Integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration).

```ts
import { firstValueFrom } from 'rxjs';
import { PaymentSheetEventsEnum, Stripe } from '@capacitor-community/stripe';

const { paymentIntent, ephemeralKey, customer } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createPaymentSheet({
  paymentIntentClientSecret: paymentIntent,
  customerId: customer,
  customerEphemeralKeySecret: ephemeralKey,
  merchantDisplayName: 'rdlabo',
});
```

<!-- !::createPaymentSheet:: -->

<!-- !::CreatePaymentSheetOption:: -->

Los ajustes nativos opcionales incluyen `style` (`alwaysLight` o `alwaysDark`, solo iOS), `enableApplePay` junto con `applePayMerchantId`, `enableGooglePay` y las opciones de recopilación de datos de facturación. En iOS, configura `returnURL` y `handleURLCallback` para PayPal, 3D Secure y otros métodos de pago con redirección. Sin URL de retorno, Stripe no ofrece estos métodos aunque cumplan los demás requisitos. Consulta [Métodos de pago con redirección en iOS](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/initialize#redirect-based-payment-methods-on-ios). `withZipCode` solo se aplica a la web. Para un SetupIntent, `currencyCode` es obligatorio cuando `enableGooglePay` es true.

Desde v8.3.0, establece `allowsDelayedPaymentMethods: true` al crear la hoja para permitir métodos de pago diferidos compatibles como ACH y SEPA Debit en iOS y Android. El valor predeterminado es `false` y no afecta a la web. Activa los métodos en Stripe y configura el Intent para que los admita. Un resultado `Completed` puede indicar que el pago aún se está procesando. Espera al webhook que confirme el pago antes de tramitar el pedido. Consulta la [guía de Stripe sobre pagos diferidos](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios&type=payment#handle-post-payment-events).

## 2. presentPaymentSheet

Llama a `presentPaymentSheet` solo después de que `createPaymentSheet` termine correctamente.

```ts
const result = await Stripe.presentPaymentSheet();
if (result.paymentResult === PaymentSheetEventsEnum.Completed) {
  // Actualiza solo la interfaz. Antes de entregar el pedido, verifica el pago en el servidor mediante webhooks.
}
```

En la web, si el cliente cancela, la promesa se resuelve con `paymentResult: PaymentSheetEventsEnum.Canceled`. Procesa este resultado además de gestionar `catch`. `Canceled` indica que el cliente cerró la hoja, mientras que `Failed` indica un error. Ninguno de los dos basta para tramitar el pedido.

<!-- !::presentPaymentSheet:: -->

<!-- !::PaymentSheetResultInterface:: -->

## 3. addListener

Se deben registrar los receptores de eventos una vez que la aplicación se inicia, antes de presentar la hoja de datos. Es recomendable utilizar eventos en lugar de Promise después de la recreación de la actividad en Android. Ver [Receptores de Eventos](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners).

```ts
await Promise.all([
  Stripe.addListener(PaymentSheetEventsEnum.Completed, () => {
    console.log('PaymentSheetEventsEnum.Completed');
  }),
  Stripe.addListener(PaymentSheetEventsEnum.Canceled, () => {
    console.log('PaymentSheetEventsEnum.Canceled');
  }),
  Stripe.addListener(PaymentSheetEventsEnum.Failed, (error) => {
    console.log('PaymentSheetEventsEnum.Failed', error);
  }),
]);
```

<!-- !::PaymentSheetEventsEnum:: -->

## Referencia

- [Acepta un pago (iOS)](https://stripe.com/docs/payments/accept-a-payment?platform=ios)
- [Acepta un pago (Android)](https://stripe.com/docs/payments/accept-a-payment?platform=android)
