---
title: "Lesezugriffe in Chat und MCP gemeinsam nutzen"
sourceRevision: d17ac86ca279df19277c6a9fbe8b11b769548d1f6ef84a1adb90bded8630d802
---

Ein externer Assistent kann die Verfügbarkeit mit demselben Tool prüfen wie der In-App-Chat. Der Assistent stellt das Modell bereit. Verwenden Sie das [MCP-Paket](../../sdk/typescript/mcp/README.md), um Streamable HTTP anzubieten.

## Eine gemeinsame Berechtigungsregel verwenden

Halten Sie den [Tools des ersten Gesprächs](README.md) im Anwendungsbereich. Fügen Sie das MCP-Paket in der gleichen Version wie Core hinzu.

```sh
npm install @agent-inside/mcp
```

```ts
import { createMcpServer } from '@agent-inside/mcp';

const mcp = createMcpServer({ name: 'restaurant', version: '1.0.0', tools });
app.all('/mcp', requireMcpAuth, (c) => {
  return mcp.handle(c.req.raw, { context: c.get('principal') });
});
```

Die erste Abfrage nutzt `enabled: true` für ein öffentliches Restaurant. Setzen Sie für private Tische `enabled: (user: VenueUser) => user.canViewTables` am gemeinsamen Tool und übergeben Sie den authentifizierten Benutzer an Chat und MCP. Binden Sie die Abfrage an das [Restaurant des Aufrufers](../../sdk/typescript/mcp/README.md#supply-a-service-per-request).

Verwenden Sie dasselbe Prädikat `enabled` in Chat und MCP. Übergeben Sie vertrauenswürdigen Middleware-Kontext und prüfen Sie die Restaurantzugehörigkeit im Dienst. Bei Bearer-Token [wenden Sie effektive OAuth-Bereiche an](../../sdk/typescript/auth/README.md#define-your-policy), wenn Sie den Aufruferkontext erstellen.

## Sichtbare Daten des Aufrufers prüfen

Ein deaktiviertes Tool ist weder auffindbar noch direkt aufrufbar. Geben Sie nur öffentliche Felder zurück. Gewähren Sie für Angebote [Vorschauzugriff](tools.md#ask-what-would-change) getrennt von der Ausführung. Für geschützte Schreibzugriffe über MCP [muss der Host Freigaben einholen und verbrauchen](../../sdk/typescript/mcp/README.md#host-approval).
