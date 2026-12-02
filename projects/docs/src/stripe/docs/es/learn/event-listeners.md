---
title: "Listeners de eventos"
code: []
scrollActiveLine: []
sourceRevision: "0654fb38a5aa55cb46f4574a2420fdad5a451ddd4a7fa1e7b6cc3cd7e5b337a3"
---
Utiliza los eventos como vía principal para recibir resultados. Registra los listeners de resultados de la aplicación una vez en cada arranque de JavaScript, lo antes posible y antes de mostrar la interfaz de Stripe. Por ejemplo, regístralos desde `main.ts`, en un inicializador o en un servicio singleton que se inicie con la aplicación.

```ts
import {
  ApplePayEventsEnum,
  GooglePayEventsEnum,
  PaymentFlowEventsEnum,
  PaymentSheetEventsEnum,
  Stripe,
} from '@capacitor-community/stripe';

await Promise.all([
  Stripe.addListener(PaymentSheetEventsEnum.Completed, () => handleCompleted()),
  Stripe.addListener(PaymentSheetEventsEnum.Canceled, () => handleCanceled()),
  Stripe.addListener(PaymentSheetEventsEnum.Failed, (error) => handleFailed(error)),
]);
```

<!-- !::PluginListenerHandle:: -->

## Recreación de la actividad en Android

Esto es especialmente importante en Android, donde la Activity y el entorno de JavaScript pueden volver a crearse mientras la interfaz de Stripe está abierta. El nuevo entorno de JavaScript debe registrar sus listeners durante el arranque.

La Promise de JavaScript original y el `PluginCall` de Capacitor no se pueden restaurar. Si Stripe entrega el resultado nativo después de la recreación, el complemento conserva el evento correspondiente hasta que haya un listener disponible. Esto se aplica a los eventos `Completed`, `Canceled` y `Failed` de PaymentSheet, PaymentFlow y Google Pay, y al evento `Created` de PaymentFlow.

Si la llamada original sigue disponible, la Promise se completa normalmente y el evento se entrega sin retenerse. El mecanismo alternativo conserva el resultado nativo únicamente en memoria. No lo almacena de forma persistente ni garantiza su recuperación si el sistema operativo termina el proceso.

Mantén los listeners de resultados de la aplicación durante toda la vida del entorno de JavaScript. Si necesitas recibir el resultado tras la recreación en Android, no registres los listeners en el manejador de un botón para después eliminarlos al desmontar la página.

## Eventos de PaymentSheet

<!-- !::addListener.PaymentSheetEventsEnum:: -->

<!-- !::PaymentSheetEventsEnum:: -->

Flujo habitual de PaymentSheet:

1. Registra los listeners del resultado al iniciar la aplicación.
2. Llama a `createPaymentSheet()`.
3. Espera `Loaded` o gestiona `FailedToLoad`.
4. Llama a `presentPaymentSheet()`.
5. Recibe uno de estos eventos: `Completed`, `Canceled` o `Failed`.

`Canceled` indica que el cliente cerró la hoja. Trátalo como una cancelación. `Failed` y `FailedToLoad` incluyen una cadena con el error. Antes de tramitar un pedido, comprueba el estado del Intent en el servidor con un [webhook](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration). El evento del cliente por sí solo es insuficiente.

## Eventos de PaymentFlow

<!-- !::addListener.PaymentFlowEventsEnum:: -->

<!-- !::PaymentFlowEventsEnum:: -->

Flujo habitual de PaymentFlow:

1. Registra los listeners del resultado al iniciar la aplicación.
2. Llama a `createPaymentFlow()`.
3. Espera `Loaded` o gestiona `FailedToLoad`.
4. Llama a `presentPaymentFlow()`.
5. Recibe `Opened` y luego `Created` con `{ cardNumber }`, o bien `Canceled`.
6. Llama a `confirmPaymentFlow()`.
7. Recibe uno de estos eventos: `Completed`, `Canceled` o `Failed`.

## Eventos de Apple Pay

<!-- !::addListener.ApplePayEventsEnum:: -->

<!-- !::ApplePayEventsEnum:: -->

`DidSelectShippingContact` incluye `contact` y `updateId`. En iOS, llama a `updateApplePaySheet` con ese `updateId` y los `paymentSummaryItems` actualizados. Si JavaScript no responde en 25 segundos, la hoja nativa vuelve a usar los últimos elementos aceptados y conserva los métodos de envío actuales. `updateApplePaySheet` no está implementado en Android ni en la web.

`DidCreatePaymentMethod` incluye el `contact` de envío. Apple solo devuelve la dirección completa una vez que el pago se realiza correctamente.

## Eventos de Google Pay

<!-- !::addListener.GooglePayEventsEnum:: -->

<!-- !::GooglePayEventsEnum:: -->

Google Pay está disponible en Android y en la web. No está implementado en iOS.
