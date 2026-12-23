---
title: "Agent Harness"
sourceRevision: a19b796bc872e0ad505659f0a17412e756279a8d1f13fd6e033c374488bc80f5
---

„Was würde ein Abendessen für vier kosten?“ und „Ändern Sie meine Buchung auf vier Personen“ können beide `{ "guests": 4 }` ergeben. Das Eingabeschema akzeptiert beides. Nur die zweite Anfrage verlangt eine Änderung.

<a id="execution"></a>

Der Harness entscheidet, wie ein Modellvorschlag behandelt wird. Beide SDKs verwenden dieselbe [Rust-Laufzeit](../../runtime/BOUNDARIES.md) für Entscheidungen innerhalb einer Runde und übernehmen Modellaufrufe, Tools und Speicherung in der jeweiligen Hostsprache. MCP-Clients führen eigene Schleifen aus.

## Tool-Aufrufe prüfen

Bevor ein vorgeschlagenes Tool ausgeführt wird, validiert das SDK die Argumente und lässt einen Prüfer den Aufruf mit der Anfrage und dem Gespräch abgleichen. Standardmäßig prüft dasselbe Modell den Aufruf erneut. Bei einer Abfrage ohne übergebene Argumente prüft der Prüfer Quelle und Umfang. Wenn der Platz reicht, kann er die Beschreibungen anderer autorisierter Lesevorgänge vergleichen. Nach einer Ablehnung kann das Modell die Argumente korrigieren oder weitere Belege sammeln, solange das Budget der Runde reicht. Der Prüfer darf einen identischen Lesevorgang einmal erneut beurteilen. Wiederholt das Modell eine abgelehnte Änderung ohne neuen Lesevorgang, fordert der Harness es auf, die Anfrage zu klären oder zu erläutern, was sich nicht überprüfen lässt.

```mermaid
flowchart TD
    P["Proposed call"] --> R{"Does it fit the request?"}
    R -->|No| Retry["Retry or stop"]
    R -->|Yes| A{"Access allowed?"}
    A -->|No| Stop["Stop"]
    A -->|Read| Evidence["Return public data to the model"]
    A -->|Change| Offer["Show a preview and pause"]
```

Bei „Was kostet ein Abendessen für vier?“ sollte die Prüfinstanz eine Buchungsänderung ablehnen und eine Preisabfrage zulassen. Für beide gelten dieselben Preisregeln.

## Antworten prüfen

Eine Schätzung belegt „Es würde 20.000 ¥ kosten.“ Sie belegt nicht „Ich habe Ihre Buchung geändert.“

Sind Aktionen verfügbar, prüft der Harness Antworten ohne Belege aus Toolaufrufen auf falsche Behauptungen über Änderungen im aktuellen Durchgang. Dabei entfallen die bei Generierung und Toolprüfung verwendeten App-Anweisungen und aktuellen Bildschirmdaten. Antworten auf Basis von Lesezugriffen, auch Preisschätzungen, überspringen diese Zusatzprüfung. Zeigen Sie eine Änderung nur anhand des Aktionsbelegs als gespeichert an. Die Antwortprüfung kann kein Ausgabeformat erzwingen. Verwenden Sie für [strukturierte Antworten](../README.md#models-and-structured-output) ein Schema.

## Menschliche Freigabe

Ein Prüfer kann sich irren. Er kann weder Zugriff gewähren noch Schreibvorgänge freigeben. Bei einem Änderungsvorschlag speichert der Harness eine Vorschau und pausiert. Ihre App übermittelt die Entscheidung des Gastes mit der Aktions-ID der aktuellen, noch gültigen Vorschau. Während der Bestätigung läuft kein Modell.

```mermaid
flowchart TD
    Offer[Show the saved preview] --> Decision{Guest decision}
    Decision -->|Decline| Decline[Record the refusal]
    Decision -->|Approve| Check[Recheck access and expiry, then compare previews]
    Check -->|Access lost or expired| Stop[Stop without writing]
    Check -->|Terms changed| New[Save a new preview and action ID]
    New --> Offer
    Check -->|Same terms| Claim[Claim the action before writing]
    Claim -->|Expired after claim| Skip[Record that no change was made]
    Claim -->|Still valid| Write[App checks access and revision at commit]
    Write -->|Version conflict| Skip
    Write -->|Success| Receipt[Save the receipt]
    Write -->|Outcome unknown| Hold[Keep the claim pending]
```

Die App prüft beim Speichern die freigegebene Revision. Der [Dienstbeleg](../guides/recovery.md#verify-the-receipt) dokumentiert, was geschehen ist.

## Schrittbegrenzung und Wiederholungsversuche

Im letzten Schritt kann das Modell antworten oder eine Änderung vorschlagen, aber keine weitere Abfrage anfordern. Besteht eine strukturierte Antwort die Validierung nicht und bleibt noch ein Schritt, versucht es der Harness einmal ohne Tools erneut. Scheitert die überarbeitete Antwort an der Validierung oder Prüfung, endet die Runde.

## Vor- und Nachteile

Eine zweite Meinung kostet Zeit und Token. Sie kann auch einen nützlichen Aufruf ablehnen. Eine Runde erlaubt bis zu fünf Generierungsanfragen. Generierung und Prüfung teilen ein [Tokenbudget](../guides/http.md#limits). Die [Benchmarks](benchmarks.md) stellen das Ergebnis der gesamten Aufgabe den dafür angefallenen Kosten gegenüber.
