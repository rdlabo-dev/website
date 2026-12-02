---
title: "Google Pay"
code: ["/docs/stripe/google-pay/strings.xml.md","/docs/stripe/google-pay/android-manifest.xml.md","/docs/stripe/google-pay/google-pay.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{}},{"id":"strings.xml","activeLine":{"strings.xml":[7,14]}},{"id":"androidmanifest.xml","activeLine":{"AndroidManifest.xml":[36,60]}},{"id":"1.-isgooglepayavailable","activeLine":{"google-pay.ts":[4,10]}},{"id":"2.-creategooglepay","activeLine":{"google-pay.ts":[15,33]}},{"id":"3.-presentgooglepay","activeLine":{"google-pay.ts":[33,39]}},{"id":"4.-addlistener","activeLine":{"google-pay.ts":[11,14]}}]
sourceRevision: "c090076843b1adc41331160d733299227a6c2ca81c53fe259d98a4c092ee1f76"
---
Google Pay confirma un PaymentIntent en una sola presentación. La implementación en Android también acepta un SetupIntent; en cambio, la implementación en la web no lo hace.

https://stripe.com/docs/google-pay

En la web, Google Pay utiliza el botón “Solicitar Pago”. La aplicación se ejecuta mediante HTTPS, tanto en la fase de desarrollo como en la producción.

https://stripe.com/docs/stripe-js/elements/payment-request-button?platform=html-js-testing-google-pay#html-js-prerequisites

## Plataformas compatibles

| Plataforma | Google Pay                                         |
| -------- | -------------------------------------------------- |
| Android  | `GooglePayLauncher` nativo (requiere los metadatos de la aplicación) |
| iOS      | Sin implementar                                    |
| Web      | Payment Request Button (`stripe-pwa-elements`)     |

iOS rechaza `isGooglePayAvailable`, `createGooglePay` y `presentGooglePay`. Android lee la configuración de Google Pay de los metadatos al cargar el plugin, por lo que en Android no basta con llamar a `initialize`.

## Prepara la configuración

### strings.xml

En `android/app/src/main/res/values/strings.xml`, añade:

- `publishable_key` (clave publicable de Stripe)
- `enable_google_pay`
- `country_code`
- `merchant_display_name`
- `google_pay_is_testing`

```xml
<string name="publishable_key">Your Publishable Key</string>
<bool name="enable_google_pay">true</bool>
<string name="country_code">US</string>
<string name="merchant_display_name">Widget Store</string>
<bool name="google_pay_is_testing">true</bool>
```

Stripe Connect opcional en Google Pay para Android:

```xml
<string name="stripe_account">acct_xxxxxxxxxxxxx</string>
```

### AndroidManifest.xml

En `android/app/src/main/AndroidManifest.xml`, añade lo siguiente dentro de `manifest > application`:

```xml
<meta-data
  android:name="com.google.android.gms.wallet.api.enabled"
  android:value="true" />

<meta-data
  android:name="com.getcapacitor.community.stripe.enable_google_pay"
  android:value="@bool/enable_google_pay"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.publishable_key"
  android:value="@string/publishable_key"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.country_code"
  android:value="@string/country_code"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.merchant_display_name"
  android:value="@string/merchant_display_name"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.google_pay_is_testing"
  android:value="@bool/google_pay_is_testing"/>
```

Cuenta conectada opcional:

```xml
<meta-data
  android:name="com.getcapacitor.community.stripe.stripe_account"
  android:value="@string/stripe_account"/>
```

#### Opcional: configura estos valores si solicitas datos del usuario

```xml
<bool name="email_address_required">true</bool>
<bool name="phone_number_required">true</bool>
<bool name="billing_address_required">true</bool>
<string name="billing_address_format">Full</string>
```

```xml
<meta-data
  android:name="com.getcapacitor.community.stripe.email_address_required"
  android:value="@bool/email_address_required"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.phone_number_required"
  android:value="@bool/phone_number_required"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.billing_address_required"
  android:value="@bool/billing_address_required"/>

<meta-data
  android:name="com.getcapacitor.community.stripe.billing_address_format"
  android:value="@string/billing_address_format"/>
```

#### Opcional: si Google Pay puede utilizarse sin un método de pago guardado

Si se establece en false, Google Pay se considera disponible aunque el cliente aún no tenga métodos de pago en su cartera de Google Pay. El valor predeterminado es true.

```xml
<bool name="google_pay_existing_payment_method_required">false</bool>
```

```xml
<meta-data
  android:name="com.getcapacitor.community.stripe.google_pay_existing_payment_method_required"
  android:value="@bool/google_pay_existing_payment_method_required"/>
```

## 1. isGooglePayAvailable

La promesa se resuelve cuando Google Pay está listo. En caso contrario, se rechaza.

```ts
import { GooglePayEventsEnum, Stripe } from '@capacitor-community/stripe';

try {
  await Stripe.isGooglePayAvailable();
} catch {
  return;
}
```

<!-- !::isGooglePayAvailable:: -->

## 2. createGooglePay

`paymentSummaryItems.amount` usa la unidad principal de la moneda: `10.99` equivale a 10,99 USD. En cambio, el importe del PaymentIntent de Stripe en el servidor se expresa en la unidad mínima (`1099` para ese mismo importe en USD). El total mostrado debe corresponder al importe del Intent en el servidor.

Obtén un secreto de cliente de PaymentIntent de tu servidor. En Android también puedes usar el de un SetupIntent. Consulta [Integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration). La opción se llama `paymentIntentClientSecret` para ambos tipos de Intent. La web requiere además `paymentSummaryItems`, `merchantIdentifier`, `countryCode` y `currency`.

```ts
import { firstValueFrom } from 'rxjs';

const { paymentIntent } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
  }>(environment.api + 'intent', {}),
);

await Stripe.createGooglePay({
  paymentIntentClientSecret: paymentIntent,

  // Solo para la web. Google Pay no lo necesita en una aplicación Android.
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

<!-- !::createGooglePay:: -->

<!-- !::CreateGooglePayOption:: -->

:::message
`paymentSummaryItems`, `merchantIdentifier`, `countryCode` y `currency` son campos obligatorios en la versión web. En la versión para Android, en cambio, se utilizan los metadatos de país y nombre del comerciante.
:::

El secreto de cliente de un SetupIntent empieza con `seti_`. Android detecta ese prefijo y usa `presentForSetupIntent` con la opción `currency` de la creación (valor predeterminado: `USD`). No pases SetupIntent en la web: la implementación web confirma el pago con `confirmCardPayment`.

## 3. presentGooglePay

```ts
const result = await Stripe.presentGooglePay();
if (result.paymentResult === GooglePayEventsEnum.Completed) {
  // Actualiza solo la interfaz. Antes de entregar el pedido, verifica el pago en el servidor mediante webhooks.
}
```

<!-- !::presentGooglePay:: -->

<!-- !::GooglePayResultInterface:: -->

Trata `Canceled` como una cancelación y `Failed` como un error. Si Android vuelve a crear la Activity, da preferencia a los listeners de resultados. Consulta [Listeners de eventos](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners).

## 4. addListener

```ts
Stripe.addListener(GooglePayEventsEnum.Completed, () => {
  console.log('GooglePayEventsEnum.Completed');
});
```

<!-- !::GooglePayEventsEnum:: -->

## Referencia

- [Google Pay (Android)](https://stripe.com/docs/google-pay)
- [Google Pay (web)](https://stripe.com/docs/stripe-js/elements/payment-request-button?platform=html-js-testing-google-pay#html-js-prerequisites)
