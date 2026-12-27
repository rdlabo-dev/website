---
title: "Eine Buchungsänderung offline testen"
sourceRevision: d289462a74d17096cba6d8b9638069bdb68e2f537df9f024f767b0ec75549b6f
---

Führt ein zweiter Klick auf **Freigeben** zu einer zweiten Buchung? Testen Sie das mit dem echten Agenten, einer lokalen Buchungsliste und einem Modell, das immer vier Plätze vorschlägt. Nur die App kann einen Schreibvorgang freigeben.

## Beispiel ausführen

Kopieren Sie die Datei für Ihre Sprache in ein Projekt, in dem das SDK installiert ist. Die Beispiele benötigen zur Laufzeit weder einen API-Schlüssel noch Netzwerkzugriff.

| Beispiel | Voraussetzungen | Ausführung |
| --- | --- | --- |
| [TypeScript](../examples/typescript/testing.mts) | Node.js 24, `@agent-inside/core`, `ai` 7 und `zod` 4 | `node testing.mts` |
| [Python](../examples/python/testing.py) | Python 3.12 oder neuer und `agent-inside` | `python testing.py` |

Beide Beispiele geben nach erfolgreichen Prüfungen `One booking for four` aus. Bei jedem Lauf wird ein neuer Gesprächsspeicher im Arbeitsspeicher angelegt. Verwenden Sie für die Wiederherstellung im Produktivbetrieb einen auf den angemeldeten Nutzer und die jeweilige Ressource beschränkten Speicher für [TypeScript](reference/typescript-storage.md) oder [Python](reference/python-storage.md).

## Was Sie prüfen sollten

1. Ein Budget von null Tokens stoppt die Runde vor der Generierung. Mit dem Standardbudget schlägt das Modell eine Reservierung vor und meldet die im Test vorgegebenen sieben Tokens. Die Wiederherstellung des offenen Angebots über die vorab vergebene Thread-ID erfordert keinen Modellaufruf. Ein Entzug der Zugriffsrechte verhindert die Freigabe. Es liegt noch keine Buchung vor.
2. Der Preis pro Gast steigt von 20 auf 25. Bei der Freigabe des alten Angebots erhalten Sie eine neue Aktions-ID und einen Gesamtpreis von 100. Es liegt weiterhin keine Buchung vor.
3. Lehnen Sie das überarbeitete Angebot ab, bleibt die Liste leer.
4. Eine neue Anfrage wird zweimal mit derselben Aktions-ID freigegeben. Beide Aufrufe melden dasselbe Ergebnis. Die Liste enthält genau eine Buchung für vier Personen.

Ersetzen Sie `reserve` durch Ihr eigenes Tool. Verbinden Sie den zugehörigen Dienst mit einer Testdatenbank und prüfen Sie nach jeder Entscheidung die gespeicherten Datensätze oder die Belege des Dienstes. Durchlaufen Sie dabei auch die Zugriffskontrolle, Eingabevalidierung, Vorschau und Speicherung. Im Beispiel stellt die App den Zugriff wieder her, bevor sie den aktualisierten Preis prüft.

## Modell anpassen

Das TypeScript-Beispiel verwendet `MockLanguageModelV4` aus `ai/test`. Die Methode `doGenerate` liefert einen Toolaufruf. In Python ist [`generate`](reference/python-model-providers.md) direkt implementiert. Ein Modell mit vorgegebenen Antworten testet das Verhalten Ihrer App und des SDK. Ob ein echtes Modell das richtige Tool auswählen würde, lässt sich damit nicht feststellen.

| Szenario | Änderung | Erwartetes Ergebnis |
| --- | --- | --- |
| Verfügbarkeit abfragen | Eine Abfrage vorschlagen und dann anhand der zurückgegebenen Zeiten antworten. | Prüfen Sie die Gästezahl. Die Modellanfrage darf keine privaten Felder enthalten. |
| Ungültige Modellausgabe | Die erforderliche Gästezahl weglassen. | Beim Dienst kommt kein Schreibvorgang an. |
| Abbruch wegen des Budgets | Setzen Sie `tokenBudget` oder `token_budget` auf null. | Der Lauf endet mit `token_budget`, bevor eine Modellanfrage oder eine Buchung erfolgt. |
| Unterbrochener Stream | Den Stream vor der Freigabe schließen, während das Modell wartet. | Es gibt keine Buchung. Wurde ein Schreibvorgang bereits reserviert, stellen Sie vor einem erneuten Versuch das Ergebnis wieder her. |

Das Repository enthält Offline-Tests für beide installierten SDKs. Führen Sie nach der [Einrichtung](../CONTRIBUTING.md) `npm run test:packages` aus, um die Beispiele und die folgenden Fälle zu testen. Die Paketinstallation erfordert Netzwerkzugriff.

| Szenario | TypeScript | Python |
| --- | --- | --- |
| Abfrage über App, Chat und MCP | [lookup.mjs](../test/lookup.mjs) | [lookup.py](../test/lookup.py) |
| Gespräch fortsetzen | [thread.mjs](../test/thread.mjs) | [thread.py](../test/thread.py) |
| [Fehlerhaft formatierte Modellausgabe](../test/cases.json) | [agent.mjs](../test/agent.mjs) | [agent.py](../test/agent.py) |
| Unterbrochene Generierung | [stream.mjs](../test/stream.mjs) | [stream.py](../test/stream.py) |

Beginnen Sie für eine einzelne Funktion mit den kleineren Tests für [TypeScript](typescript/tools.md#test-a-tool) oder [Python](python/tools.md#test-a-tool).
