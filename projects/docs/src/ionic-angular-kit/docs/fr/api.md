---
title: "API"
sourceRevision: "89be634b5c3a66101563f143ed2e301d3358ab328d16322ba02c97c609f8ef8f"
---
Cartographie des points d’entrée publics de `@rdlabo/ionic-angular-kit` v22.0.11. Les guides ciblés décrivent les exigences de cycle de vie et d’intégration ; cette page précise quel chemin de package contient chaque famille d’API.

## Principal

#### `module` @rdlabo/ionic-angular-kit

| Famille d’API     | Principaux exports                                                   | Guide                                          |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| Stockage        | `KitStorageService`, `kitClearStoragePreservingKeys`                | [Stockage et overlays](/docs/storage-overlays) |
| Overlay        | `provideKitOverlay`, `KitOverlayController`, `KitLoadingController` | [Stockage et overlays](/docs/storage-overlays) |
| Authentification | `provideKitAuth`, fonctions de garde, `KitAuthAccessService`           | [Authentification et HTTP](/docs/auth-http)     |
| HTTP           | `provideKitHttp`, `kitAuthInterceptor`, `KIT_SKIP_ERROR_NOTIFICATIONS`                              | [Authentification et HTTP](/docs/auth-http)     |
| Temps réel       | `KitRealtimeConnection`, `KitRealtimeLivenessWatchdog`              | [Hors ligne et temps réel](/docs/offline-realtime) |

`KitAuthLoginExchange` et `kitPreloadAuthLoginForNavigation` partagent les requêtes de connexion au démarrage. Consultez [Authentification et HTTP](/docs/auth-http).

Pour une écriture munie d’une clé, utilisez `isWriteOutcomeUnknown(error)` pour vérifier si le serveur a pu l’appliquer. `parseRetryAfterMs(error)` convertit en millisecondes le délai indiqué dans l’en-tête `Retry-After`, exprimé en secondes ou sous forme de date HTTP. La fonction renvoie `null` si l’en-tête est absent ou invalide.

## Points d’entrée facultatifs

#### `module` @rdlabo/ionic-angular-kit/offline

API de dépôt hors ligne, de réplique synchronisée, d’outbox, de règles de requête, de schéma, d’identité et de récupération. Utilisez `provideOffline` ou ses variantes ciblées comme point de composition principal.

`OfflineStorageLifecycle` et `OfflineStorageGenerationChangedError` gèrent les générations de stockage explicitement jetables. Consultez [Hors ligne et temps réel](/docs/offline-realtime).

Pour transmettre une écriture du premier plan à l’Outbox, passez le contenu d’origine et son `commandId` dans `EnqueueOfflineCommand`. Activez `serverCommitUnknown` si le serveur a pu valider l’écriture. Indiquez dans `retryAt` la date de reprise automatique la plus proche, en millisecondes depuis l’époque Unix. Lors du renvoi, `offlineCommandWithBaseRevision` conserve la révision d’origine d’une commande en cours d’envoi ou qui a pu être validée.

Si une écriture dépend d’une commande antérieure dans un autre agrégat, implémentez le point d’extension facultatif `OfflineCommandExecutor.blockedByEarlierCommands`. Il reçoit la commande à envoyer, les commandes antérieures non acquittées d’autres agrégats et un `OfflineRepositoryReader`. Utilisez ce dernier pour les lectures et renvoyez true pour différer l’envoi. Le kit vérifie les dépendances avant de réserver une commande pour l’envoi et lors de la planification des nouvelles tentatives.

Lorsqu’elle lit une commande qu’une ancienne version avait marquée comme définitivement rejetée après une réponse HTTP 408, l’Outbox permet de la retenter avec la même clé et considère le résultat côté serveur comme inconnu.

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

`inspectOfflineStorageGeneration` vérifie les marqueurs de stockage au démarrage sans charger immédiatement le runtime hors ligne.

#### `module` @rdlabo/ionic-angular-kit/forms

`KitIonicFormField`, `provideKitIonicSignalForms`, `kitDefaultSignalFormErrorMessage`, `KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER` et `KitSignalFormErrorMessageResolver` pour adapter Angular 22 Signal Forms aux contrôles Ionic. Consultez [Formulaires](/docs/forms).

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Fournisseurs d’authentification Firebase et fonctions typées de connexion, d’inscription, de liaison, de réauthentification, de vérification, de mot de passe et de mise à jour de compte.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Utilitaires de connexion et de liaison Apple, avec leurs types de réponse et d’options.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Utilitaires de connexion, de liaison et de déconnexion Facebook, avec leurs types de réponse et d’options.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Utilitaires de connexion Google popup/native, de liaison de session Firebase et de déconnexion, avec leurs types de réponse et d’options.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**Obsolète, conservé pour la compatibilité.** Utilitaires d’authentification sociale Apple et Facebook et leurs types de réponse et d’options. Préférez les points d’entrée propres à chaque fournisseur ; ce point d’entrée combiné nécessite les deux plugins.

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate` et `KitAppUpdateService` pour les mises à jour coordonnées du service worker Angular.

#### `module` @rdlabo/ionic-angular-kit/live-update

`provideLiveUpdateReadiness` pour coordonner le signalement de disponibilité au démarrage de Live Update.

#### `module` @rdlabo/ionic-angular-kit/printer

Utilitaires de mise en page PDF, de DOM-vers-PNG, de prévisualisation, de téléchargement, de rotation, de taille de papier et de réglages Brother Print.

#### `module` @rdlabo/ionic-angular-kit/review

`kitRequestReview` et `KitRequestReviewOptions` pour les demandes d’avis natives.

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme`, `KitThemeController`, `KitThemeConfig` et `KitThemeMode` pour la sélection persistante du thème.
