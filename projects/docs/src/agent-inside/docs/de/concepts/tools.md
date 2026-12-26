---
title: "Ein Tool, drei Einsatzmöglichkeiten"
sourceRevision: 01f5f567163a18010a7f12fe48b0a9d1d87a6c5d47e1c4c1cbeb55dc3cc3b780
---

Ihr Buchungsdienst prüft Öffnungszeiten, Gästezahl und vorhandene Buchungen, um freie Tische zu finden. Wie können Chat und MCP dieselben Regeln nutzen?

## Was Sie gemeinsam nutzen können

Legen Sie fest, was das Tool `tables` abfragt, welche Gästezahlen es akzeptiert und was es zurückgibt. Für vier Personen sucht der Buchungsdienst unabhängig vom Aufrufer nach denselben Regeln vier Plätze.

## Wer übergibt die Argumente?

```mermaid
flowchart TD
    UI["App code"] -->|Direct call| T["tables"]
    Chat["Chat model"] -->|Proposed call| H["Agent harness"]
    H -->|Reviewed call| T
    Client["MCP client"] -->|Tool call| S["MCP server"]
    S --> T
    T --> V["Booking service"]
```

| Aufrufer | Übergabe von `guests` | Zeitpunkt der Abfrage |
| --- | --- | --- |
| App | Der Code übergibt die Gästezahl aus einem Formular | Beim Aufruf von `tables` im Code |
| In-App-Chat | Das Modell entnimmt „Haben Sie heute Abend Platz für vier?“ den Wert `4` | Wenn [Agent Harness](agent-loop.md) den vorgeschlagenen Aufruf akzeptiert |
| MCP | Der Client sendet `{"guests": 4}` | Wenn der Server einen autorisierten Toolaufruf erhält |

## Wenn ein Tool Änderungen vornimmt

Angenommen, eine Änderung von zwei auf vier Gäste erhöht den Gesamtpreis von 100 auf 200 $. Jede Oberfläche kann mit derselben Logik den neuen Preis berechnen und die Buchung zu den freigegebenen Bedingungen aktualisieren.

Ein Formular kann den Vorschlag auf einem Bestätigungsbildschirm zeigen, der Chat im Gespräch. Bei MCP fragt der Host nach. Legen Sie die Freigabepflicht einmal am Tool fest. Die Buchung bleibt in jeder Oberfläche bis zur Entscheidung des Nutzers unverändert.

## Aufgaben der App

Bei persönlichen Buchungen identifiziert die App den Aufrufer und prüft den Zugriff auf die gewünschte Buchung. Das Tool legt die Rückgabefelder fest. Die App betreibt und [schützt](../README.md#mcp) auch den MCP-Endpunkt.

- [TypeScript-Tools](../typescript/tools.md)
- [Python-Tools](../python/tools.md)
