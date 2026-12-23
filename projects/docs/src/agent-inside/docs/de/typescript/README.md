---
title: "Tool · TypeScript"
sourceRevision: 4db8e282918199c2c4a378eec2d61e690b34b36d3256ada46b07eb5ba02a0738
---

Ein Lesetool ist eine direkt aufrufbare Funktion. Übergeben Sie dieselbe Funktion an einen [Agenten](agent.md) oder [MCP-Server](mcp.md), damit andere Aufrufer sie nutzen können.

```sh
npm install @agent-inside/core zod
```

Das Beispiel läuft mit Node.js 24 und verwendet Zod. Sie können auch [einen anderen Validator weiterverwenden](#schemas).

## Lesen

Speichern Sie den Code als `lookup.mjs` und führen Sie `node lookup.mjs` aus. Sie benötigen weder Modell noch API-Schlüssel.

<!-- quickstart -->

```js
import { tool } from '@agent-inside/core'
import { z } from 'zod'

const tables = tool({
  enabled: true,
  description: 'Find tables tonight',
  inputSchema: z.object({ guests: z.int().positive() }),
  outputSchema: z.array(z.string()),
  execute: ({ guests }) => guests <= 4 ? ['19:00', '20:00'] : ['20:00'],
})
const times = await tables({ guests: 4 })
console.log(times.join(', ')) // 19:00, 20:00
```

Für vier Gäste liefert die Abfrage zwei Uhrzeiten. Für sechs liefert `await tables({ guests: 6 })` nur `["20:00"]`.

## tool()

Der Schlüssel in `tools: { tables }` legt den Toolnamen für Chat und MCP fest.

| Option | Zweck |
| --- | --- |
| `description` | Erklären Sie dem Modell, wann es das Tool verwenden soll. |
| `inputSchema` | Prüfen Sie die vom Aufrufer übergebenen Argumente. |
| `outputSchema` | Prüfen Sie das öffentliche Ergebnis. |
| `execute` | Rufen Sie Ihren Dienst mit den geprüften Argumenten auf. |
| `enabled` | [Zugriff steuern](#context-and-permissions) für jeden Aufrufer. |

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

## Aktionen

Aktionen erfordern standardmäßig eine Freigabe. Übergeben Sie der Funktion oder dem Agenten einen auf den zulässigen Bereich beschränkten `storage`. Setzen Sie `preview: false` nur in vertrauenswürdigem Hostcode, wenn die App die sofortige Ausführung erlaubt.

| Option | Zweck |
| --- | --- |
| `id` | Jeder Aktion eine stabile ID wie `booking.update` zuweisen. Bei Lesevorgängen ist sie optional. |
| `preview` | Der entscheidenden Person die Änderung zeigen. |

Registrieren Sie für Schätzungen einen Lesezugriff, der den Preis liefert. Agenten und MCP-Server lehnen doppelte IDs auch für Lesezugriffe ab. Siehe [Aktionsdefinition](approval.md#define-an-action) und [TypeScript-Referenz](../reference/@agent-inside.core.md#tool).

## Freigabe anfordern

[Senden Sie ein Formular ohne Modell ab](approval.md#request-approval-from-a-form) oder [verwenden Sie den Chat](approval.md#request-approval-from-chat). Beide nutzen denselben [Ablauf für Bestätigung und Wiederherstellung](approval.md#confirm-or-decline).

Die Vorschau muss `summary` und eine private `revision` mit jeweils mindestens einem sichtbaren Zeichen sowie ein nicht leeres Objekt `changes` liefern. Die optionalen `warnings` bilden ein Array aus Zeichenketten. Die serialisierte Vorschau darf höchstens 16 KiB umfassen.

Übergeben Sie JSON-Argumente. Eine Schematransformation kann ein gültiges `Date`-Objekt oder einfache JSON-Werte liefern. Das SDK speichert die ursprüngliche Eingabe und validiert sie bei der Freigabe erneut. Halten Sie Transformationen deterministisch und binden Sie alle wesentlichen Bedingungen an den Versionsstand.

Direkte Lesezugriffe und Aktionen akzeptieren `{ context, logger, signal }`. Lesezugriffe und Vorschauen erhalten das Signal des Aufrufers, sofern verfügbar. Sobald ein freigegebener Schreibvorgang beginnt, speichert das SDK dessen Ergebnis auch bei Verbindungsabbruch vollständig.

### Versionskonflikte

Hat sich der Versionsstand ohne Schreibvorgang geändert, geben Sie `{"status":"version_conflict"}` zurück. Der Aufrufer erhält `{"status":"not_executed"}`. Holen Sie eine neue Vorschau ein und fragen Sie erneut.

Sofortige Aufrufe liefern weder einen freigegebenen Versionsstand noch eine Aktions-ID. Nutzen Sie für dauerhafte Wiederherstellbarkeit die [Freigabe im Thread](approval.md).
