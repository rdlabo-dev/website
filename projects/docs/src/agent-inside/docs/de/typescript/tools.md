---
title: "Tool · TypeScript"
sourceRevision: d07152508b35ef7f9a7de5da089355b3d9b57dff02d2deba056571c28873f1d6
---

## tool()

Der Schlüssel in `tools: { tables }` legt den Toolnamen für Chat und MCP fest.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `id` | string | Aktionen | Keine | Stabile, im Register eindeutige ID. |
| `enabled` | Boolescher Wert oder Prädikat | MCP | [Je nach Aufrufer](#context-and-permissions) | Aktuellen Aufruferkontext prüfen. |
| `preview` | Funktion | Aktionen | Nur Lesen | Das [Angebot](approval.md#define-an-action) ohne Schreibzugriff berechnen. |
| `description` | string | Ja | — | Erklären, wann das Tool aufzurufen ist. |
| `inputSchema` | Objektschema | Ja | — | Argumente prüfen. |
| `outputSchema` | Schema | Ja | — | Öffentliches Ergebnis prüfen. |
| `execute` | Funktion | Ja | — | Vorgang mit geprüften Argumenten ausführen. |

Beide Handler akzeptieren geprüfte Eingaben und `{ context, signal }` und können ein Promise liefern. Freigegebene Schreibvorgänge erhalten zusätzlich `actionId` und `revision`. Das Aufrufobjekt stellt `id`, `description`, `enabled`, `inputSchema` und `outputSchema` bereit.

## Schemata

Direkte Lesevorgänge unterstützen [Standard Schema V1](../concepts/standards.md#standard-schema-and-json-schema) einschließlich asynchroner Validatoren. Für Chat, strukturierte Ausgaben und MCP wählen Sie ein Schema, das auch Standard JSON Schema V1 implementiert. `agent.handle` verwendet dieselben Toolschemas wie `agent.run`.

- Modelleingaben verwenden draft-07. Toolergebnisse und MCP verwenden draft-2020-12.
- Zod-Objekte behalten die strikte Schlüsselprüfung bei. Konfigurieren Sie andere Validatoren bei Bedarf so, dass sie zusätzliche Felder ablehnen.
- Gestalten Sie Transformationen deterministisch und achten Sie darauf, dass sich ihre Ausgabe als Schema darstellen lässt. Bei der Freigabe wird die ursprüngliche Eingabe erneut geprüft.

## Kontext und Berechtigungen

| `enabled` | Direkte Abfrage | Chat | MCP |
| --- | --- | --- | --- |
| Weggelassen | Erlaubt | Verfügbar | Registrierung schlägt fehl |
| `true` | Erlaubt | Verfügbar | Verfügbar |
| `false` | Verweigert | Verborgen | Verborgen |
| Prädikat | Erlaubt, wenn wahr | Sichtbar, wenn wahr | Sichtbar, wenn wahr |

Verwenden Sie `true` für öffentliche Daten. Leiten Sie bei privaten Buchungen [`context`](../guides/context.md) vom angemeldeten Gast ab und prüfen Sie die Rechte im Dienst erneut.

```ts
const booking = tool({
  description: 'Read my booking time',
  enabled: (ctx: { allowed: boolean; time: string }) => ctx.allowed,
  inputSchema: z.object({}),
  outputSchema: z.string(),
  execute: (_, { context }) => context.time,
})

await booking({}, { context })
```

Ein direkter Aufruf benötigt nur den Kontext dieses Tools. Bei mehreren registrierten Tools leiten `createAgent` und [`createMcpServer`](mcp.md#share-permissions-across-callers) einen gemeinsamen Kontext für alle ab. Benötigt etwa `booking` die Felder `allowed` und `time` und ein zweites Tool `venueId`, übergeben Sie alle drei Felder für den angemeldeten Gast. TypeScript prüft auf fehlende Felder. Verwenden Sie [`ToolServices<typeof tools>`](../reference/@agent-inside.core.md#toolservices), um den kombinierten Typ zu benennen.

## Direkte Aufrufe

Lesezugriffe akzeptieren `context`, `logger` und `signal`. Die übrigen Optionen gelten für Aktionen.

Übergeben Sie zuerst die Eingabe und dann die Optionen. Lesezugriffe liefern ein Promise mit geprüfter Ausgabe. Lassen Sie bei Entscheidungen die ursprünglichen Argumente weg. Zur Wiederherstellung übergeben Sie die Thread-ID der Methode `restore` der Aktion. Aufrufe mit Freigabeanforderung liefern ein [Result](agent.md#result). Die Wiederherstellung kann auch `null` liefern.

| Eigenschaft | Typ | Erforderlich | Standardwert | Beschreibung |
| --- | --- | --- | --- | --- |
| `context` | Von der App festgelegt | Bei Bedarf | Keine | Aktuelle Rechte und Dienste. |
| `storage` | [Thread-Speicher](approval.md#thread-storage) | Vorschlag, Entscheidung und Wiederherstellung | Keine | Auf Aufrufer und Ressource beschränken. |
| `version` | string | Nein | `id` des Tools | Vertragsversion gespeicherter Aktionen. |
| `preview` | Boolescher Wert | Nein | `true` | Freigabe für einen neuen Vorschlag anfordern. |
| `approvalTimeoutMs` | Ganzzahl | Nein | 900000 | Positive Gültigkeitsdauer pro Angebot in Millisekunden. |
| `actionId` | string | Entscheidung | — | Offenes Angebot identifizieren. |
| `action` | string | Entscheidung | — | `approve` oder `reject`. |
| `threadId` | string | Wiederherstellung | — | Erneut zu öffnender Thread. |
| `logger` | [Logger](../guides/context.md#observing-calls) | Nein | Keine | Direkte Aufrufe beobachten. |
| `signal` | AbortSignal | Nein | Keine | Aufruf vor dem Commit abbrechen. Bei Wiederherstellung weglassen. |

## Aktionen

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview: false` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

Registrieren Sie für Schätzungen einen Lesezugriff, der den Preis liefert. Agenten und MCP-Server lehnen doppelte IDs auch für Lesezugriffe ab. Siehe [Aktionsdefinition](approval.md#define-an-action) und [TypeScript-Referenz](../reference/@agent-inside.core.md#tool).

## Freigabe anfordern

[Senden Sie ein Formular ohne Modell ab](approval.md#request-approval-from-a-form) oder [verwenden Sie den Chat](approval.md#request-approval-from-chat). Beide nutzen denselben [Ablauf für Bestätigung und Wiederherstellung](approval.md#confirm-or-decline).

Übergeben Sie JSON-Argumente. Eine Schematransformation kann ein gültiges `Date`-Objekt oder einfache JSON-Werte liefern. Das SDK speichert die ursprüngliche Eingabe und validiert sie bei der Freigabe erneut. Halten Sie Transformationen deterministisch und binden Sie alle wesentlichen Bedingungen an den Versionsstand.

Lesezugriffe und Vorschauen erhalten das Signal des Aufrufers, sofern verfügbar. Sobald ein freigegebener Schreibvorgang beginnt, speichert das SDK dessen Ergebnis auch bei Verbindungsabbruch vollständig.

### Versionskonflikte

Hat sich der Versionsstand ohne Schreibvorgang geändert, geben Sie `{"status":"version_conflict"}` zurück. Der Aufrufer erhält `{"status":"not_executed"}`. Holen Sie eine neue Vorschau ein und fragen Sie erneut.

Sofortige Aufrufe liefern die geprüfte Ausgabe oder `{"status":"not_executed"}`. Lassen Sie Version und Zeitlimit weg. Es gibt weder freigegebenen Versionsstand noch Aktions-ID. Verwenden Sie zur dauerhaften Wiederherstellung die [Freigabe im Thread](approval.md).
