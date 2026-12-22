---
title: "Tool · TypeScript"
sourceRevision: 20c171f7e07336b5ad4a7c722a0c0b602db8c2e9158487223a8005044db430b1
---

Ein Lesetool ist eine direkt aufrufbare Funktion. Übergeben Sie dieselbe Funktion an einen [Agenten](agent.md) oder [MCP-Server](mcp.md), damit andere Aufrufer sie nutzen können.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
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

Agenten und MCP erfordern für Änderungen eine Freigabe. Wenn Sie eine Aktion als Funktion aufrufen, wird sie standardmäßig sofort ausgeführt.

| Option | Zweck |
| --- | --- |
| `id` | Jeder Aktion eine stabile ID wie `booking.update` zuweisen. Bei Lesevorgängen ist sie optional. |
| `preview` | Der entscheidenden Person die Änderung zeigen. |
| `previewInChat` | Auch dem Modell erlauben, eine schreibgeschützte Schätzung anzufordern. |
| `reconcile` | Bei Antwortverlust den Beleg per Aktions-ID abrufen. |

Wählen Sie eine Vorschauoption. Geben Sie für Agenten und MCP `reconcile` an. Jeder Agent oder MCP-Server lehnt doppelte IDs ab, auch bei Lesevorgängen. Siehe [Aktionsdefinition](approval.md#define-an-action) und [TypeScript-Referenz](../reference/@agent-inside.core.md#tool).

## Vorschau und Speichern über denselben Endpunkt

Aktivieren Sie bei einem Formular mit eigenem Freigabeprozess den Vorschaumodus im Servercode. Übergeben Sie die authentifizierte Buchung als Kontext. Akzeptieren Sie vom Client nur die Eingabe und den optionalen Hashwert.

```ts
const update = tool({
  id: 'booking.update',
  description: 'Change the guest count',
  inputSchema: z.object({ guests: z.int().min(1).max(4) }),
  outputSchema: z.object({ guests: z.int() }),
  enabled: (booking: Booking) => booking.canChange,
  preview: ({ guests }, { context }) => context.quote(guests),
  execute: ({ guests }, { context }) => context.save(guests),
})

function submit(booking: Booking, guests: number, hash?: string) {
  return update({ guests }, { context: booking, preview: true, hash })
}
```

1. Lassen Sie den Hashwert weg, um `{preview, hash}` zu erhalten. Zeigen Sie die Zusammenfassung, die Änderungen und etwaige Warnungen an. Die Revision bleibt vertraulich.
2. Senden Sie nach der Bestätigung dieselbe Eingabe zusammen mit dem erhaltenen Hashwert. Bei Übereinstimmung wird die Aktion einmal pro Aufruf ohne erneute Vorschau ausgeführt und die validierte Ausgabe zurückgegeben. Bei Abweichungen erhalten Sie eine neue Vorschau. Die Struktur der Vorschauantwort muss sich von der Ihrer Ausgabe unterscheiden.
3. Prüfen Sie in Ihrem Dienst vor dem Schreiben erneut die Zugriffsrechte, das Ziel und die aktuellen Bedingungen. Der Hashwert umfasst die Tool-ID und die validierte JSON-Eingabe. Jeder kann ihn berechnen. Er belegt weder die Zustimmung noch die Aktualität und kann die erneute Ausführung wiederholter Anfragen nicht verhindern.

Gibt der Änderungshandler `{"status":"version_conflict"}` zurück, liefert der direkte Aufruf nur `{"status":"not_executed"}`. Laden Sie den Datensatz neu und bitten Sie um eine neue Entscheidung. Das Erfolgsschema gilt nur für abgeschlossene Schreibvorgänge.

Im Vorschaumodus dient dieselbe normalisierte JSON-Eingabe zur Hashberechnung, zur Vorschau und zur Ausführung. Verwenden Sie Zeichenketten als Schlüssel und bei relevanter Reihenfolge explizite Arrays. Nutzen Sie für beide Anfragen dasselbe SDK.

Direkte Aufrufe prüfen `enabled` und validieren die Eingabe und das Ausführungsergebnis. Sie stellen weder eine verwaltete Revision noch eine verwaltete Aktions-ID bereit. Ihre App ist für die Freigabe und den Umgang mit Mehrfacheinsendungen zuständig. Für eine Wiederherstellung über Neustarts hinweg verwenden Sie die [Freigabe im Thread](approval.md).
