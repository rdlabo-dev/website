---
title: "Dokumentation zu Agent Inside"
sourceRevision: b22e1e4cfdf98ff50bce5888fea40911a61fad5c7297d7d73ecc9cf6948e49d5
---

<a id="guides-by-language"></a>
<a id="sdk-guides"></a>
<a id="api"></a>
<a id="typescript"></a>
<a id="python"></a>
<a id="models-and-structured-output"></a>

## Mit Ihrer App beginnen

| Ziel | Was Ihre App bereitstellt | TypeScript | Python |
| --- | --- | --- | --- |
| Buchung ändern und Freigabe einbauen | Weder API-Schlüssel noch Datenbank | [Schnellstart](typescript/README.md) | [Schnellstart](python/README.md) |
| Tool definieren und aufrufen | Ihre Funktion, Schemas und Zugriffsprüfung | [Tool](typescript/tools.md) | [Tool](python/tools.md) |
| Eine Frage stellen | Modell und nutzbare Tools | [Agent](typescript/agent.md) | [Agent](python/agent.md) |
| Anbieter anbinden | Modell-ID und serverseitige Zugangsdaten | [Modelle](typescript/models.md) | [Modelle](python/models.md) |
| Dateien anhängen oder typisierte Antwort anfordern | Dateien oder Ausgabeschema für diese Runde | [Ein- und Ausgaben](typescript/inputs.md) | [Ein- und Ausgaben](python/inputs.md) |
| Gespräch fortsetzen | Auf den Aufrufer beschränkter Speicher und zurückgegebene Thread-ID | [Thread](typescript/agent.md#thread) | [Thread](python/agent.md#thread) |
| Änderung bestätigen | Vorschau, Schreibvorgang, eingeschränkter Speicher und Entscheidung des Gastes | [Freigabe](typescript/approval.md) | [Freigabe](python/approval.md) |
| Tools über MCP anbieten | Authentifizierter Aufrufer und zulässige Tools | [MCP](typescript/mcp.md) | [MCP](python/mcp.md) |

Übergeben Sie private Dienste und Rechte über den [Kontext](guides/context.md). Geht eine Antwort nach dem Schreiben verloren, [prüfen Sie den gespeicherten Vorgang](guides/recovery.md) vor einem neuen Versuch.

## Konzepte

- [Motivation](concepts/motivation.md)
- [Ein Tool, drei Einsatzmöglichkeiten](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Standards](concepts/standards.md)
- [Benchmarks](concepts/benchmarks.md)

<a id="shared-guides"></a>

## Anleitungen

- [Kontext und Verlauf](guides/context.md)
  - [Seitennavigation](guides/context.md#paging)
  - [Aufrufe beobachten](guides/context.md#observing-calls)
- <a id="approval-and-recovery"></a>[Freigabe](guides/approval.md)
- [Wiederherstellung](guides/recovery.md)
- <a id="http"></a><a id="http-and-mcp"></a><a id="mcp-and-authorization"></a>[Chat über HTTP](guides/http.md)
- [MCP-Autorisierung](guides/authorization.md)

## Beispiele

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- [Buchung in TypeScript](../test/booking.ts)
- [Buchung in Python](../test/booking.py)
- [NestJS und PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Unterstützte Laufzeitumgebungen

- Die **TypeScript**-Beispiele werden mit Node.js 24 getestet.
- Die **Python**-Wheels unterstützen Standard-CPython 3.12+ unter Linux (glibc 2.17+, x86-64 oder arm64), macOS arm64 und Windows x86-64.

<a id="sdk-reference"></a>

## API-Referenz

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

<a id="upgrade-to-03"></a>

## Migration

- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)
