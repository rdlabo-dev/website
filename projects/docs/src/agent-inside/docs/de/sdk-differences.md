---
title: Unterschiede zwischen den SDKs
sourceRevision: 88660f3877779d421436ac0c1a293e9202957cf64b5ce805ac515e089a85e2e4
---

Beide SDKs können freie Plätze prüfen und vor Schreibzugriffen eine Zustimmung verlangen. Wählen Sie passend zu App und Speicher.

| Aufgabe | TypeScript | Python |
| --- | --- | --- |
| Suche teilen | Lesezugriff aus Core wiederverwenden | Typisierten Lesezugriff mit dem Extra `mcp` verwenden |
| Verwandte Lesezugriffe prüfen | Core kann [Feldübersichten](typescript/tools.md#reviewing-related-reads) aus angebotenen Lesezugriffen ableiten | Quelle im Docstring beschreiben. Python erstellt diese Übersichten nicht |
| Zugriff begrenzen | Katalogrechte oder vom Host ausgewählte Tools verwenden und Ziel prüfen | `authorized_tools` nutzen oder Lesezugriffe im Host wählen. Dienste an den Aufrufer binden |
| Über MCP schreiben | Für geschützte Aktionen die Hostfreigabe verbrauchen | In der App schreiben. MCP erlaubt nur Lesen |
| Änderung simulieren | Katalogvorschau erlauben oder `previewOf(action)` registrieren | Autorisierte Suche ohne Nebenwirkungen explizit anbieten. Journalvorschauen unterstützen die Freigabe |
| Freigabe und Wiederherstellung | Versionierte Ausführung, gesperrter Speicher und Geschäftsbelege | `contract_version`, stabile Vorgangs-ID und ursprüngliches Journal |
| Gespräch fortsetzen | Thread verwenden | Bisherige Gesprächsrunden übergeben |

Belassen Sie offene Vorgänge beim ursprünglichen SDK und Speicher. Kein SDK bietet Transaktionen über die Hostdatenbank und einen externen Dienst hinweg.

Beide SDKs prüfen den [gemeinsamen Vertrag](tool-contract.md) mit denselben [Freigabetestdaten](../test/fixtures/tool-contract/approval.v1.json). Speicheranforderungen finden Sie unter [TypeScript](typescript/confirmation.md) und [Python](python/confirmation.md).
