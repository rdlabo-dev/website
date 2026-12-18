---
title: "Lesezugriffe in Chat und MCP gemeinsam nutzen"
sourceRevision: 4d24655d449eaf8275cd3dedcd379f9e28e410b6b11d756c81815dae4b97322e
---

Ein externer Assistent kann die Verfügbarkeit mit demselben Tool prüfen wie der In-App-Chat. Der Assistent stellt das Modell bereit. Verwenden Sie das [MCP-Paket](../../sdk/typescript/mcp/README.md), um Streamable HTTP anzubieten.

## Offline ausprobieren

Führen Sie aus dem Repository-Root mit Node.js 22.19+ und npm den [Abfrage freier Tische](../../examples/typescript/tables.mjs) aus.

```sh
npm ci
node examples/typescript/tables.mjs
```

Chat und MCP drucken beide `7 pm or 8 pm` für vier Gäste. Das Beispiel verwendet ein Skriptmodell und einen In-Memory-Client. Es wird kein API-Schlüssel benötigt.

## Eine gemeinsame Berechtigungsregel verwenden

Halten Sie den [Tools des ersten Gesprächs](README.md) im Anwendungsbereich. Fügen Sie das MCP-Paket in der gleichen Version wie Core hinzu.

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  const user = c.get('principal');
  return mcp.handle(c.req.raw, {
    context: {},
    allowedTools: user.canViewTables ? ['tables'] : [],
  });
});
```

Ihre Middleware liefert den authentifizierten Benutzer. Binden Sie den Lookup an den [Restaurant des Aufrufers](../../sdk/typescript/mcp/README.md#supply-a-service-per-request).

Für ein [gemeinsamer Katalog](tools.md#share-a-catalog-across-requests) deklarieren Sie `tables.read` mit `definePermissions`. Verwenden Sie Ihre vorhandene Sitzung und Berechtigungssuche in Core `AgentAuth` für den Chat. Geben Sie in MCP Middleware das gleiche Nachschlageergebnis an `mcp.handle(request, { context, permissions })` weiter, anstatt Toolnamen aufzulisten. Halten Sie die Eigentümerkontrollen im Service. Der optionale [Auth-Paket](../../sdk/typescript/auth/README.md#share-one-policy-across-chat-and-mcp) kann persönliche Token oder OAuth verarbeiten.

## Sichtbare Daten des Aufrufers prüfen

Ein leeres Grant verbirgt Tools vor Entdeckung und blockiert direkte Aufrufe. Geben Sie nur öffentliche Felder zurück. Für ein Angebot, gewähren [Vorschauzugriff](tools.md#ask-what-would-change) getrennt von der Ausführung. Für ein geschütztes Schreiben über MCP, das [Host muss die Genehmigung einholen und verbrauchen](../../sdk/typescript/mcp/README.md#host-approval).
