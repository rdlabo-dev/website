---
title: "Dokumentation zu Agent Inside"
sourceRevision: 42ef17c8ee77d4cdab3d01a8c37ac0dc29520a74b3ce88f8f964f2ca978b60be
---

## Schnellstart

Definieren Sie `tables` einmal für die Frage „Haben Sie heute Abend Platz für vier?“ und verwenden Sie das Tool in Ihrer App, im Chat und über MCP.

- [Einstieg mit TypeScript](typescript/README.md)
- [Einstieg mit Python](python/README.md)

## Anleitungen

- Tools — vorhandene Funktionen nutzen und Zugriff steuern
  - [TypeScript](typescript/tools.md)
  - [Python](python/tools.md)
- Agenten — Chat in Ihre App integrieren
  - [TypeScript](typescript/agent.md)
  - [Python](python/agent.md)
- Speicher — Gespräche speichern und fortsetzen
  - [TypeScript](typescript/storage.md)
  - [Python](python/storage.md)
- Freigabe — Nutzer Änderungen vor dem Speichern prüfen lassen
  - [TypeScript](typescript/approval.md)
  - [Python](python/approval.md)
- MCP-Authentifizierung und -Autorisierung — Nutzer identifizieren und Zugriff auf Buchungen prüfen
  - [TypeScript](typescript/authorization.md)
  - [Python](python/authorization.md)

## API-Referenz

### Core

- Tools
  - [TypeScript](reference/typescript-tools.md)
  - [Python](reference/python-tools.md)
- Agenten
  - [TypeScript](reference/typescript-agent.md)
  - [Python](reference/python-agent.md)
- Speicher
  - [TypeScript](reference/typescript-storage.md)
  - [Python](reference/python-storage.md)
- Freigabe
  - [TypeScript](reference/typescript-approval.md)
  - [Python](reference/python-approval.md)
- Ein- und Ausgaben
  - [TypeScript](reference/typescript-inputs.md)
  - [Python](reference/python-inputs.md)
- Modelle und Routing
  - [TypeScript](reference/typescript-models.md)
  - [Python](reference/python-models.md)
- [Fehler](reference/errors.md#when-a-turn-stops)
- [Kontext und Grenzen](reference/context.md)
- [Protokollierung](reference/logging.md)

### MCP

- Server erstellen und Tools registrieren
  - [TypeScript](reference/typescript-mcp.md)
  - [Python](reference/python-mcp.md)
- OAuth konfigurieren
  - [TypeScript](typescript/authorization.md#protect-the-mcp-server-with-oauth)
  - [Python](python/authorization.md#protect-the-mcp-server-with-oauth)

### HTTP

- [HTTP-Protokoll](reference/http.md)

### Adapter

- Modellanbieter
  - [TypeScript](reference/typescript-model-providers.md)
  - [Python](reference/python-model-providers.md)
- Speicheradapter
  - [TypeScript](reference/typescript-storage-adapters.md)
  - [Python](reference/python-storage-adapters.md)

### SDK-Referenz

- [TypeScript](reference/typescript.md)
- [Python](reference/python.md)

## Beispiele

- [Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/)
- Buchungen
  - [TypeScript](../examples/typescript/booking.mts)
  - [Python](../examples/python/booking.py)
- MCP-Server und -Client
  - [TypeScript](examples/typescript-mcp.md)
  - [Python](examples/python-mcp.md)
- [Chat im Browser](examples/http.md)
- Speicher
  - SQLite
    - [TypeScript](examples/typescript-storage.md)
    - [Python](examples/python-storage.md)
  - [Redis und Valkey](../examples/storage/README.md#redis-and-valkey)
  - [Cloudflare Durable Objects](../examples/storage/README.md#cloudflare-durable-objects)
- [NestJS und PostgreSQL](../examples/typescript/serverless-nestjs/README.md)

## Konzepte

- [Warum ich Agent Inside entwickelt habe](concepts/motivation.md)
- [Ein Tool, drei Einsatzmöglichkeiten](concepts/tools.md)
- [Agent Harness](concepts/agent-loop.md)
- [Standards](concepts/standards.md)
- [Benchmarks](concepts/benchmarks.md)

## Migrationsleitfäden

- [Gespeicherte Threads migrieren](migration.md)
- [TypeScript](typescript/migration.md)
- [Python](python/migration.md)

## Unterstützte Umgebungen

- TypeScript
  - Das SDK wird in Form von ES-Modulen (ESM) ausgeliefert.
  - Zur Ausführung eines Agenten ist WebAssembly erforderlich.
- Python
  - Standard-CPython ab 3.12
  - Vorgefertigte Wheels
    - Linux mit glibc ab 2.17 (x86-64 oder arm64)
    - macOS ab 11 (arm64)
    - Windows (x86-64)
