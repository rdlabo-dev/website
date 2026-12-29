---
title: "Agent Harness"
sourceRevision: 2f77832549197153307608fdee2ecdb8b93d5bfde17041cb6fc56cb3c38e7410
---

„Was würde es für vier kosten?“ und „Ändern Sie meine Buchung auf vier Gäste“ können beide die Eingabe `{ "guests": 4 }` ergeben. Beide bestehen die Schemaprüfung. Nur die zweite Anfrage verlangt eine Änderung.

## Ein Modell auswählen

Beginnen Sie mit einem Modell. Für unterschiedlich schwierige Anfragen können Sie drei Modellstufen einrichten und optional ein leichtgewichtiges Modell als Router wählen. Der Router erhält die aktuelle Frage einmal. Das ausgewählte Modell nutzt dann die autorisierten Tools und den Gesprächsverlauf, um zu antworten. Siehe die Beispiele für [TypeScript](../typescript/agent.md#route-questions-by-difficulty) und [Python](../python/agent.md#route-questions-by-difficulty).

## Einen Toolaufruf prüfen

Stellen Sie für Preisfragen eine Abfrage bereit, die den Gesamtpreis berechnet, ohne die Buchung zu ändern. Das SDK prüft die Verfügbarkeit des Tools und validiert die Argumente. Einen ungültigen Vorschlag kann es zur Korrektur an das Modell zurückgeben. Auch eine zulässige Gästezahl kann falsch sein, und selbst eine gültige Änderung kann am Wunsch des Nutzers vorbeigehen.

Bei der Bitte „Ändern Sie meine Buchung nur dann auf vier Personen, wenn wir unseren Tisch am Fenster behalten können“ fordert das SDK das Modell auf, zu prüfen, ob derselbe Tisch für vier Personen verfügbar ist. Kann das Modell dies nicht bestätigen, sollte es den Grund erläutern und auf den Änderungsvorschlag verzichten. Ihr Buchungsdienst muss diese Bedingung vor dem Speichern erneut prüfen.

## Freigabe des Nutzers einholen

Zeigen Sie bei „Ändern Sie meine Buchung auf vier Gäste“ die Buchung, die Gästezahl und den neuen Preis an. Ist eine Freigabe erforderlich, speichert der Agent Harness den Vorschlag und wartet auf die Entscheidung des Nutzers.

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

Steigt der Gesamtpreis während des Lesens von 200 auf 220 $, fragt Agent Harness trotz unveränderter Gästezahl erneut nach. Zum Speichern der freigegebenen Änderung ist kein weiterer Modellaufruf nötig.

## Das Ergebnis prüfen

Ein Angebot belegt die Antwort „Der Gesamtpreis beträgt 200 $“. Daraus folgt noch keine Buchungsänderung. Beim Speichern prüft der Fachdienst erneut, wem die Buchung gehört, welche Berechtigungen vorliegen und ob Plätze verfügbar sind. Zeigen Sie zur Bestätigung der Änderung den [Beleg des Dienstes](../reference/errors.md#when-the-outcome-is-unknown) an.

Die [Benchmarks](benchmarks.md) messen den Aufgabenerfolg, die benötigte Zeit und den Tokenverbrauch.
