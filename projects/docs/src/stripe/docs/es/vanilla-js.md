---
title: "Inicio rápido con JavaScript sin framework"
code: []
scrollActiveLine: []
sourceRevision: "f0552f127c5436067c6c64745a9682837dc7ec06a915f2cde89a03f51cf8680c"
---
Web utiliza los elementos personalizados `stripe-pwa-elements`. Es necesario instalar las dependencias compatibles y registrar esos elementos una sola vez, durante el proceso de inicio, antes de presentar la interfaz de usuario de Stripe.

```bash
npm install stripe-pwa-elements@^5.3.0
```

```ts
import { defineCustomElements } from 'stripe-pwa-elements/loader';
import { Stripe } from '@capacitor-community/stripe';

defineCustomElements();

await Stripe.initialize({
  publishableKey: 'Your Publishable Key',
});
```

`stripe-pwa-elements` es una biblioteca de plantillas. Si necesita los detalles relacionados con el cargador, consulte la [documentación de Stencil](https://stenciljs.com/docs/overview).

En la web, PaymentSheet y PaymentFlow muestran un formulario de tarjeta en una ventana modal. No se muestra la PaymentSheet nativa de Stripe. Apple Pay y Google Pay utilizan Payment Request Button y requieren HTTPS. En la web se ignoran muchas opciones nativas, como `defaultBillingDetails`, `billingDetailsCollectionConfiguration`, `enableApplePay` y `enableGooglePay`.
