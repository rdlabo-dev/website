---
title: "Entwicklerleitfaden für Agent Inside"
sourceRevision: 7a9be0cc97c8563ee072e6a5e30cd41ea0d888641d20ba2df791c85ed2df603d
---

Dieser Leitfaden behandelt die API 0.3. Beginnen Sie mit einer vorhandenen Abfrage. Nutzen Sie sie in Ihrer App, im Chat oder über MCP.

[Öffnen Sie den Playground](https://docs.rdlabo.dev/projects/agent-inside/playground/) und wählen Sie unter **Restaurant** die Option **5 Gäste**. Nur 20 Uhr bleibt verfügbar. Wechseln Sie zu **MCP**, um die öffentlichen Ein- und Ausgaben des Tools zu sehen.

## Leitfäden nach Programmiersprache

| Aufgabe | TypeScript | Python |
| --- | --- | --- |
| Preis berechnen | [Einstieg](typescript/README.md) | [Einstieg](python/README.md) |
| Frage stellen | [Chat](typescript/README.md#ask-in-chat) | [Chat](python/README.md#ask-in-chat) |
| Änderung prüfen und freigeben | [Buchungsbeispiel](typescript/drafts.md) | [Buchungsbeispiel](python/drafts.md) |
| Von 0.2 aktualisieren | [Migration](typescript/migration.md) | [Migration](python/migration.md) |

## Modelle und strukturierte Ausgabe

Wählen Sie ein Modell, senden Sie Dateien oder fordern Sie eine typisierte Antwort in [TypeScript](typescript/models.md) oder [Python](python/models.md) an.

## MCP und Autorisierung

Bieten Sie ausgewählte Tools an und überprüfen Sie Aufrufer in [TypeScript](typescript/mcp.md) oder [Python](python/mcp.md).

## Gespräch fortsetzen

[Wählen Sie die Gesprächsdauer](concepts/agent-loop.md#choose-a-conversation-lifetime) für eine einzelne Anfrage, einen vorhandenen App-Verlauf oder einen instanzübergreifenden Thread.

## Konzepte

- [Tools](concepts/tools.md) – Was darf der Aufrufer sehen und tun?
- [Agentenschleife](concepts/agent-loop.md) – Wie wird aus einer Frage ein Tool-Aufruf?
- [Freigabe](concepts/approval.md) – Welchen Bedingungen hat der Gast zugestimmt?
- [Wiederherstellung](concepts/recovery.md) – Wurde die Buchung trotz verlorener Antwort geändert?
