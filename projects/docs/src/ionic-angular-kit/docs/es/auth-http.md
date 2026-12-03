---
title: "Autenticación y HTTP"
sourceRevision: "db12645e577faced6ffd2233b5e6ba1cc3d11a62239d51bc0f4840ccfdd25897"
---
## Capacidad de acceso

La función `provideKitAuth()` configura los protectores de rutas funcionales para los estados de autenticación `user`, `confirm`, `required`, `anonymous` y `unavailable`. Las rutas de redirección y los efectos secundarios dla aplicación permanecen dentro de la propia aplicación. El `AuthService` utilizado en los ejemplos a continuación es propio de la aplicación; por lo tanto, debes proporcionar tu propio observable `authState` y los llamados de ciclo de vida opcionales.

`KitAuthAccessService` publica qué acciones puede realizar la sesión actual.

| Moda     | Replicación local y en el buzón externo | HTTP autenticado, en tiempo real y sincronizado |
| -------- | ------------------------ | -------------------------------------- |
| `none`   | Bloqueado                  | Bloqueado                                |
| `local`  | Permitido                  | Bloqueado                                |
| `remote` | Permitido                  | Permitido                                |

Si el resultado autorizado es `required`, el usuario ha cerrado la sesión y no se le debe conceder acceso sin conexión. Solo el resultado de transporte `unavailable` puede activar una sesión local verificada previamente.

```ts
import { inject } from '@angular/core';
import type { Routes } from '@angular/router';
import {
  kitRequireAuthorizedGuard,
  kitRequireConfirmingGuard,
  kitRequiredUnauthorizedGuard,
  provideKitAuth,
} from '@rdlabo/ionic-angular-kit';
import { AuthService } from './auth.service';

provideKitAuth(() => {
  const auth = inject(AuthService);
  return {
    authState: () => auth.state$,
    redirects: {
      whenAuthorized: '/home',
      whenConfirming: '/auth/confirm',
      whenNotConfirming: '/auth/signin',
      whenUnauthorized: '/auth',
    },
  };
});

export const routes: Routes = [
  { path: 'auth/signin', canActivate: [kitRequiredUnauthorizedGuard], loadComponent: () => import('./signin.page').then((m) => m.SigninPage) },
  { path: 'auth/confirm', canActivate: [kitRequireConfirmingGuard], loadComponent: () => import('./confirm.page').then((m) => m.ConfirmPage) },
  { path: 'home', canActivate: [kitRequireAuthorizedGuard], loadComponent: () => import('./home.page').then((m) => m.HomePage) },
];
```

Se deben utilizar las propiedades `kitRequiredUnauthorizedGuard`, `kitRequireConfirmingGuard` y `kitRequireAuthorizedGuard` en las definiciones de las rutas. Una decisión asincrónica protegida suspende la capacidad remota que haya sido publicada anteriormente, hasta que se consiga la autorización correspondiente.

## Comparte las solicitudes de inicio de sesión durante el arranque

`KitAuthLoginExchange<Identity, Result>` comparte una solicitud de inicio de sesión en el backend. Un resultado precargado (incluyendo casos de fallo) puede ser utilizado una vez, durante el proceso de autorización, hasta 30 segundos después de que la solicitud haya finalizado. Las llamadas de autorización posteriores generarán una nueva solicitud. Esto no constituye una caché de permisos.

Se debe mantener una instancia en el servicio de autenticación de la aplicación. Se debe capturar al usuario de Firebase al construir la solicitud, rechazar las respuestas correspondientes a los usuarios reemplazados, y llamar a la función `clear()` al salir de la aplicación. La elegibilidad del proveedor, la recuperación de datos después de la eliminación, la aceptación de términos y el manejo de respuestas siguen siendo responsabilidad de la aplicación.

Para las aplicaciones que inician la ejecución local antes de la autorización, se debe llamar a `kitPreloadAuthLoginForNavigation(router, isCurrent => auth.preloadTokenLogin(isCurrent))` después de que se haya completado el proceso de preparación para el uso de Firebase y de la recuperación del acceso al cuenta. Se debe también invocar la función de limpieza que se devuelve si la inicialización falla. La función descarta el trabajo no utilizado cuando esa navegación termina o se cancela. Las aplicaciones que no tienen trabajo de inicio que pueda superponerse con el proceso de inicialización pueden utilizar simplemente `run(identity, request)`.

## Política HTTP

`provideKitHttp()` configura `kitAuthInterceptor` para añadir credenciales, definir cuándo omitir el interceptor, gestionar fallos transitorios e invocar los hooks de error de la aplicación. Registra el interceptor por separado con `provideHttpClient`. Solo `getAuthHeaders` es obligatorio. Todos los demás hooks son opcionales y los define la aplicación.

```ts
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import type { ApplicationConfig } from '@angular/core';
import { kitAuthInterceptor, provideKitAuth, provideKitHttp } from '@rdlabo/ionic-angular-kit';
import { AuthService } from './auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withInterceptors([kitAuthInterceptor])),
    provideKitAuth(() => {
      const auth = inject(AuthService);
      return {
        authState: () => auth.state$,
        redirects: {
          whenAuthorized: '/home',
          whenConfirming: '/auth/confirm',
          whenNotConfirming: '/auth/signin',
          whenUnauthorized: '/auth',
        },
      };
    }),
    provideKitHttp(() => {
      const auth = inject(AuthService);
      return {
        getAuthHeaders: async () => ({ Authorization: `Bearer ${await auth.token()}` }),
        onUnauthorized: () => auth.signOut(),
      };
    }),
  ],
};
```

El interceptor solo reintenta automáticamente las solicitudes `GET`, `HEAD` u `OPTIONS` y las que incluyen la cabecera `Idempotency-Key`. Las escrituras sin clave de idempotencia nunca se reintentan automáticamente. Los reintentos se aplican a los estados transitorios como `0`, `408`, `429`, `502`, `503` y `504`. Además, se respeta el valor de `Retry-After`. Si la espera solicitada supera el límite del temporizador de la plataforma (2.147.483.647 ms, unos 24,9 días), el interceptor deja de reintentar la solicitud y aplica el tratamiento de errores habitual. Si se cumplen las condiciones para usar `offlineFallback`, esta función recibe el error con su cabecera original y puede devolver una respuesta alternativa. En caso contrario, el error se propaga al código que hizo la solicitud.

En las escrituras con clave, `isWriteOutcomeUnknown(error)` devuelve true si se pierde la respuesta, se agota el tiempo de espera o se produce un error del servidor, incluso si un intento posterior devuelve otro estado HTTP. Para reintentar la escritura, reutiliza la clave y el contenido de la solicitud original.

Cuando la soporte offline está activado, es necesario registrar `offlineInterceptor` antes de `kitAuthInterceptor`. En este modo local, se evita la generación de credenciales y el transporte de datos a través de la red. Al mismo tiempo, se permite que una política de lectura adecuada sirva a la réplica localizada.

### Notificaciones de error gestionadas por cada solicitud

`onServerError` recibe el mensaje del cuerpo del servidor en los casos de errores HTTP 400, 409, 422 y 500. Para las solicitudes en las que el llamador muestra su propia interfaz de error, se debe establecer el token de contexto booleano público `KIT_SKIP_ERROR_NOTIFICATIONS` (por defecto: `false`).

```ts
import { HttpContext } from '@angular/common/http';
import { KIT_SKIP_ERROR_NOTIFICATIONS } from '@rdlabo/ionic-angular-kit';

http.post('/applications', payload, {
  context: new HttpContext().set(KIT_SKIP_ERROR_NOTIFICATIONS, true),
});
```

Esta opción solo suprime los hooks de notificación de errores de respuesta: `onUnauthorized`, `onForbidden`, `onNetworkError`, `onRateLimited`, `onMaintenance`, `onServerBusy` y `onServerError`. El error original sigue rechazando la promesa que recibe quien hizo la llamada. No omite la autenticación, no interrumpe la recuperación ni la repetición de solicitudes tras un 401, no cambia los reintentos ni la alternativa sin conexión, no impide la revocación del acceso (`onAuthAccessDenial`) ni silencia los errores de las cabeceras de autenticación (`onAuthError`).
