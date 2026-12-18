---
title: Unterschiede zwischen den SDKs
sourceRevision: a0b37dc09aabbda312c7e97e3a6b82b976c0bf430bc8b2eb2a1efd5ab2136a85
---

Beide SDKs können freie Plätze prüfen und vor Schreibzugriffen eine Zustimmung verlangen. Wählen Sie passend zu App und Speicher.

| Aufgabe | TypeScript | Python |
| --- | --- | --- |
| Suche teilen | Lesezugriff aus Core wiederverwenden | Typisierten Lesezugriff mit dem Extra `mcp` verwenden |
| Verwandte Lesezugriffe prüfen | Core kann [Feldübersichten](typescript/tools.md#reviewing-related-reads) aus angebotenen Lesezugriffen ableiten | Die integrierte Prüfkomponente von Chat Completions verwendet dieselben Übersichten aus [typisierten Funktionen](python/tools.md#validate-a-read-result). |
| Zugriff begrenzen | Katalogrechte oder vom Host ausgewählte Tools verwenden und Ziel prüfen | Mit `enabled` und Anfragekontext arbeiten oder Funktionen mit `authorized_tools` auswählen |
| Über MCP schreiben | Für geschützte Aktionen die Hostfreigabe verbrauchen | [Versionierte Aktionen](python/mcp.md#offer-a-change) mit einem Vorgang und Journal des Hosts anbieten |
| Änderung simulieren | Katalogvorschau erlauben oder `previewOf(action)` registrieren | [Abgeleitete Vorschau](python/tools.md#preview-a-change) mit unabhängiger Berechtigungsprüfung anbieten |
| Freigabe und Wiederherstellung | Versionierte Ausführung, gesperrter Speicher und Geschäftsbelege | `contract_version`, stabile Vorgangs-ID und ursprüngliches Journal |
| Gespräch fortsetzen | Thread verwenden | Aus einem Snapshot oder einem für den jeweiligen Kontext abgegrenzten Speicher [einen Thread starten oder fortsetzen](python/conversations.md) |
| Antwort darstellen | Ausgabeschema übergeben | [Rückgabetyp](python/api.md#structured-answers) übergeben und `result.output` verwenden |
| Ergebnisse einschränken | `toModelOutput`, `paginate` | Mit `@read` [Felder auswählen und Ergebnisse in Seiten aufteilen](python/tools.md#select-public-fields) |
| Änderung entwerfen | `ToolKind.Proposal` | [Vorschläge registrieren](python/tools.md#draft-a-change) |
| Ausstehende Änderung abbrechen | Unterbrechung ablehnen | [Genau den ausstehenden Eintrag stornieren](python/confirmation.md#cancel-before-dispatch) |
| Daten für eine Ansicht bereitstellen | Anfrage und Antwort über Fetch | [JSON oder SSE mit Starlette](python/api.md#agenthandle) |
| MCP erweitern | Serveroptionen und Katalog | [Handler des offiziellen SDKs](python/mcp.md#resources-and-prompts) |

TypeScript verwendet Standard Schema und unterstützt die anwendungsspezifische Vorbereitung von Anfragen. Python akzeptiert [unterstützte Annotationen](python/tools.md#define-inputs) und überlässt das individuelle Parsen von HTTP-Anfragen dem Framework. Bei der Wiederherstellung eines Lesezugriffs in Python wird die Frage erneut gestellt. Dabei können sich Lesezugriffe und Inferenz wiederholen. Für die Wiederherstellung von Schreibzugriffen dient das Geschäftsjournal. Thread-Speicher und Cursor sind SDK-spezifisch.

Belassen Sie offene Vorgänge beim ursprünglichen SDK und Speicher. Kein SDK bietet Transaktionen über die Hostdatenbank und einen externen Dienst hinweg.

Beide SDKs prüfen den [gemeinsamen Vertrag](tool-contract.md) mit denselben [Freigabetestdaten](../test/fixtures/tool-contract/approval.v1.json). Speicheranforderungen finden Sie unter [TypeScript](typescript/confirmation.md) und [Python](python/confirmation.md).
