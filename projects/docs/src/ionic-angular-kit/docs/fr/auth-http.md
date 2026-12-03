---
title: "Authentification et HTTP"
sourceRevision: "db12645e577faced6ffd2233b5e6ba1cc3d11a62239d51bc0f4840ccfdd25897"
---
## Capacité d’accès

`provideKitAuth()` configure des gardes de route fonctionnels pour les états d’authentification `user`, `confirm`, `required`, `anonymous` et `unavailable`. Les routes de redirection et les effets de bord applicatifs restent dans l’application. L’`AuthService` des exemples ci-dessous relève de l’application ; fournissez votre propre observable `authState` et, si nécessaire, des callbacks de cycle de vie.

`KitAuthAccessService` publie les opérations autorisées pour la session courante :

| Mode     | Réplique locale et outbox | HTTP authentifié, temps réel et synchronisation |
| -------- | ------------------------ | -------------------------------------- |
| `none`   | Bloqué                  | Bloqué                                |
| `local`  | Autorisé                  | Bloqué                                |
| `remote` | Autorisé                  | Autorisé                                |

Un résultat `required` faisant autorité indique une déconnexion et ne doit pas donner accès hors ligne. Seul un résultat de transport `unavailable` peut activer une session locale précédemment vérifiée.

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

Utilisez `kitRequiredUnauthorizedGuard`, `kitRequireConfirmingGuard` et `kitRequireAuthorizedGuard` dans les définitions de routes. Une décision asynchrone protégée suspend la capacité distante précédemment publiée jusqu’à la réussite du bail d’autorisation courant.

## Partager les requêtes de connexion au démarrage

`KitAuthLoginExchange<Identity, Result>` partage une requête de connexion au backend en cours. Un résultat préchargé (y compris un échec) peut être consommé une seule fois par l’autorisation tant que la navigation d’origine est courante, jusqu’à 30 secondes après son achèvement. Les appels d’autorisation suivants effectuent une nouvelle requête ; ce n’est pas un cache de permissions.

Conservez une seule instance dans le service d’authentification de l’application. Capturez l’utilisateur Firebase lors de la construction de la requête, rejetez les réponses destinées à un utilisateur remplacé et appelez `clear()` à la déconnexion. L’éligibilité des fournisseurs, la récupération après suppression, l’acceptation des conditions et le traitement des réponses restent à la charge de l’application.

Pour les applications qui initialisent un runtime local avant l’autorisation, appelez `kitPreloadAuthLoginForNavigation(router, isCurrent => auth.preloadTokenLogin(isCurrent))` après la disponibilité de Firebase et la récupération de compte requise, avant d’attendre l’initialisation du runtime. Exécutez la fonction de nettoyage renvoyée si l’initialisation échoue. Elle abandonne le travail non consommé lorsque cette navigation se termine ou est annulée. Les applications sans travail de démarrage utile à exécuter en parallèle peuvent utiliser uniquement `run(identity, request)`.

## Règles HTTP

`provideKitHttp()` configure `kitAuthInterceptor` pour l’injection des identifiants, les règles de contournement, le traitement des échecs transitoires et les hooks d’erreur de l’application. Enregistrez séparément l’intercepteur avec `provideHttpClient`. Seul `getAuthHeaders` est obligatoire ; tous les autres hooks sont facultatifs et relèvent de l’application.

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

Les nouvelles tentatives automatiques sont limitées à `GET`, `HEAD`, `OPTIONS` ou aux requêtes portant un `Idempotency-Key`. Les écritures ordinaires ne sont jamais retentées automatiquement. Les nouvelles tentatives couvrent les états transitoires `0`, `408`, `429`, `502`, `503` et `504`, et respectent `Retry-After`. Si le délai demandé dépasse la limite du minuteur de la plateforme (2 147 483 647 ms, soit environ 24,9 jours), l’intercepteur cesse les tentatives et applique le traitement d’erreur habituel. Si les conditions de recours à `offlineFallback` sont réunies, cette fonction reçoit l’erreur avec son en-tête d’origine et peut renvoyer une autre réponse. Sinon, l’erreur est transmise à l’appelant.

Pour une écriture munie d’une clé, `isWriteOutcomeUnknown(error)` renvoie true si la réponse a été perdue, si le délai a expiré ou si le serveur a renvoyé une erreur. Cela reste vrai même si une tentative ultérieure renvoie un autre code HTTP. Réutilisez la clé et le contenu de la requête d’origine pour retenter cette écriture.

Lorsque la prise en charge hors ligne est activée, enregistrez `offlineInterceptor` avant `kitAuthInterceptor`. Le mode local empêche alors la génération d’identifiants et le transport réseau tout en permettant à une règle de lecture correspondante de servir la réplique à portée limitée.

### Notifications d’erreur gérées par l’appelant

`onServerError` reçoit le message du corps de la réponse pour les erreurs HTTP 400, 409, 422 et 500. Pour les requêtes dont l’appelant affiche sa propre interface d’erreur, définissez le jeton de contexte booléen public `KIT_SKIP_ERROR_NOTIFICATIONS` (valeur par défaut : `false`) :

```ts
import { HttpContext } from '@angular/common/http';
import { KIT_SKIP_ERROR_NOTIFICATIONS } from '@rdlabo/ionic-angular-kit';

http.post('/applications', payload, {
  context: new HttpContext().set(KIT_SKIP_ERROR_NOTIFICATIONS, true),
});
```

Seuls les hooks de notification des erreurs de réponse sont désactivés : `onUnauthorized`, `onForbidden`, `onNetworkError`, `onRateLimited`, `onMaintenance`, `onServerBusy` et `onServerError`. L’erreur d’origine est toujours transmise à l’appelant par rejet. Cela ne contourne pas l’authentification, n’arrête pas la récupération et la réexécution après une erreur 401, ne modifie ni les nouvelles tentatives ni le repli hors ligne, n’empêche pas la révocation de l’accès (`onAuthAccessDenial`) et ne masque pas les échecs des en-têtes d’authentification (`onAuthError`).
