---
title: "Tool-API-Referenz (TypeScript)"
sourceRevision: e71ae8d1ccf1a03d5ed0c7c22086c614d8413495db1e710bd4f0c3ff2e4998f1
---

## Eigenschaften von `tool()`

| Eigenschaft | Typ | Erforderlich | Standardwert | Zweck |
| --- | --- | --- | --- | --- |
| `id` | string | Bei der Definition von `preview` | Keine | Stabile, im Register eindeutige ID. |
| `description` | string | Ja | — | Erklären, wann das Tool aufzurufen ist. |
| `enabled` | Boolescher Wert oder Funktion | MCP | [Abhängig vom Aufrufer](#access-control-and-visibility) | Steuert den Zugriff. Die Funktion erhält `context`. |
| `inputSchema` | Objektschema | Ja | — | Argumente prüfen. |
| `outputSchema` | Schema | Ja | — | Öffentliches Ergebnis prüfen. |
| `preview` | Funktion | Für die Freigabe | Kein Freigabeschritt | Berechnet einen [Vorschlag](../typescript/approval.md#ask-for-approval-before-running-a-tool) ohne Schreibzugriff. |
| `execute` | Funktion | Ja | — | Vorgang mit geprüften Argumenten ausführen. |

Die zurückgegebene Funktion stellt `id`, `description`, `enabled`, `inputSchema` und `outputSchema` bereit. Siehe [TypeScript-Signaturen](@agent-inside.core.md#tool).

## Zugriffskontrolle und Sichtbarkeit

| `enabled` | Direkte Abfrage | Chat | MCP |
| --- | --- | --- | --- |
| Weggelassen | Erlaubt | Verfügbar | Registrierung schlägt fehl |
| `true` | Erlaubt | Verfügbar | Verfügbar |
| `false` | Verweigert | Verborgen | Verborgen |
| Funktion | Erlaubt, wenn wahr | Sichtbar, wenn wahr | Sichtbar, wenn wahr |

Ein abgelehnter direkter Aufruf löst `Error: Access denied` vor der Ausführung von `execute` aus. [Prüfen Sie die Berechtigungen im Tool](../typescript/tools.md#3-control-access-with-enabled), selbst wenn die App die zugehörige Schaltfläche ausblendet.

Wenn Sie [mehrere Tools registrieren](../typescript/tools.md#use-multiple-tools), leiten Agent und MCP-Server einen Typ aus den Anforderungen aller Tools ab. Braucht die Buchungsabfrage `userId` und `permission` und die Lokalsuche `venueId`, übergeben Sie alle drei Eigenschaften zusammen. Sie können `context` mit [`ToolServices<typeof tools>`](@agent-inside.core.md#toolservices) annotieren.

Die integrierten Chat-Adapter nehmen das Ausgabeschema in die Tool-Beschreibung auf. Verwenden Sie beispielsweise bei einer Buchungsabfrage `execute`, um nur die Buchungen des Aufrufers zu durchsuchen, und geben Sie nur öffentliche Felder wie Gästezahl und Preis zurück.

## Registrierungsname, `id` und `actionId`

| Kennung | Beispiel | Zweck |
| --- | --- | --- |
| Registrierungsname | `updateBooking` in `tools: { updateBooking }` | Name, den ein Modell oder MCP-Client aufruft. |
| `id` | `'booking.update'` | Kennzeichnet das Tool über Anfragen hinweg. Beim Definieren von `preview` erforderlich. |
| `actionId` | `result.actionId` | Kennzeichnet einen offenen Vorschlag. Verwenden Sie die vom Nutzer geprüfte ID. |

Behalten Sie beim Fortsetzen eines gespeicherten Gesprächs Registrierungsnamen und Tool-ID bei. Agenten und MCP-Server lehnen doppelte IDs auch bei Abfragen ab.

## Argumente für `preview` und `execute`

Beide Handler erhalten die validierte Eingabe als erstes Argument und ein Objekt mit den folgenden Eigenschaften als zweites. Beide können ein Promise zurückgeben.

| Eigenschaft | Typ | Verfügbarkeit |
| --- | --- | --- |
| `context` | Von der App festgelegt | Von der App für diesen Aufruf bereitgestellter Wert. |
| `signal` | AbortSignal | Falls vorhanden bei Abfragen, Vorschauen und sofortigen Schreibzugriffen. |
| `revision` | string | Nur für freigegebene Schreibzugriffe. Kennzeichnet die geprüften Bedingungen. |
| `actionId` | string | Nur für freigegebene Schreibzugriffe. Kennzeichnet den freigegebenen Vorgang. |

Nach Beginn eines freigegebenen Schreibvorgangs fährt das SDK bis zum Speichern des Ergebnisses fort, selbst wenn der Aufrufer die Verbindung trennt.

## Eigenschaften direkter Aufrufe

| Eigenschaft | Typ | Erforderlich | Standardwert | Zweck |
| --- | --- | --- | --- | --- |
| `context` | Von der App festgelegt | Bei Bedarf | Keine | Aktuelle Rechte und Dienste. |
| `storage` | [ThreadStorage](../typescript/storage.md) | Vorschlag, Entscheidung und Wiederherstellung | Keine | Bewahren Sie Vorschläge und Belege für den berechtigten Aufrufer auf. |
| `version` | string | Nein | `id` des Tools | Verwenden Sie für Vorschlag, Entscheidung und Wiederherstellung dieselbe Vertragsversion. |
| `preview` | Boolescher Wert | Nein | `true` | Fordern Sie die Freigabe einer neuen Änderung an. |
| `approvalTimeoutMs` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer je Vorschlag in Millisekunden. |
| `actionId` | string | Entscheidung | — | Kennzeichnet den angezeigten Vorschlag. |
| `action` | string | Entscheidung | — | Übergeben Sie `approve` oder `reject`. |
| `logger` | [Logger](logging.md) | Nein | Keine | Beobachten Sie den aktuellen Aufruf. |
| `signal` | AbortSignal | Nein | Keine | Fordern Sie vor dem Commit einen Abbruch an. Bei der Wiederherstellung weglassen. |

## Argumente und Rückgabewerte direkter Aufrufe

Jeder Aufruf gibt ein Promise zurück. In den folgenden Beispielen stellt die App den aktuellen `context` und für gespeicherte Aktionen denselben auf den Bereich beschränkten `storage` bereit.

### Buchung abfragen

`getBooking({ bookingId: 'B42' }, { context, storage })` gibt die validierte Ausgabe zurück. Sie können `logger`, `signal` und `storage` übergeben. Ein direkter Lesezugriff greift nie auf den Speicher zu.

### Freigabe anfordern

`updateBooking({ guests: 4 }, { context, storage })` gibt ein [Result](typescript-agent.md#result) zurück. Zeigen Sie den Vorschlag beim Status `pending` an. Übermitteln Sie JSON-Argumente. Das SDK speichert die ursprüngliche Eingabe und validiert sie bei der Freigabe erneut.

### Genehmigen oder ablehnen

`updateBooking({ actionId, action: 'approve', context, storage })` gibt ein [Result](typescript-agent.md#result) zurück. Übergeben Sie ein einzelnes Objekt und lassen Sie die ursprünglichen Argumente weg. Verwenden Sie `'reject'`, wenn der Gast ablehnt. Ein neues Ergebnis `pending` erfordert eine erneute Entscheidung. Nur `executed` bestätigt den Schreibvorgang.

### Wiederherstellen

`updateBooking.restore(threadId, { context, storage })` erhält die Thread-ID (eine Zeichenkette) als erstes Argument und gibt das gespeicherte Ergebnis oder bei fehlendem aktuellem Vorgang im Thread `null` zurück.

### Sofort ausführen

Die Funktion `preview` in der Tool-Definition berechnet einen Vorschlag. Mit `preview: false` beim Aufruf entfällt dieser Schritt. Nur vertrauenswürdiger Hostcode darf diese Option setzen, wenn die App sofortige Ausführung erlaubt. Das SDK vergibt keine Vorschlags-ID. Verwenden Sie daher die Anfrage-ID Ihrer App, um doppelte Schreibzugriffe zu verhindern.

Beispielsweise erfordert `updateBooking({ guests: 4 }, { context, storage, preview: false })` einen Handler, der Schreibzugriffe ohne Revision oder Aktions-ID akzeptiert. Das [Freigabebeispiel](../typescript/approval.md#ask-for-approval-before-running-a-tool) lehnt solche Aufrufe bewusst ab. Lassen Sie `version` und `approvalTimeoutMs` weg. Der Aufruf gibt die validierte Ausgabe zurück. Löst der Handler `VersionConflictError` aus, fangen Sie die Ausnahme in der App ab. Nutzen Sie für dauerhafte Wiederherstellbarkeit die [Freigabe mit Speicher](../typescript/approval.md).

## Schemata

Direkte Lesevorgänge unterstützen [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema) einschließlich asynchroner Validatoren. Für Chat, strukturierte Ausgaben und MCP wählen Sie ein Schema, das auch Standard JSON Schema V1 implementiert. `agent.handle` verwendet dieselben Toolschemas wie `agent.run`.

- Das SDK nutzt draft-07 für Modelleingaben und draft-2020-12 für Tool-Ergebnisse und MCP.
- Zod-Eingabeobjekte lehnen unbekannte Schlüssel ab. Konfigurieren Sie andere Validatoren bei Bedarf so, dass sie zusätzliche Felder ablehnen.
- Halten Sie Transformationen deterministisch und ihre Ausgabe als Schema darstellbar. Eingaben für eine Buchungsänderung lassen sich in gültige `Date`-Objekte oder einfache JSON-Werte umwandeln.
