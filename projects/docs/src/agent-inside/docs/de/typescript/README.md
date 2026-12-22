---
title: "Tool · TypeScript"
sourceRevision: dfede8deb89e8df7b33c924b59ef408f2a2bdec688e10345620b8ad766a7f4a5
---

Rufen Sie ein Lesetool direkt auf, lassen Sie einen [Agenten](agent.md) darauf zugreifen oder stellen Sie es über [MCP](mcp.md) bereit. Dieses Beispiel läuft unter Node.js 24 mit Zod.

```sh
npm install @agent-inside/core@0.3.0 zod@^4.5.4
```

## Lesen

Speichern Sie diesen Code als `lookup.mjs` und führen Sie `node lookup.mjs` aus. Sie benötigen weder ein Modell noch Anmeldedaten.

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

## Kontext und Berechtigungen

Setzen Sie `enabled` für MCP explizit. Verwenden Sie `enabled: true` nur für öffentliche Daten. Nutzen Sie für ein privates Tool `booking` die Einstellung `enabled: (ctx: Context) => ctx.allowed` und übergeben Sie den Kontext des angemeldeten Aufrufers separat.

```ts
await booking({}, { context })
```

Leiten Sie den Kontext aus der authentifizierten Anfrage ab. Beschränken Sie seine Dienstclients auf autorisierte Vorgänge und prüfen Sie den Zugriff bei Ausführung erneut. Siehe [Beispiel einer privaten Buchung](../../test/tools.ts).

## Schemata

`inputSchema` validiert das Argumentobjekt. `outputSchema` definiert das öffentliche Ergebnis. Entfernen Sie private Felder vor der Rückgabe der Daten.

Direkte Aufrufe akzeptieren asynchrone [Standard Schema V1](https://standardschema.dev/)-Validatoren. Modelltools, strukturierte Antworten und MCP benötigen zusätzlich Standard JSON Schema V1. `agent.handle` und `agent.run` verwenden dieselben Schemata. Siehe [HTTP mit ArkType](../../test/standard.mjs).

Zod-Objekte behalten die strikte Schlüsselprüfung bei. Konfigurieren Sie andere Validatoren bei Bedarf so, dass sie nicht deklarierte Felder ablehnen. Modelleingaben verwenden draft-07. Ergebnisse und MCP verwenden draft-2020-12. Halten Sie Transformationen deterministisch und verwenden Sie ein darstellbares Ausgabeschema, damit bei der Freigabe die Eingabe erneut validiert werden kann.

## Aktionen

Eine Änderung erfordert menschliche Freigabe. Verwenden Sie `preview` nur zur Bestätigung oder `previewInChat`, um eine schreibgeschützte Schätzung im Chat zu teilen. Prüfen Sie die freigegebene Revision beim Commit und stellen Sie `reconcile` bereit, um ungewisse Schreibvorgänge anhand der Aktions-ID zu klären.

[Freigabe und Wiederherstellung](drafts.md) · [TypeScript-Referenz](../api/@agent-inside.core.md#tool)
