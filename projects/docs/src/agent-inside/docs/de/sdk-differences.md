---
title: Unterschiede zwischen den SDKs
sourceRevision: 772a078a2d0a4af11c9c4325bc7d19c971176b6945f082268c5bd7e5c26572a6
---

Die [TypeScript-API](typescript/reference.md) definiert gemeinsame Agenten- und Thread-Operationen. Die [Python-API](python/reference.md) verwendet `Agent(...)` für `createAgent(...)` und snake_case für Methoden wie `run_streamed`. Die API-Generierung prüft beide Methodensätze, `tool` und `ToolKind`.

Beide SDKs können freie Plätze prüfen und vor Schreibzugriffen eine Zustimmung verlangen. Wählen Sie passend zu App und Speicher.

| Aufgabe | TypeScript | Python |
| --- | --- | --- |
| Abfrage teilen | Core-Lesefunktion wiederverwenden | Typisierte Lesefunktion mit dem Extra `mcp` wiederverwenden. |
| Verwandte Abfragen prüfen | Core erstellt [Feldübersichten](typescript/tools.md#reviewing-related-reads) aus angebotenen Abfragen | Der integrierte Prüfer von Chat Completions nutzt dieselben Übersichten aus [typisierten Funktionen](python/tools.md#validate-a-read-result). |
| Relative Datumsangaben auflösen | Geschäftsdatum des Restaurants in den [Durchlaufanweisungen](typescript/tools.md#dates-in-portable-tools) übergeben. | Dieselben Angaben in den [Durchlaufanweisungen](python/tools.md#dates-in-portable-tools) übergeben. |
| Zugriff begrenzen | `enabled` am Tool mit vertrauenswürdigem Kontext setzen. | `enabled` am Tool mit vertrauenswürdigem Kontext setzen. |
| Über MCP schreiben | Hostfreigabe für geschützte Aktionen verbrauchen | [Versionierte Aktionen](python/mcp.md#offer-a-change) mit Hostvorgang und Journal anbieten. |
| Änderung prüfen | Nur `preview` für Chat übergeben. Unabhängige Schätzungen als Lesefunktionen registrieren. | [`preview`](python/tools.md#preview-a-change) für Chat übergeben. Unabhängige Schätzungen als Lesefunktionen registrieren. |
| Freigeben und wiederherstellen | Versionierte Ausführung, gesperrter Speicher und Geschäftsbelege | `contract_version`, stabile Vorgangs-ID und ursprüngliches Journal |
| Gespräch fortsetzen | Thread verwenden | Im abgegrenzten Speicher per ID [Thread starten oder fortsetzen](python/conversations.md). |
| Antwort anzeigen | Ausgabeschema übergeben | [Rückgabetyp](python/api.md#structured-answers) übergeben und `result.output` verwenden. |
| Ergebnisse begrenzen | `toModelOutput`, `paginate` | [Felder auswählen und paginieren](python/tools.md#select-public-fields) mit `@tool(kind=ToolKind.READ)`. |
| Änderung entwerfen | `ToolKind.Proposal` | [Vorschläge registrieren](python/tools.md#draft-a-change). |
| Offene Änderung abbrechen | Unterbrechung ablehnen | [Unterbrechung ablehnen](python/conversations.md#resume-an-action) mit `approved=False`. |
| Ansicht versorgen | Fetch-Anfrage und -Antwort | [JSON oder SSE mit Starlette](python/api.md#agenthandle). |
| MCP erweitern | Serveroptionen und Katalog | [Handler des offiziellen SDKs](python/mcp.md#resources-and-prompts). |

TypeScript verwendet Standard Schema und unterstützt die anwendungsspezifische Vorbereitung von Anfragen. Python akzeptiert [unterstützte Annotationen](python/tools.md#define-inputs) und überlässt das individuelle Parsen von HTTP-Anfragen dem Framework. Bei der Wiederherstellung eines Lesezugriffs in Python wird die Frage erneut gestellt. Dabei können sich Lesezugriffe und Inferenz wiederholen. Für die Wiederherstellung von Schreibzugriffen dient das Geschäftsjournal. Thread-Speicher und Cursor sind SDK-spezifisch.

Belassen Sie offene Vorgänge beim ursprünglichen SDK und Speicher. Kein SDK bietet Transaktionen über die Hostdatenbank und einen externen Dienst hinweg.

Beide SDKs prüfen den [gemeinsamen Vertrag](tool-contract.md) mit denselben [Freigabetestdaten](../test/fixtures/tool-contract/approval.v1.json). Speicheranforderungen finden Sie unter [TypeScript](typescript/confirmation.md) und [Python](python/confirmation.md).
