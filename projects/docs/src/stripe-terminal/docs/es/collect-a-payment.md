---
title: "Cobra un pago"
code: ["collect-a-payment/collect-payment.ts.md","collect-a-payment/connection-token.ts.md"]
scrollActiveLine: [{"id":"","activeLine":{"collect-payment.ts":[1,1]}},{"id":"registra-los-listeners-de-la-aplicación","activeLine":{"collect-payment.ts":[6,19]}},{"id":"inicialización","activeLine":{"connection-token.ts":[0,34]}},{"id":"proporciona-un-token-de-conexión-de-forma-segura","activeLine":{"connection-token.ts":[0,34]}},{"id":"crea-un-paymentintent-en-el-backend","activeLine":{"collect-payment.ts":[34,42]}},{"id":"busca-lectores","activeLine":{"collect-payment.ts":[22,30]}},{"id":"conecta-un-lector","activeLine":{"collect-payment.ts":[27,34]}},{"id":"recoge-el-método-de-pago","activeLine":{"collect-payment.ts":[42,44]}},{"id":"confirma-el-paymentintent","activeLine":{"collect-payment.ts":[43,45]}},{"id":"gestiona-la-cancelación-y-los-errores","activeLine":{"collect-payment.ts":[14,19]}},{"id":"desconecta-el-lector","activeLine":{"collect-payment.ts":[44,48]}}]
sourceRevision: "9ab09599a02e175a08f43b0b0f370d0ba94569b831b730de3976892b328d2c82"
---
Se puede realizar el pago en persona, utilizando el Stripe Terminal. Para ello, es necesario registrar a los oyentes con anticipación, inicializar el plugin, conectar el lector y confirmar el PaymentIntent.

## Registra los listeners de la aplicación

Registra los listeners de Terminal una vez por cada inicio de la aplicación JavaScript, lo antes posible durante el arranque y antes de inicializar el SDK o iniciar una operación. Puedes hacerlo en `main.ts`, en un inicializador de la aplicación o en un servicio singleton que se inicialice al arrancar. Consérvalos mientras exista el objeto de la aplicación que los gestiona.

<!-- !::TerminalEventsEnum:: -->

Las sobrecarga de `addListener` cubren la mayoría de estos miembros. `DiscoveringReaders` y `CancelDiscoveredReaders` son emitidos cuando se inicia o canceel proceso de descubrimiento de lectores. Sin embargo, no existen sobrecargas dedicadas para estos métodos; consulte la página de [API](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/api).

## Inicialización

Da preferencia a una solicitud autenticada desde la aplicación con `RequestedConnectionToken` y `setConnectionToken`. Así puedes incluir las credenciales habituales y comprobar los fallos. Registra el listener antes de `initialize`. El SDK de Terminal solicita un token de conexión nuevo y de un solo uso cada vez que lo necesita. Durante el desarrollo, configura `isTest`.

<!-- !::initialize:: -->

### Modo de compatibilidad de `tokenProviderEndpoint`

Para despliegues sencillos puede utilizarse `tokenProviderEndpoint`, pero los clientes nativos actuales envían una petición HTTP **POST** sin cabecera de autorización ni cuerpo personalizables. Úsala únicamente si el servidor puede autenticar y proteger la solicitud de otra manera. No expongas nunca un endpoint público que cree tokens sin restricciones.

Cuando se configura `tokenProviderEndpoint`, el complemento envía una solicitud HTTP **POST** con el cuerpo vacío. La respuesta **debe** ser JSON e incluir `secret` de tipo cadena:

```json
{ "secret": "pst_..." }
```

Ese valor es un [token de conexión de Stripe Terminal](https://docs.stripe.com/terminal/fleet/connect-reader?terminal-sdk-platform=js#connection-token). Créalo en el servidor con tu clave **secreta** de API (`stripe.terminal.connectionTokens.create()`). Nunca incluyas la clave secreta, claves restringidas con permiso para crear tokens ni tokens de conexión sin procesar en el binario, los registros o la configuración pública del cliente.

La demostración oficial expone `POST /connection/token` y devuelve `{ secret }`. Adapta la autenticación y la autorización a tu aplicación.

:::message
La implementación actual de Android registra el valor de `secret` que devuelve `tokenProviderEndpoint`, y la implementación web registra las opciones pasadas a `setConnectionToken`. En Android, evita el modo de endpoint hasta que se elimine ese registro en el proyecto original. En producción no conserves los registros de la consola web y actualiza el complemento cuando haya una versión corregida.
:::

En la web, `initialize` requiere una instancia nueva del complemento. Si se vuelve a llamar después de una inicialización correcta, se lanza `Stripe Terminal has already been initialized`.

## Proporciona un token de conexión de forma segura

Omite `tokenProviderEndpoint` y registra `RequestedConnectionToken` **antes de** `initialize`. Cuando el SDK necesita un token, el complemento emite ese evento y espera a `setConnectionToken({ token })`.

Usa tu mecanismo habitual de autorización para obtener una respuesta correcta. Valida `secret` y pásalo como `token`. Llama a `setConnectionToken` solo si hay una solicitud pendiente. Android e iOS rechazan llamadas adicionales con `Stripe Terminal do not pending fetchConnectionToken`. No registres la respuesta ni el token.

```ts
import { StripeTerminal, TerminalEventsEnum } from '@capacitor-community/stripe-terminal';

const tokenListener = await StripeTerminal.addListener(TerminalEventsEnum.RequestedConnectionToken, async () => {
  try {
    const response = await fetch('https://your-backend.example.com/terminal/token', {
      method: 'POST',
      headers: { Authorization: `Bearer ${await getAuthToken()}` },
    });
    if (!response.ok) throw new Error('Connection token request failed');
    const { secret } = await response.json();
    if (typeof secret !== 'string' || secret.length === 0) {
      throw new Error('Missing connection token');
    }
    await StripeTerminal.setConnectionToken({ token: secret });
  } catch (error) {
    showConnectionError(error);
    // Evita enviar un token en caché o reintentar sin autenticación.
  }
});
await StripeTerminal.initialize({ isTest: true });
```

`getAuthToken` y `showConnectionError` son funciones de tu aplicación. Mantén `tokenListener` hasta que se destruya el objeto de la aplicación que lo gestiona. Capturar un error al obtener el token no resuelve la solicitud pendiente del SDK. Muestra el fallo y ofrece un reintento autenticado para esa solicitud. No des por hecho que el complemento ofrece un tiempo de espera automático o una API de cancelación.

<!-- !::setConnectionToken:: -->

## Crea un PaymentIntent en el backend

Crea el PaymentIntent en el servidor. La demo oficial utiliza `POST /connection/intent` y devuelve `{ paymentIntent }` como **secreto de cliente**.

Requisitos utilizados por el plugin y la demostración:

- `payment_method_types` debe incluir `card_present`
- Conserva la clave secreta de Stripe en el servidor
- Pasa solo el secreto de cliente a `collectPaymentMethod({ paymentIntent })`
- No crees ni confirmes PaymentIntents de pagos presenciales con una clave publicable en la aplicación

Ejemplo de código del servidor de la demostración:

```ts
await stripe.paymentIntents.create({
  amount: 1000,
  currency: 'usd',
  payment_method_types: ['card_present'],
  capture_method: 'automatic',
});
```

## Busca lectores

Descubre a los lectores cercanos o simulados. Proporcione un valor de `TerminalConnectTypes` y una `locationId` de Stripe Terminal cuando sea necesario para el tipo de conexión.

Se utiliza `locationId` en la búsqueda de lectores por Internet y es obligatorio al conectar lectores Tap to Pay, Bluetooth y USB de Android. La búsqueda por Internet permite filtrar por ubicación. En Tap to Pay y Bluetooth, la ubicación se incluye en la configuración de la conexión.

Detalles que debes tener en cuenta:

- En la **web** solo se admite `Internet`. Los demás valores de `type` no están disponibles.
- En **iOS con Bluetooth**, `DiscoveredReaders` comunica los resultados **varias veces** conforme avanza el escaneo. Consulta [Conectar un lector Bluetooth en iOS (Stripe)](https://docs.stripe.com/terminal/payments/connect-reader?terminal-sdk-platform=ios&reader-type=bluetooth). Establece `bluetoothScanWaitTime` (en milisegundos) para que `discoverReaders` espere antes de resolverse con la lista actual. Si indicas `0` u omites el valor, se devuelve el resultado del primer escaneo.
- En **iOS** también se emite `DiscoveringReaders` al iniciar el escaneo. No se admiten USB, HandOff ni `Simulated` como `type`.
- En **Android**, `ACCESS_FINE_LOCATION` debe haberse concedido en tiempo de ejecución o se rechaza `discoverReaders`. `Simulated` se trata como búsqueda Bluetooth. `HandOff` corresponde a Apps on Devices.
- Si el usuario sale de la pantalla de búsqueda, llama a `cancelDiscoverReaders`. La cancelación no hace nada en la web. Ofrece siempre al usuario una forma de detener un escaneo Bluetooth prolongado.

Además de esperar la promesa, escucha `DiscoveredReaders`. Durante la búsqueda Bluetooth en iOS, el listener proporciona la lista en tiempo real. La promesa puede resolverse antes del último evento.

<!-- !::discoverReaders:: -->

<!-- !::DiscoverReadersOptions:: -->

<!-- !::TerminalConnectTypes:: -->

## Conecta un lector

Conéctate a uno de los lectores encontrados antes de recopilar los datos de pago. El objeto `reader` debe proceder del resultado de búsqueda actual. El complemento utiliza `serialNumber` como identificador principal.

El valor predeterminado de `autoReconnectOnUnexpectedDisconnect` es `false` y se aplica a Tap to Pay y Bluetooth. En Android, las conexiones USB actualmente activan la reconexión automática en la configuración nativa. Las conexiones por Internet no aceptan esta opción.

`merchantDisplayName` y `onBehalfOf` se aplican a Tap to Pay en iOS (`LocalMobileReader`). En Android, configura la cuenta conectada y los valores que se mostrarán en el PaymentIntent.

<!-- !::connectReader:: -->

## Recoge el método de pago

Pasa a `collectPaymentMethod` el **secreto de cliente** del PaymentIntent que devuelve tu servidor. El complemento recupera ese PaymentIntent y recoge el método de pago en el lector conectado.

<!-- !::collectPaymentMethod:: -->

## Confirma el PaymentIntent

Procesa y confirma el PaymentIntent recopilado. Si todavía no se han recopilado los datos de pago correctamente, `confirmPaymentIntent` se rechaza con `PaymentIntent not found for confirmPaymentIntent`.

<!-- !::confirmPaymentIntent:: -->

`ConfirmedPaymentIntent` es una señal para la interfaz del cliente. Tramita el pedido solo cuando tu servidor haya verificado un webhook de Stripe como `payment_intent.succeeded`.

## Gestiona la cancelación y los errores

- `cancelCollectPaymentMethod` cancela una recopilación en curso. Si se completa correctamente, la promesa se resuelve y se emite `Canceled`.
- Si falla `collectPaymentMethod` o `confirmPaymentIntent`, se emite `Failed`. También se rechaza la promesa de la llamada que ha fallado. Los datos del evento pueden incluir `message`, `code` y `declineCode`.
- No utilice `ConnectionStatusChange` para detectar desconexiones inesperadas. Utilice `UnexpectedReaderDisconnect`. En el caso de Bluetooth/USB, también se puede utilizar `DisconnectedReader`. Consulte [Reader Lifecycle](https://docs.rdlabo.dev/projects/capacitor-stripe-terminal/docs/reader-lifecycle).

<!-- !::cancelCollectPaymentMethod:: -->

## Desconecta el lector

Desconecta el lector cuando termine el flujo de pago o cuando ya no lo necesites.

<!-- !::disconnectReader:: -->
