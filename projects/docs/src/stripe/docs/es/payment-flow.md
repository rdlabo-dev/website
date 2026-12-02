---
title: "PaymentFlow"
code: ["/docs/stripe/payment-flow/payment-flow.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"1.-createpaymentflow","activeLine":{"payment-flow.ts":[9,23]}},{"id":"2.-presentpaymentflow","activeLine":{"payment-flow.ts":[23,27]}},{"id":"3.-confirmpaymentflow","activeLine":{"payment-flow.ts":[27,33]}},{"id":"4.-addlistener","activeLine":{"payment-flow.ts":[4,8]}}]
sourceRevision: "01952aa2aa51dc02de4b479714421c9d37805d9d52b0c6f5b9f2a1607df92e75"
---
PaymentFlow separa la recolección de datos y la confirmación del pago. `presentPaymentFlow` recopila la información sobre el método de pago y devuelve una respuesta indicando que el pago está pendiente. `confirmPaymentFlow`, por su parte, confirma el pago más adelante, generalmente después de una pantalla de revisión de los datos.

[![Image from Gyazo](https://i.gyazo.com/736450bb2e267eab0bba578e366fcba5.gif)](https://gyazo.com/736450bb2e267eab0bba578e366fcba5)

Utiliza un [PaymentIntent](https://stripe.com/docs/payments/payment-intents) o un [SetupIntent](https://stripe.com/docs/payments/save-and-reuse?platform=web). Crea estos objetos en tu servidor. Consulta [Integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration).

## Plataformas compatibles

| Plataforma | PaymentFlow |
| --- | --- |
| iOS | PaymentSheet.FlowController nativo |
| Android | PaymentSheet.FlowController nativo |
| Web | Modal de tarjeta de `stripe-pwa-elements` |

La web admite `paymentIntentClientSecret` o `setupIntentClientSecret` y, de forma opcional, `withZipCode`. En la web se ignoran opciones exclusivas de las plataformas nativas como `defaultBillingDetails`, `shippingDetails`, `billingDetailsCollectionConfiguration`, `enableApplePay`, `enableGooglePay`, `style` y `returnURL`.

## 1. createPaymentFlow

Obtén del servidor los secretos que se pueden enviar al cliente y llama a `createPaymentFlow`. Proporciona **solo uno** entre `paymentIntentClientSecret` y `setupIntentClientSecret`. `customerId` y `customerEphemeralKeySecret` son opcionales como pareja. Si indicas `customerId`, también debes indicar `customerEphemeralKeySecret`.

```ts
import { firstValueFrom } from 'rxjs';
import { PaymentFlowEventsEnum, Stripe } from '@capacitor-community/stripe';

const { paymentIntent, ephemeralKey, customer } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createPaymentFlow({
  paymentIntentClientSecret: paymentIntent,
  customerEphemeralKeySecret: ephemeralKey,
  customerId: customer,
  merchantDisplayName: 'rdlabo',
});
```

<!-- !::createPaymentFlow:: -->

<!-- !::CreatePaymentFlowOption:: -->

En iOS, configura `returnURL` y `handleURLCallback` para PayPal, 3D Secure y otros métodos de pago con redirección. Sin una URL de retorno, Stripe omite estos métodos aunque cumplan los demás requisitos. Consulta [Métodos de pago con redirección en iOS](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/initialize#redirect-based-payment-methods-on-ios).

Desde v8.3.0, establece `allowsDelayedPaymentMethods: true` al crear la hoja para permitir métodos de pago diferidos compatibles como ACH y SEPA Debit en iOS y Android. El valor predeterminado es `false` y no afecta a la web. Activa los métodos en Stripe y configura el Intent para que los admita. Un resultado `Completed` puede indicar que el pago aún se está procesando. Espera al webhook que confirme el pago antes de tramitar el pedido. Consulta la [guía de Stripe sobre pagos diferidos](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios&type=payment#handle-post-payment-events).

## 2. presentPaymentFlow

Llama a `presentPaymentFlow` solo después de que `createPaymentFlow` se complete correctamente. El valor devuelto de `cardNumber` está enmascarado. El Intent todavía no está confirmado.

```ts
const presentResult = await Stripe.presentPaymentFlow();
console.log(presentResult); // { cardNumber: "●●●● ●●●● ●●●● ****" }
```

<!-- !::presentPaymentFlow:: -->

Si el cliente cancela, la promesa se rechaza o se emite el evento `Canceled`. Espera a `Created` o a un resultado correcto de `presentPaymentFlow` antes de llamar a `confirmPaymentFlow`.

## 3. confirmPaymentFlow

```ts
const confirmResult = await Stripe.confirmPaymentFlow();
if (confirmResult.paymentResult === PaymentFlowEventsEnum.Completed) {
  // Actualiza solo la interfaz. Antes de entregar el pedido, verifica el pago en el servidor mediante webhooks.
}
```

<!-- !::confirmPaymentFlow:: -->

<!-- !::PaymentFlowResultInterface:: -->

Trata `Canceled` como cancelación y `Failed` como error. Ninguno de los dos resultados autoriza por sí solo a tramitar el pedido.

## 4. addListener

Registra los listeners de resultados una sola vez, al iniciar la aplicación. Cuando Android vuelva a crear la Activity, da prioridad a los eventos, incluido `Created`, sobre la Promise. Consulta [Listeners de eventos](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners).

```ts
await Promise.all([
  Stripe.addListener(PaymentFlowEventsEnum.Created, (info) => {
    console.log(info.cardNumber);
  }),
  Stripe.addListener(PaymentFlowEventsEnum.Completed, () => {
    console.log('PaymentFlowEventsEnum.Completed');
  }),
  Stripe.addListener(PaymentFlowEventsEnum.Canceled, () => {
    console.log('PaymentFlowEventsEnum.Canceled');
  }),
  Stripe.addListener(PaymentFlowEventsEnum.Failed, (error) => {
    console.log('PaymentFlowEventsEnum.Failed', error);
  }),
]);
```

<!-- !::PaymentFlowEventsEnum:: -->

## Referencia

- [Completa el pago en tu propia interfaz (iOS)](https://stripe.com/docs/payments/accept-a-payment?platform=ios&ui=payment-sheet#ios-flowcontroller)
- [Completa el pago en tu propia interfaz (Android)](https://stripe.com/docs/payments/accept-a-payment?platform=android&ui=payment-sheet#android-flowcontroller)
