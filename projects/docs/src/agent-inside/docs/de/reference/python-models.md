---
title: "Modell-API-Referenz (Python)"
sourceRevision: 997297cad9ab68166e3967da1a7654dbfe1f17a5f98f67250b987864f9f18b86
---

## Zulässige Werte für `model`

Beginnen Sie mit einem [Sprachmodell](python-model-providers.md) in `Agent()`. Ein einzelnes Modell bearbeitet jede Anfrage ohne zusätzlichen Aufruf zur Klassifizierung. Lassen Sie `router` bei dieser Konfiguration weg.

| Argument | Zulässige Werte |
| --- | --- |
| `model` | Übergeben Sie ein Objekt mit einer Methode `generate`. Übergeben Sie für das [Routing](#route-questions-by-difficulty) ein Dictionary mit je einem Modell für `routine`, `reasoning` und `advanced`. |
| `router` | Optional und nur bei drei Stufen verfügbar. Übergeben Sie ein Sprachmodell, das jede neue Frage klassifiziert. Der Standardwert ist `routine`. |

## Fragen nach Schwierigkeit weiterleiten

| Stufe | Beispielanfrage |
| --- | --- |
| `routine` | „Wann öffnet das Restaurant?“ |
| `reasoning` | „Welches Menü ist für sechs Personen einschließlich Bedienung günstiger?“ |
| `advanced` | „Plane drei Abendessen für sechs Gäste mit einem Budget von 300 Dollar. Berücksichtige Allergien und Öffnungszeiten.“ |

Das [Routing-Beispiel](../python/agent.md#route-questions-by-difficulty) zeigt die Einrichtung des Anbieters und eine Abfrage mit mehreren Tools.

### So wählt das SDK ein Modell aus

1. Der Router erhält die aktuelle Frage und Anweisungen zur Klassifizierung. Das SDK lässt frühere Nachrichten, App-Anweisungen, Tools, Anhänge und Bildschirmdaten weg. Bei einer Folgefrage wie „Und morgen?“ kann daher der Kontext für die Klassifizierung fehlen.
2. Der Router gibt eine Stufe und einen Konfidenzwert zurück. Ist die Klassifizierung ungültig oder liegt die Konfidenz bei der Wahl von `routine` unter 80 %, greift das SDK auf `reasoning` zurück.
3. Das ausgewählte Modell erhält den [autorisierten Kontext](context.md), schlägt Toolaufrufe vor und schreibt die Antwort. Nach einer erfolgreichen Abfrage bleibt die Stufe gleich. Bei einer Korrektur kann das SDK um eine Stufe aufsteigen, höchstens bis `advanced`.

Die Klassifizierung erfordert eine zusätzliche Anfrage pro Frage, auch bei Folgefragen in einem gespeicherten Thread. Sie zählt zum [Tokenbudget](../python/agent.md#set-a-token-budget). Bei Freigaben, Ablehnungen und Wiederherstellungen entfällt die Klassifizierung. Auch mit einem separaten Router übernimmt das Modell der Stufe `routine` die Komprimierung des Gesprächs.

## Umstieg von der Prüfung durch ein Modell

Entfernen Sie das Argument `reviewer` und alle Aufrufe von `decision()` oder `decision_model()`. Eigene Modelle benötigen nur [`generate`](python-model-providers.md#implement-generate). Das SDK ruft die Methode `review()` eines eigenen Modells nicht mehr auf, selbst wenn dieses zuvor standardmäßig Vorschläge und Aussagen über abgeschlossene Vorgänge geprüft hat. Verwenden Sie `router` nur zur Auswahl einer Stufe vor der Generierung.

Entfernen Sie die Handler für die Fortschrittsphase `review`, für `tool.review`, `answer.review` und `verdict`.

Prüfen Sie jeden Aufruf mit `preview=False`. Diese Änderungen erfolgen ohne zweite Modellprüfung oder menschliche Bestätigung. Behalten Sie die sofortige Ausführung nur für Aktionen bei, die der Host unter diesen Bedingungen sicher autorisieren kann.

Die Eingabevalidierung kann sechs Gäste akzeptieren, obwohl der Nutzer vier angegeben hat. Zeigen Sie bei der [Freigabe](../python/approval.md#request-approval-in-chat) genau an, was geändert werden soll und zu welchen Bedingungen. Prüfen Sie bei der Ausführung erneut die Berechtigungen und Geschäftsregeln und bestätigen Sie die Änderung anhand des Dienstbelegs.
