---
title: "Agentenschleife"
sourceRevision: 56ef7843cb8953823e61cf89b48c79d9966f0043ea36e29d1718e445f1c3ecaf
---

Bei „Was würde es für vier Gäste kosten?“ liefert die App den aktuellen Gastkontext. Das Modell sieht autorisierte Tools und die von der App freigegebenen öffentlichen Fakten.

1. Das Modell kann antworten, fehlende Angaben erfragen oder einen Tool-Aufruf vorschlagen.
2. Das SDK validiert die Argumente und fordert eine Prüfung anhand von Anfrage und Gespräch an. Abgelehnte Aufrufe lassen sich innerhalb des Rundenbudgets korrigieren.
3. Eine Abfrage ergänzt die Belege für den nächsten Schritt um ihr öffentliches Ergebnis. Änderungen warten auf [Freigabe](approval.md).
4. Das SDK liefert die endgültige Antwort oder einen Abbruchgrund. Eine abgeschlossene Runde allein belegt keinen erfolgreichen Schreibzugriff.

Sind Aktionen verfügbar, werden Antworten auf Basis von Schätzungen oder ohne Tool-Belege zusätzlich geprüft. Normale reine Leseantworten überspringen diese Prüfung. Verwenden Sie zur Bestätigung den [Dienstbeleg](recovery.md).

## Gesprächsdauer wählen

| Ziel | Einstiegspunkt | Gespeicherte Daten |
| --- | --- | --- |
| Einmal mit Lesetools fragen | `agent.run(question)` | Kein Thread, selbst mit konfiguriertem Speicher |
| App-Verlauf für eine Abfrage nutzen | Autorisierte Frage-Antwort-Paare als `prior` an `agent.run()` übergeben | Die App verwaltet den Verlauf |
| Weiterreden | Dasselbe Thread-Objekt erneut verwenden und `thread.run(question)` aufrufen | Gespräch im Arbeitsspeicher oder im konfigurierten Speicher |
| Chat über HTTP anbieten | `agent.handle(...)` | Bei konfiguriertem Speicher ein Gespräch |
| [Bearbeitetes Formular](approval.md) vorschlagen | Aktionsnamen und Eingaben ohne Modell senden | Neuer Thread für den Vorschlag |

Ein Agent mit Änderungstools benötigt Speicher und eine Vertragsversion. Selbst eine Frage über seine Methode `agent.run()` startet einen neuen Thread, damit Freigabe und Wiederherstellung nach einem Neustart möglich bleiben.

Können Anfragen verschiedene Instanzen erreichen, verwenden Sie einen gemeinsamen, auf authentifizierten Eigentümer und Ressource beschränkten Speicher. Erstellen Sie autorisierte Tools und Kontext pro Anfrage neu. Eine Thread-ID allein gewährt keinen Zugriff. Senden Sie bei HTTP das zurückgegebene `threadId` mit der nächsten Frage. Öffnen Sie den Thread in TypeScript mit `agent.thread({ id })` erneut. In Python verwenden Sie `agent.thread(id=id)`.

Ein Thread setzt an einem gespeicherten Stand fort. Aktueller Dialog und offene Entscheidungen können Neustarts überstehen. Laufende Modellaufrufe lassen sich nicht mittendrin fortsetzen. Das [Beispiel mit NestJS und PostgreSQL](../../examples/typescript/serverless-nestjs/README.md#continue-on-another-instance) verarbeitet Folgefragen in getrennten Prozessen ohne Sitzungsbindung.

Pro Runde sind bis zu fünf Generierungsanfragen möglich. Generierung und Prüfung teilen das Tokenbudget. Siehe [Paginierung und Gesprächsgrenzen](../../BUILD.md#paging-and-conversation-limits). MCP-Clients führen ihre eigene Schleife aus.

[Entwicklerleitfaden](../README.md)
