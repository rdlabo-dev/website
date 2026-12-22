---
title: "Agent Harness"
sourceRevision: a1e5bd76db11283ce10196e1fc01337f7a5114e2327fcb8ad68d9ee258368321
---

„Was würde ein Abendessen für vier kosten?“ und „Ändern Sie meine Buchung auf vier Personen“ können beide `{ "guests": 4 }` ergeben. Das Eingabeschema akzeptiert beides. Nur die zweite Anfrage verlangt eine Änderung.

Der Agent Harness ist der Teil von Agent Inside, der in einer Chatrunde über den Umgang mit einem Modellvorschlag entscheidet.

## Tool-Aufrufe prüfen

Vor dem vorgeschlagenen Tool-Aufruf validiert das SDK die Argumente und lässt einen Prüfer den Aufruf mit Anfrage und Gespräch abgleichen. Standardmäßig prüft dasselbe Modell ein zweites Mal. Nach einer Ablehnung kann es im verbleibenden Rundenbudget Argumente korrigieren oder weitere Belege sammeln. Der Prüfer kann eine identische Abfrage einmal neu bewerten. Wiederholt das Modell eine abgelehnte Änderung ohne neue Abfrage, fordert der Agent Harness es auf, die Anfrage zu klären oder zu erklären, was es nicht prüfen kann.

```mermaid
flowchart TD
    P["Proposed call"] --> R{"Does it fit the request?"}
    R -->|No| Retry["Retry or stop"]
    R -->|Yes| A{"Access allowed?"}
    A -->|No| Stop["Stop"]
    A -->|Read| Evidence["Return public data to the model"]
    A -->|Change| Offer["Show a preview and pause"]
```

Bei „Was würde ein Abendessen für vier kosten?“ sollte der Prüfer eine Buchungsänderung ablehnen und eine reine Preisvorschau akzeptieren. Beide verwenden dieselben Preisregeln.

## Antworten prüfen

Eine Schätzung belegt „Es würde 20.000 ¥ kosten.“ Sie belegt nicht „Ich habe Ihre Buchung geändert.“

Wenn Aktionen verfügbar sind, prüft der Agent Harness Antworten, die auf Schätzungen beruhen oder denen Tool-Belege fehlen, auf falsche Behauptungen über Änderungen in dieser Runde. Dabei bleiben die bei Generierung und Tool-Prüfung verwendeten App-Anweisungen und aktuellen Bildschirmdaten außen vor. Gewöhnliche reine Leseantworten überspringen diese Zusatzprüfung.

## Menschliche Freigabe

Ein Prüfer kann sich irren. Er kann weder Zugriff gewähren noch Schreibzugriffe freigeben. Die App zeigt dem Gast die Bedingungen, erfasst seine Entscheidung und prüft beim Speichern die freigegebene Revision. Der [Dienstbeleg](recovery.md#verify-the-receipt) dokumentiert, was geschehen ist.

## Ausführung

Die [Laufzeit](../../runtime/BOUNDARIES.md) trifft in beiden Sprachen dieselben Entscheidungen pro Runde. Jedes SDK verwaltet Modellaufrufe, Tools und Speicher. Externe MCP-Clients führen ihre eigenen Schleifen aus.

## Vor- und Nachteile

Eine zweite Meinung kostet Zeit und Token. Sie kann auch einen nützlichen Aufruf ablehnen. Eine Runde erlaubt bis zu fünf Generierungsanfragen. Generierung und Prüfung teilen ein [Tokenbudget](../guides/http.md#limits). Die [Benchmarks](benchmarks.md) stellen das Ergebnis der gesamten Aufgabe den dafür angefallenen Kosten gegenüber.
