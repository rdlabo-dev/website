---
title: "API"
sourceRevision: "89be634b5c3a66101563f143ed2e301d3358ab328d16322ba02c97c609f8ef8f"
---
Übersicht der öffentlichen Einstiegspunkte für `@rdlabo/ionic-angular-kit` v22.0.11. Die gezielten Anleitungsseiten beschreiben die Anforderungen an Lebenszyklus und Integration; diese Seite legt fest, welcher Paketpfad für welche API-Familie zuständig ist.

## Kern

#### `module` @rdlabo/ionic-angular-kit

| API-Familie     | Wesentliche Exporte                                                   | Anleitung                                          |
| -------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| Speicher        | `KitStorageService`, `kitClearStoragePreservingKeys`                | [Speicher und Overlays](/docs/storage-overlays) |
| Overlay        | `provideKitOverlay`, `KitOverlayController`, `KitLoadingController` | [Speicher und Overlays](/docs/storage-overlays) |
| Authentifizierung | `provideKitAuth`, Guard-Funktionen, `KitAuthAccessService`           | [Authentifizierung und HTTP](/docs/auth-http)     |
| HTTP           | `provideKitHttp`, `kitAuthInterceptor`, `KIT_SKIP_ERROR_NOTIFICATIONS`                              | [Authentifizierung und HTTP](/docs/auth-http)     |
| Echtzeit       | `KitRealtimeConnection`, `KitRealtimeLivenessWatchdog`              | [Offline und Echtzeit](/docs/offline-realtime) |

`KitAuthLoginExchange` und `kitPreloadAuthLoginForNavigation` teilen Anmeldeanfragen beim Start. Siehe [Authentifizierung und HTTP](/docs/auth-http).

Mit `isWriteOutcomeUnknown(error)` prüfen Sie bei einer Schreibanfrage mit Schlüssel, ob der Server die Änderung bereits übernommen haben könnte. `parseRetryAfterMs(error)` wandelt die Angabe im Header `Retry-After` (Sekunden oder HTTP-Datum) in eine Wartezeit in Millisekunden um. Fehlt der Header oder ist sein Wert ungültig, gibt die Funktion `null` zurück.

## Optionale Einstiegspunkte

#### `module` @rdlabo/ionic-angular-kit/offline

APIs für Offline-Repository, synchronisiertes Replikat, Outbox, Anfragerichtlinien, Schema, Identität und Wiederherstellung. Verwenden Sie `provideOffline` oder seine gezielten Provider-Varianten als zentralen Ort der Zusammenstellung.

`OfflineStorageLifecycle` und `OfflineStorageGenerationChangedError` verwalten ausdrücklich verwerfbare Speichergenerationen. Siehe [Offline und Echtzeit](/docs/offline-realtime).

Um eine Schreibanfrage aus dem Vordergrund an die Outbox zu übergeben, geben Sie die ursprünglichen Nutzdaten und die `commandId` in `EnqueueOfflineCommand` an. Setzen Sie `serverCommitUnknown`, wenn der Server die Änderung bereits übernommen haben könnte. Geben Sie in `retryAt` den frühesten Zeitpunkt für einen automatischen Wiederholungsversuch in Millisekunden seit der Unix-Epoche an. Beim erneuten Senden behält `offlineCommandWithBaseRevision` die ursprüngliche Revision bei, wenn ein Befehl gerade übertragen wird oder bereits übernommen worden sein könnte.

Hängt eine Schreibanfrage von einem früheren Befehl in einem anderen Aggregat ab, implementieren Sie den optionalen Hook `OfflineCommandExecutor.blockedByEarlierCommands`. Er erhält den zu sendenden Befehl, frühere unbestätigte Befehle aus anderen Aggregaten und einen `OfflineRepositoryReader`. Nutzen Sie diesen für Abfragen und geben Sie true zurück, um die Übertragung aufzuschieben. Das Kit prüft die Abhängigkeiten sowohl vor der Reservierung eines Befehls für den Versand als auch bei der Planung von Wiederholungsversuchen.

Liest die Outbox einen Befehl, den eine ältere Version nach HTTP 408 als endgültig abgelehnt gespeichert hat, gibt sie ihn für einen erneuten Versuch mit demselben Schlüssel frei. Das Ergebnis auf dem Server gilt dabei als unbekannt.

#### `module` @rdlabo/ionic-angular-kit/offline/storage-generation

`inspectOfflineStorageGeneration` prüft Speichermarker beim Start, ohne die Offline-Laufzeit frühzeitig zu laden.

#### `module` @rdlabo/ionic-angular-kit/forms

`KitIonicFormField`, `provideKitIonicSignalForms`, `kitDefaultSignalFormErrorMessage`, `KIT_SIGNAL_FORM_ERROR_MESSAGE_RESOLVER` und `KitSignalFormErrorMessageResolver` zur Anbindung von Angular 22 Signal Forms an Ionic-Eingabeelemente. Siehe [Formulare](/docs/forms).

#### `module` @rdlabo/ionic-angular-kit/auth-firebase

Provider für Firebase-Authentifizierung und typisierte Funktionen für Anmeldung, Registrierung, Verknüpfung, erneute Authentifizierung, Verifizierung, Passwörter und Kontoaktualisierungen.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/apple

Helfer für Apple-Anmeldung und -Verknüpfung mit ihren Antwort- und Optionstypen.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/facebook

Helfer für Facebook-Anmeldung, -Verknüpfung und -Abmeldung mit ihren Antwort- und Optionstypen.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/google

Helfer für Google-Popup/native Anmeldung, Firebase-Sitzungsverknüpfung und Abmeldung mit ihren Antwort- und Optionstypen.

#### `module` @rdlabo/ionic-angular-kit/auth-firebase/social

**Veraltet, zur Kompatibilität erhalten.** Hilfsfunktionen für soziale Authentifizierung mit Apple und Facebook sowie deren Antwort- und Optionstypen. Bevorzugen Sie anbieterspezifische Einstiegspunkte; dieser kombinierte Einstiegspunkt benötigt beide Plugins.

#### `module` @rdlabo/ionic-angular-kit/app-update

`provideKitAppUpdate` und `KitAppUpdateService` für koordinierte Angular-Service-Worker-Updates.

#### `module` @rdlabo/ionic-angular-kit/live-update

`provideLiveUpdateReadiness` zur Abstimmung der Bereitschaft beim Start von Live Updates.

#### `module` @rdlabo/ionic-angular-kit/printer

Hilfsfunktionen für PDF-Layouts, DOM-zu-PNG, Vorschau, Download, Rotation, Papiergröße und Brother-Print-Einstellungen.

#### `module` @rdlabo/ionic-angular-kit/review

`kitRequestReview` und `KitRequestReviewOptions` für native Bewertungsanfragen.

#### `module` @rdlabo/ionic-angular-kit/theme

`provideKitTheme`, `KitThemeController`, `KitThemeConfig` und `KitThemeMode` für eine dauerhaft gespeicherte Theme-Auswahl.
