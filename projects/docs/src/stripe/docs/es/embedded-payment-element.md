---
title: "Embedded Payment Element"
sourceRevision: "48b70497c1db160b8be1d1fe17c9de48550fb098b3d212ec863eeedc2cf3a02f"
---

# Integrar los métodos de pago en la pantalla del pedido

Usa el Embedded Payment Element nativo de Stripe en iOS o Android si el resumen del pedido y el botón de pago forman parte de la interfaz web de la aplicación. Al seleccionar un método de pago, Stripe puede abrir un panel nativo para que el cliente introduzca los datos de ese método de pago.

## Instalación

Payment 9.0.0 utiliza WebView Native UI Engine 1.2.0, compatible con Capacitor 9. Android y Swift Package Manager resuelven automáticamente la dependencia nativa correspondiente. Para integrar el selector con CocoaPods, instala también el pod local correspondiente.

```sh
npm install --save-exact @webview-native-ui/engine@1.2.0
```

Dentro del target existente de la aplicación en el Podfile, añade estas líneas después de la llamada a `capacitor_pods` y ejecuta `npx cap sync ios`. Ajusta ambas rutas si la estructura de tu proyecto difiere de la habitual.

```ruby
pod 'WebViewNativeUIEngine', :path => '../../node_modules/@webview-native-ui/engine'
pod 'CapacitorCommunityStripe/Embedded', :path => '../../node_modules/@capacitor-community/stripe'
```

## Superposiciones de Ionic

Si tu aplicación Ionic muestra ventanas modales, alertas u otras superposiciones sobre el selector de métodos de pago, instala `@webview-native-ui/engine@1.2.0` como dependencia de la aplicación. Activa el seguimiento de superposiciones una sola vez al iniciar la aplicación, antes de mostrar la primera.

```ts
import { enableSupportIonicOverlays } from '@webview-native-ui/engine/ionic';

enableSupportIonicOverlays();
```

## Montar el selector y confirmar el pago

[Inicializa Stripe](initialize.md) una sola vez. Haz que el servidor calcule el total del pedido, cree un PaymentIntent y devuelva su secreto de cliente, el importe en unidades monetarias menores y la moneda. Usa esos mismos valores al montar el selector.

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

Espera a que se resuelva `create()` para obtener el elemento montado y captura los errores de configuración. El campo `ready` del evento Change indica cuándo puedes llamar a `confirm()`.

Para pagos con redirección en iOS, pasa `returnURL` a `create()` y reenvía la URL entrante a `Stripe.handleURLCallback()`. Consulta la [configuración de la URL de retorno en iOS](initialize.md#redirect-based-payment-methods-on-ios).

En la Web, `create()` rechaza la promesa con el error `UNIMPLEMENTED` de Capacitor. En iOS y Android, monta un solo elemento a la vez y espera a que termine `destroy()` antes de sustituirlo. Registra el listener de Change antes de llamar a `create()` para recibir el estado inicial.

Monta el selector cuando su contenedor ya esté visible. Pasa un bloque rectangular del documento principal cuya anchura y altura sean mayores que cero. Para un bloque vacío puedes usar la altura mínima del ejemplo. Mantén sus lados paralelos a los ejes del área de visualización y permite que el bloque crezca cuando Stripe comunique la altura de su contenido. El selector permanece montado hasta que se cierra la pantalla del pedido. Al salir de la página, libera ambos recursos, incluso si Ionic conserva la página en caché al navegar.

```ts
await listener.remove();
await payment.destroy();
```

Al navegar a otro documento se libera el selector nativo. Si la aplicación restaura el documento de pago desde la caché de navegación hacia atrás y hacia delante, vuelve a montar el selector en `pageshow` cuando `event.persisted` sea true.

La confirmación devuelve en `paymentResult` uno de los valores Completed, Canceled o Failed de `EmbeddedPaymentElementEventsEnum`. También se emite el evento correspondiente. Suscríbete a `EmbeddedPaymentElementEventsEnum.Failed` para recibir el mensaje de error del SDK en `{ error }`.

Si se desmonta el elemento mientras se confirma el pago, la promesa de confirmación se rechaza y el plugin deja de enviar los eventos de resultado de esa operación. El pago aún puede completarse en Stripe.

En Android, la Activity puede volver a crearse durante la autenticación del cliente. La pantalla de pago restaurada podría no recibir el resultado de la confirmación. Conserva el identificador del pedido durante la recreación y consulta en el servidor el estado del PaymentIntent original antes de volver a habilitar el botón de pago. Indica si el pedido está pagado o en proceso, según corresponda. Ofrece un nuevo intento solo cuando el servidor confirme que el pedido aún requiere un pago.

El resultado de la confirmación describe el flujo en el cliente. Tramita el pedido cuando recibas y verifiques el webhook de Stripe. Consulta la [integración con el servidor](server-integration.md).

## Evitar que las barras de la aplicación cubran el selector

Cuando el contenido se desplace bajo una cabecera translúcida o una barra de pestañas flotante, pasa una función `visibleArea` a `create()`. Devuelve el rectángulo disponible en píxeles CSS relativos al área de visualización. La posición del selector se ajusta al movimiento de las barras incluso si el contenedor permanece quieto. El selector nativo solo se muestra y recibe pulsaciones en la intersección con el área disponible. Devuelve `undefined` para utilizar el recorte habitual del área de visualización y de los contenedores de desplazamiento.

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
