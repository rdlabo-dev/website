---
title: "Inicio rápido con Angular"
code: []
scrollActiveLine: []
sourceRevision: "31a13136a38d1d16ab987fa56969eae7f70c088171a1a00de6c6acdac6fb6fd7"
---
Se debe inicializar el plugin una vez, al inicio de la aplicación. Las aplicaciones Angular independientes pueden utilizar `provideAppInitializer`, de modo que la inicialización se realice antes de que se muestre la interfaz de usuario de Stripe.

```ts:src/app/app.config.ts
import { ApplicationConfig, provideAppInitializer } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { Stripe } from '@capacitor-community/stripe';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideAppInitializer(() =>
      Stripe.initialize({
        publishableKey: 'Your Publishable Key',
      }),
    ),
  ],
};
```

Se registran los receptores de eventos en el mismo camino de inicio. Ver [Receptores de eventos](https://docs.rdlabo.dev/projects/capacitor-stripe/docs/learn/event-listeners).

## Web

Instale `stripe-pwa-elements@^5.3.0`, y luego llame a `defineCustomElements()` una vez, después de que Angular se inicie.

```bash
npm install stripe-pwa-elements@^5.3.0
```

```ts:src/main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { defineCustomElements } from 'stripe-pwa-elements/loader';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';

bootstrapApplication(AppComponent, appConfig)
  .then(() => defineCustomElements(window))
  .catch((err) => console.log(err));
```

Inyecta `HttpClient` en tu servicio o componente con el nombre `http`. El ejemplo anterior lo registra con `provideHttpClient()`. Cuando obtengas los secretos de cliente de PaymentIntent o SetupIntent con `HttpClient` de Angular, utiliza `firstValueFrom`. Incluye la autenticación de tu aplicación mediante un interceptor o las opciones de la solicitud. La URL `environment.api` del ejemplo corresponde al formato de respuesta de la demo. En producción, utiliza tu propio servidor con autenticación. La función auxiliar `toPromise()` se ha eliminado.

```ts
import { firstValueFrom } from 'rxjs';

const { paymentIntent, ephemeralKey, customer } = await firstValueFrom(
  this.http.post<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }>(environment.api + 'intent', {}),
);
```
