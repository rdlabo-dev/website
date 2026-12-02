---
title: "Integración con el servidor"
code: []
scrollActiveLine: []
sourceRevision: "79c27e0252cc6f0589f6711196ce3f772b75ef998763acfd35cd67689ba38728"
---
`@capacitor-community/stripe` solo acepta valores que pueden enviarse al cliente. Tu servidor crea los PaymentIntent, SetupIntent, Customer y claves efímeras con la clave secreta de Stripe. El complemento nunca llama a la API que requiere esa clave.

## Mantén la clave secreta en el servidor

Conserva `sk_live_...` y `sk_test_...` en el servidor. Distribuye en la aplicación solo la clave publicable mediante `Stripe.initialize` o los metadatos de Google Pay en Android. No incluyas la clave secreta en la configuración de Capacitor, el control de versiones ni los registros del cliente.

## Autenticación de las solicitudes

Autentica al usuario y selecciona su Customer en el servidor. Calcula el importe y la moneda del pedido a partir de los datos de productos y pedidos del servidor. No confíes en importes ni ID de Customer arbitrarios enviados por el cliente. Usa idempotencia al reintentar la creación de un pago y verifica las firmas de los webhooks antes de cambiar el estado del pedido.

Los endpoints de la demo devuelven las estructuras que se muestran a continuación. Sus rutas de prueba públicas no implementan la autenticación ni la autorización de pedidos necesarias en producción. Adapta el formato de respuesta e implementa tus propios controles de acceso.

## Secretos de cliente

Crea un [PaymentIntent](https://stripe.com/docs/payments/payment-intents) para cobrar ahora o un [SetupIntent](https://stripe.com/docs/payments/save-and-reuse) para guardar el método de pago para más adelante. Devuelve a la aplicación el **secreto de cliente** del Intent. No envíes la clave secreta de Stripe ni un cargo sin procesar.

Las claves efímeras de Customer son opcionales. Combínalas con el ID de Customer para mostrar métodos guardados en PaymentSheet o PaymentFlow. Si envías `customerId` al complemento, también debes enviar `customerEphemeralKeySecret`. Un PaymentIntent sin Customer es válido.

Asocia los campos del servidor con las opciones del plugin:

| Campo del servidor    | Opción del plugin                |
| --------------- | ---------------------------- |
| `paymentIntent` | `paymentIntentClientSecret`  |
| `setupIntent`   | `setupIntentClientSecret`    |
| `ephemeralKey`  | `customerEphemeralKeySecret` |
| `customer`      | `customerId`                 |

## Estructura de las respuestas

PaymentIntent con un Customer:

```json
{
  "paymentIntent": "pi_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

SetupIntent con un Customer:

```json
{
  "setupIntent": "seti_..._secret_...",
  "ephemeralKey": "ek_...",
  "customer": "cus_..."
}
```

PaymentIntent sin un Customer:

```json
{
  "paymentIntent": "pi_..._secret_..."
}
```

Apple Pay utiliza un secreto de cliente de PaymentIntent. Google Pay también utiliza uno de PaymentIntent en la web. En Android admite además un secreto de cliente de SetupIntent mediante la opción que conserva el nombre `paymentIntentClientSecret`. En las plataformas nativas, PaymentSheet y PaymentFlow aceptan el secreto de cualquiera de los dos tipos de Intent, con o sin campos de Customer. En la implementación web actual, PaymentSheet solo admite PaymentIntent y PaymentFlow admite ambos.

## Los webhooks como fuente de verdad

En el dispositivo, `Completed` indica que la interfaz completó su flujo. No demuestra que Stripe haya capturado los fondos. Tramita el pedido solo cuando el servidor confirme el pago, por ejemplo mediante un [webhook de Stripe](https://docs.stripe.com/webhooks) verificado para `payment_intent.succeeded`. `setup_intent.succeeded` indica que se guardó un método de pago para usarlo más adelante. No se ha realizado ningún cobro por ese hecho.

Trata `Canceled` como el cierre de la hoja por parte del cliente y `Failed` y `FailedToLoad` como errores. Si el Intent anterior ya no se puede confirmar, crea uno nuevo antes de reintentar.

El servidor de demostración oficial que muestra las formas mencionadas anteriormente es [capacitor-community/stripe/demo/server](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/server).
