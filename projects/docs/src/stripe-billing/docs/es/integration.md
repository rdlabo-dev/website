---
title: "Integración de suscripciones en iOS"
sourceRevision: "1f8e25abf48586cb6e2bdde6a811593d3a61ca97aa92c5e0dbcd7a7cb9cf3799"
---
# Suscripciones de iOS con Stripe Billing

Este paquete integra el [BillingSDK experimental de Stripe](https://docs.stripe.com/billing/subscriptions/manage-ios). Usa una cuenta habilitada para la versión preliminar. Antes de habilitar el proceso de pago, comprueba si las compras están permitidas y qué requisitos del App Store corresponden a tu aplicación y a la tienda del país o región.

## Instalación en iOS

Usa Swift Package Manager con Capacitor 9 e iOS 16 o posterior.

```sh
npm install --save-exact @capacitor-community/stripe-billing@9.0.0-0
npx cap sync ios
```

Para una aplicación de Capacitor 8, instala la versión 8 del plugin con `npm install @capacitor-community/stripe-billing@8` y ejecuta el mismo comando de sincronización.

## Responsabilidades del backend

Autentica al usuario de la aplicación, busca su Stripe Customer en el servidor y crea una **Customer Session nueva** cada vez que se emita `customerSessionRequested`. Nunca aceptes un Customer ID procedente de un cliente que no sea de confianza. No incluyas claves secretas de la API de Stripe en la aplicación, no escribas el secreto devuelto en los registros ni reutilices secretos de Customer Session entre solicitudes.

Habilite las opciones `buy_button`, `active_entitlements` y `customer_portal` en la sesión del cliente. Resultado:

```json
{
  "customer": "cus_...",
  "clientSecret": "cuss_...",
  "expiresAt": 1800000000
}
```

`expiresAt` es tiempo Unix en **segundos**, no en milisegundos. Rechaza las solicitudes sin autenticar con HTTP 401. Si el inicio de sesión se rechazó o caducó, indica el fallo y pide al usuario que se autentique de nuevo. Nunca pases en silencio al pago anónimo.

El SDK nativo utilizado es el “pinned SDK”. Este envía la versión de la API de Stripe: `2025-07-30.basil`. Además, utiliza endpoints de previsualización privados. La guía en línea de Stripe indica que se debe utilizar la versión `2026-08-26.dahlia` o una versión posterior para el backend. Asegúrese de que su versión de previsualización admita tanto el SDK “pinned” como la versión de la API del backend. Una versión de la API del servidor más reciente por sí sola no garantiza el acceso a la previsualización.

Por ejemplo, en un controlador de servidor autenticado que utiliza el SDK de Stripe para el servidor:

```ts
// user proviene del middleware de autenticación del servidor, que verifica la identidad.
// stripe es el cliente de Stripe del servidor, configurado para la versión preliminar que tienes habilitada.
const session = await stripe.customerSessions.create({
  customer: user.stripeCustomerId,
  components: {
    buy_button: { enabled: true },
    active_entitlements: { enabled: true },
    customer_portal: { enabled: true },
  },
});
return Response.json({
  customer: session.customer,
  clientSecret: session.client_secret,
  expiresAt: session.expires_at,
});
```

Si los componentes aún no están en el SDK estable, usa el SDK de servidor de Stripe y los tipos suministrados para tu versión preliminar. Configura en Stripe los botones de compra, los precios de las suscripciones, los derechos de acceso a productos y Customer Portal. Verifica los webhooks en el servidor y aplica allí el control de acceso a las funciones. Los derechos almacenados en el cliente sirven para la interfaz y no sustituyen a la autorización.

## Ejemplo de aplicación

Registra el listener de sesión **antes de** `initialize` y consérvalo hasta que finalice `reset`. Cada solicitud debe recibir exactamente una respuesta en 30 segundos. Las respuestas obsoletas o duplicadas se rechazan. Si una respuesta no es válida, puedes corregirla mientras esa misma solicitud siga pendiente.

```ts
import { Capacitor } from '@capacitor/core';
import { StripeBilling, type CustomerSession } from '@capacitor-community/stripe-billing';

if (Capacitor.getPlatform() !== 'ios') {
  throw new Error('This subscription integration requires iOS');
}

const sessionListener = await StripeBilling.addListener('customerSessionRequested', async ({ requestId }) => {
  let session: CustomerSession | null = null;
  let failed = false;
  try {
    const response = await fetch('https://your-backend.example.com/customer-session', {
      method: 'POST',
      headers: { Authorization: `Bearer ${await getAuthToken()}` },
    });
    if (!response.ok) throw new Error('Customer Session request failed');
    session = (await response.json()) as CustomerSession;
  } catch {
    failed = true;
  }
  try {
    await StripeBilling.setCustomerSession({ requestId, session, failed });
  } catch {
    // Es posible que reset o el vencimiento del plazo de la solicitud haya invalidado esta respuesta.
    // Si la sesión de la aplicación sigue abierta, muestra un error de autenticación. Evita registrar datos secretos.
  }
});

const entitlementListener = await StripeBilling.addListener('entitlementsChanged', ({ entitlements }) => {
  updatePremiumUI(entitlements.some((item) => item.lookupKey === 'premium'));
});
const errorListener = await StripeBilling.addListener('billingError', ({ message }) => {
  showError(message);
});

await StripeBilling.initialize({
  publishableKey: 'pk_test_...',
  maximumStaleEntitlementsDuration: 300,
});

// Habilita las acciones de suscripción solo cuando haya terminado la inicialización.
```

`getAuthToken`, `updatePremiumUI` y `showError` son funciones propias de tu aplicación. El ejemplo supone que hay un usuario autenticado. Si admites compras anónimas de forma deliberada, devuelve `session: null, failed: false` solo después de haber confirmado que el usuario es anónimo. Trata los errores de red y las respuestas HTTP 401 como fallos.

### Separa las acciones de la interfaz

Vincula estas funciones a acciones independientes de la aplicación, sin encadenarlas como un flujo de pago. Ejecuta las operaciones del SDK de una en una. Las operaciones concurrentes se rechazan para evitar conflictos en la caché. Las respuestas de sesión y `reset` se pueden procesar mientras haya una operación pendiente.

```ts
async function purchaseSubscription(): Promise<void> {
  await StripeBilling.presentBuyButton({ id: 'buy_btn_...' });
}

async function manageSubscription(): Promise<void> {
  await StripeBilling.presentCustomerPortal();
  // Usa { external: true } para abrir el portal en el navegador predeterminado.
}

async function refreshAccess(): Promise<void> {
  const { active } = await StripeBilling.hasEntitlement({ lookupKey: 'premium', forceRefresh: true });
  updatePremiumUI(active);
}

async function signOutBilling(): Promise<void> {
  // Primero deshabilita las acciones de suscripción en la interfaz de la aplicación.
  await StripeBilling.reset();
  await sessionListener.remove();
  await entitlementListener.remove();
  await errorListener.remove();
  // Vuelve a registrar los listeners y a inicializar el plugin para el siguiente inicio de sesión.
}
```

Llame a la función `refreshAccess` cuando la aplicación regrese del proceso de pago en un portal externo. Mantenga las acciones relacionadas con la suscripción deshabilitadas durante el proceso de inicialización, así como durante otras operaciones del SDK y cambios en la cuenta.

`getBuyButton({ id })` carga los metadatos del botón. `presentBuyButton` carga y muestra el botón nativo del SDK en una hoja que el usuario puede cerrar. Al tocarlo se abre el pago de Stripe en el navegador predeterminado. Si la Promise se resuelve, el botón **se ha mostrado**; no se ha confirmado el pago. Una sesión `null` permite compras anónimas intencionadas. En caso de fallo del servidor, establece `failed: true` para impedir que un error se convierta en una compra anónima.

`getActiveEntitlements({ forceRefresh: true })` devuelve `{ entitlements }` y `hasEntitlement` devuelve `{ active }`. Si falla la actualización por red, el SDK puede usar los derechos de acceso almacenados en caché. Ni siquiera `forceRefresh` acredita el pago. `entitlementsChanged` es una notificación de actualización del SDK. No es una suscripción a webhooks en tiempo real. El portal integrado actualiza los derechos al cerrarse. Después de volver del pago externo o del portal externo, actualízalos de forma explícita.

Espera siempre a que termine `reset` antes de cambiar de usuario. Cancela las solicitudes de sesión y operaciones pendientes, cierra las interfaces del complemento, limpia las cachés del SDK y emite derechos de acceso vacíos. Después debes volver a inicializar el SDK. La inicialización también limpia la caché del SDK original porque la versión fijada no separa por cliente los derechos persistidos. Eliminar solo los listeners no cierra la sesión.

## Prueba la demostración del repositorio

La demostración de [Angular Billing](../../../demo/angular/README.md#billing-demo-on-ios) crea clientes de prueba temporales y credenciales de forma automática. Su [backend de demostración](../../../demo/server/README.md#billing-demo-private-preview-test-mode-only) es un sistema anónimo, destinado únicamente para pruebas. Las aplicaciones de producción deben implementar el mapeo de usuarios autenticados con clientes, tal como se describe anteriormente. Las credenciales utilizadas en la demostración pública no constituyen un mecanismo de inicio de sesión real en la producción.
