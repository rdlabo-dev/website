---
title: "Inicialización en tu proyecto"
code: []
scrollActiveLine: []
sourceRevision: "4a4117e90cbef96dedbb7a8bdaa81d392efb156a5c2e1f46588504feed585f72"
---
En cada entorno de ejecución de JavaScript, importa `Stripe` y llama a `initialize` con una [clave publicable](https://dashboard.stripe.com/apikeys) antes de crear o mostrar una interfaz de pago.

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

Crea una clave publicable en el [Stripe Dashboard](https://dashboard.stripe.com/register). Nunca distribuyas la clave secreta en el cliente.

## Stripe Connect

Se puede establecer el valor opcional `stripeAccount` para realizar llamadas a la API del plugin, en relación con una cuenta [conectada](https://stripe.com/docs/connect/authentication).

```ts
await Stripe.initialize({
  publishableKey: 'Your Publishable Key',
  stripeAccount: 'acct_xxxxxxxxxxxxx',
});
```

En iOS, para volver a la cuenta de la plataforma en la misma sesión de la aplicación, llama a `await Stripe.initialize({ publishableKey })` con la clave publicable de la plataforma y omite `stripeAccount` antes de crear la siguiente interfaz de pago.

En Android, Google Pay también puede leer la información relacionada con el archivo `com.getcapacitor.community.stripe.stripe_account`, que se encuentra en los metadatos de la aplicación. Para más información, vea [Google Pay](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/google-pay).

## Métodos de pago con redirección en iOS

Los métodos que abren otra aplicación o el navegador para autenticarse, como PayPal y algunos métodos bancarios, necesitan una URL de retorno. Si no configuras `returnURL` en iOS, Stripe no ofrece en PaymentSheet ni en PaymentFlow los métodos por redirección que de otro modo estarían disponibles. Consulta la [guía de Stripe sobre URL de retorno en iOS](https://docs.stripe.com/payments/mobile/accept-payment?platform=ios#ios-set-up-return-url).

Regístrese un esquema de URL personalizado para su aplicación en `ios/App/App/Info.plist`. Reemplace `your-app` con un esquema único para su aplicación.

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

Seleccione una URL utilizando ese esquema, y luego envíela a `createPaymentSheet` o `createPaymentFlow`. De esta manera, los eventos de apertura de la aplicación se enviarán a Stripe.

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

Usa la misma configuración con `createPaymentFlow` y `EmbeddedPaymentElement.create()`. Deben coincidir el esquema personalizado de `Info.plist`, el de `returnURL` y el de la URL que comprueba el listener. La disponibilidad de los métodos de pago también depende del Intent, la moneda, el país, la cuenta de Stripe, la configuración del Dashboard y la compatibilidad del SDK de Stripe.

### handleURLCallback

`handleURLCallback` solo está disponible en iOS. Transfiere la URL de retorno recibida al SDK de Stripe para que termine la autenticación por redirección y se cierre el navegador.

<!-- !::handleURLCallback:: -->

<!-- !::StripeURLHandlingOptions:: -->

El método no está implementado en Android ni en la web. Pásale únicamente URL de retorno que correspondan a Stripe. Si Stripe no gestiona la URL, la promesa se rechaza. En ese caso continúa con el procesamiento normal de enlaces profundos.

## Ejemplo

### Angular

Se debe utilizar el método `provideAppInitializer` al iniciar la aplicación. Consulte el [ejemplo completo de inicio de Angular](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/angular). Iniciar la inicialización con `void` en el constructor de un componente permite que las acciones relacionadas con los pagos se ejecuten antes de que el plugin esté listo.

### React

El `CapacitorStripeProvider` inicializa el plugin por usted. Para más información, vea [React](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/react).
