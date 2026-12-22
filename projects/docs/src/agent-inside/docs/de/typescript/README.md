---
title: "Tool · TypeScript"
sourceRevision: 5cf2e8f3a9d22cb9f94890747cb50f2c1faae50e062ec010cee6d117b068c846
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

Agenten und MCP erfordern für Änderungen eine Freigabe. Ein direkter Aktionsaufruf prüft `enabled`, validiert die Eingabe und führt die Aktion standardmäßig sofort aus.

| Option | Zweck |
| --- | --- |
| `id` | Jeder Aktion eine stabile ID wie `booking.update` zuweisen. Bei Lesevorgängen ist sie optional. |
| `preview` | Der entscheidenden Person die Änderung zeigen. |
| `previewInChat` | Auch dem Modell erlauben, eine schreibgeschützte Schätzung anzufordern. |
| `reconcile` | Bei Antwortverlust den Beleg per Aktions-ID abrufen. |

Wählen Sie eine Vorschauoption. Geben Sie für Agenten und MCP `reconcile` an. Jeder Agent oder MCP-Server lehnt doppelte IDs ab, auch bei Lesevorgängen. Siehe [Aktionsdefinition](approval.md#define-an-action) und [TypeScript-Referenz](../reference/@agent-inside.core.md#tool).

[Vorschau und Speichern über denselben Endpunkt](approval.md#preview-and-save-on-one-endpoint)
