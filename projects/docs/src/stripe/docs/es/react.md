---
title: "Inicio rápido con React"
code: []
scrollActiveLine: []
sourceRevision: "32aa26135655398bbea731ceba51844e8bd7d532fd5fadf74345f4f546d53741"
---
Envuelve la aplicación en `CapacitorStripeProvider`. Este proveedor llama a `Stripe.initialize`, comprueba la disponibilidad de Apple Pay y Google Pay y registra `stripe-pwa-elements` en la web.

```tsx:App.tsx
import { IonApp } from '@ionic/react';
import { CapacitorStripeProvider } from '@capacitor-community/stripe/react';

const App: React.FC = () => (
  <CapacitorStripeProvider
    publishableKey="Your Publishable Key"
    fallback={<p>Loading...</p>}
  >
    <IonApp>{/* ... */}</IonApp>
  </CapacitorStripeProvider>
);

export default App;
```

Para [Stripe Connect](https://stripe.com/docs/connect/authentication), `CapacitorStripeProvider` también acepta la opción `stripeAccount`.

El proveedor inicializa únicamente Payment. Si la aplicación usa Identity, Terminal o Billing, inicialízalos por separado. Para compilar la versión web, instala las dependencias de pares compatibles:

```sh
npm install stripe-pwa-elements@^5.3.0
```

## Usa el cliente de Stripe

Se lee al cliente inicializado utilizando `useCapacitorStripe`. El objeto `stripe` devuelto es la misma instancia del plugin que `Stripe`, proveniente de `@capacitor-community/stripe`.

```tsx
import { useCapacitorStripe } from '@capacitor-community/stripe/react';

export const PaymentSheet: React.FC = () => {
  const { stripe } = useCapacitorStripe();
  return (
    <button
      onClick={async () => {
        await stripe.createPaymentSheet({
          paymentIntentClientSecret,
          merchantDisplayName: 'App Name',
        });
        await stripe.presentPaymentSheet();
      }}
    >
      Pay
    </button>
  );
};
```

El servidor autenticado de tu aplicación proporciona `paymentIntentClientSecret`. Consulta [Integración con el servidor](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/server-integration). Gestiona la cancelación y los errores en la interfaz y tramita el pedido a partir de webhooks verificados en el servidor.

Los resultados de los receptores de eventos se registran una vez, al inicio de la aplicación, y no dentro del proceso de manejo de los botones de pago. Para más información, vea [Receptores de eventos](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners).

La demostración oficial de React se encuentra en [capacitor-community/stripe/demo/react](https://github.com/capacitor-community/stripe/tree/v9.0.0-0/demo/react).
