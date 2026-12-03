---
title: API
---

Public entry-point map for `@rdlabo/ionic-angular-kit` v22.0.11. The focused guide pages describe lifecycle and integration requirements; this page defines which package path owns each API family.

## Core

#### `module` @rdlabo/ionic-angular-kit

| API family     | Principal exports                                                   | Guide                                          |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| Storage        | `KitStorageService`, `kitClearStoragePreservingKeys`                | [Storage and Overlays](/docs/storage-overlays) |
| Overlay        | `provideKitOverlay`, `KitOverlayController`, `KitLoadingController` | [Storage and Overlays](/docs/storage-overlays) |
| Authentication | `provideKitAuth`, guard functions, `KitAuthAccessService`           | [Authentication and HTTP](/docs/auth-http)     |
| HTTP           | `provideKitHttp`, `kitAuthInterceptor`, `KIT_SKIP_ERROR_NOTIFICATIONS`                              | [Authentication and HTTP](/docs/auth-http)     |
| Realtime       | `KitRealtimeConnection`, `KitRealtimeLivenessWatchdog`              | [Offline and Realtime](/docs/offline-realtime) |

`KitAuthLoginExchange` and `kitPreloadAuthLoginForNavigation` share startup login requests. See [Authentication and HTTP](/docs/auth-http).

For a keyed write, use `isWriteOutcomeUnknown(error)` to check whether the server may already have applied it. `parseRetryAfterMs(error)` reads the delay in milliseconds from a `Retry-After` header expressed in seconds or as an HTTP date. It returns `null` if the header is missing or invalid.

## Optional entry points

#### `module` @rdlabo/ionic-angular-kit/offline

Offline repository, synchronized replica, outbox, request-policy, schema, identity, and recovery APIs. Use `provideOffline` or its focused provider variants as the composition root.

`OfflineStorageLifecycle` and `OfflineStorageGenerationChangedError` manage explicitly disposable storage generations. See [Offline and Realtime](/docs/offline-realtime).

When handing a foreground write to the outbox, pass the original payload and `commandId` in `EnqueueOfflineCommand`. Set `serverCommitUnknown` if that write may already have committed. Supply `retryAt` as the earliest automatic retry time in milliseconds since the Unix epoch. On replay, `offlineCommandWithBaseRevision` preserves the original revision of a command that is in flight or may already have committed.

Implement the optional `OfflineCommandExecutor.blockedByEarlierCommands` hook when a write depends on an earlier command in another aggregate. The hook receives the candidate command, earlier unacknowledged commands from other aggregates, and an `OfflineRepositoryReader`. Use that reader for lookups and return true to defer delivery. Kit checks dependencies both before claiming a command for delivery and when scheduling retries.

When the outbox reads a command that an older version marked as permanently rejected after HTTP 408, it makes the command eligible for retry with the same key and treats the server outcome as unknown.

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

`inspectOfflineStorageGeneration` checks startup storage markers without eagerly loading the offline runtime.

#### `module` @rdlabo/ionic-angular-kit/forms

`KitIonicFormField`, `provideKitIonicSignalForms`, `kitDefaultSignalFormErrorMessage`, `KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER`, and `KitSignalFormErrorMessageResolver` for adapting Angular 22 Signal Forms to Ionic controls. See [Forms](/docs/forms).

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Firebase authentication providers and typed sign-in, sign-up, linking, reauthentication, verification, password, and account-update functions.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Apple sign-in and linking helpers with their response and option types.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Facebook login, linking, and logout helpers with their response and option types.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Google popup/native sign-in, Firebase session linking, and logout helpers with their response and option types.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**Deprecated, retained for compatibility.** Apple and Facebook social authentication helpers and their response and option types. Prefer the provider-specific entry points; this combined entry point requires both plugins.

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate` and `KitAppUpdateService` for coordinated Angular service-worker updates.

#### `module` @rdlabo/ionic-angular-kit/live-update

`provideLiveUpdateReadiness` for coordinating Live Update startup readiness.

#### `module` @rdlabo/ionic-angular-kit/printer

PDF layout, DOM-to-PNG, preview, download, rotation, paper-size, and Brother Print settings helpers.

#### `module` @rdlabo/ionic-angular-kit/review

`kitRequestReview` and `KitRequestReviewOptions` for native review prompts.

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme`, `KitThemeController`, `KitThemeConfig`, and `KitThemeMode` for persisted theme selection.
