---
title: "Modell-API-Referenz (TypeScript)"
sourceRevision: 8dfce31d2a931f1f1b81efec050641e297ca2d49eb8f06048fdd01976bace070
---

## Zulässige Werte für `model`

Beginnen Sie mit einem [Sprachmodell](typescript-model-providers.md) in `createAgent()`. Ein einzelnes Modell bearbeitet jede Anfrage ohne zusätzlichen Aufruf zur Klassifizierung. Lassen Sie `router` bei dieser Konfiguration weg.

| Eigenschaft | Zulässige Werte |
| --- | --- |
| `model` | Übergeben Sie ein `LanguageModelV4` aus `@ai-sdk/provider` oder eine Implementierung von `Pick<LanguageModelV4, 'doGenerate'>`. Übergeben Sie für das [Routing](#route-questions-by-difficulty) ein Objekt mit je einem Modell für `routine`, `reasoning` und `advanced`. |
| `router` | Optional und nur bei drei Stufen verfügbar. Übergeben Sie ein Sprachmodell, das jede neue Frage klassifiziert. Der Standardwert ist `routine`. |

Beim Streaming verwendet das SDK `doStream`, wenn das Modell diese Methode implementiert. Ein Modell, das nur gepufferte Antworten unterstützt, sollte nur `doGenerate` bereitstellen. Schlägt eine Streaming-Anfrage fehl, endet die Runde ohne eine zweite Anfrage.

## Fragen nach Schwierigkeit weiterleiten

| Stufe | Beispielanfrage |
| --- | --- |
| `routine` | „Wann öffnet das Restaurant?“ |
| `reasoning` | „Welches Menü ist für sechs Personen einschließlich Bedienung günstiger?“ |
| `advanced` | „Plane drei Abendessen für sechs Gäste mit einem Budget von 300 Dollar. Berücksichtige Allergien und Öffnungszeiten.“ |

Das [Routing-Beispiel](../typescript/agent.md#route-questions-by-difficulty) zeigt die Einrichtung des Anbieters und eine Abfrage mit mehreren Tools.

### So wählt das SDK ein Modell aus

1. Der Router erhält die aktuelle Frage und Anweisungen zur Klassifizierung. Das SDK lässt frühere Nachrichten, App-Anweisungen, Tools, Anhänge und Bildschirmdaten weg. Bei einer Folgefrage wie „Und morgen?“ kann daher der Kontext für die Klassifizierung fehlen.
2. Der Router gibt eine Stufe und einen Konfidenzwert zurück. Ist die Klassifizierung ungültig oder liegt die Konfidenz bei der Wahl von `routine` unter 80 %, greift das SDK auf `reasoning` zurück.
3. Das ausgewählte Modell erhält den [autorisierten Kontext](context.md), schlägt Toolaufrufe vor und schreibt die Antwort. Nach einer erfolgreichen Abfrage bleibt die Stufe gleich. Bei einer Korrektur kann das SDK um eine Stufe aufsteigen, höchstens bis `advanced`.

Die Klassifizierung erfordert eine zusätzliche Anfrage pro Frage, auch bei Folgefragen in einem gespeicherten Thread. Sie zählt zum [Tokenbudget](../typescript/agent.md#set-a-token-budget). Bei Freigaben, Ablehnungen und Wiederherstellungen entfällt die Klassifizierung. Auch mit einem separaten Router übernimmt das Modell der Stufe `routine` die Komprimierung des Gesprächs.

## Umstieg von der Prüfung durch ein Modell

Entfernen Sie `reviewer` aus den Agentenoptionen und dem Modell. Wenn Sie Routing verwenden, ersetzen Sie Entscheidungsadapter durch [Sprachmodellanbieter](typescript-model-providers.md). Verwenden Sie `router` nur zur Auswahl einer Stufe vor der Generierung. Das SDK bittet kein zweites Modell mehr, vorgeschlagene Aufrufe oder Aussagen über abgeschlossene Vorgänge zu prüfen.

Die ausschließlich für Entscheidungen vorgesehenen Importe `@agent-inside/core/openrouter` und `@agent-inside/core/vercel`, die Hilfsfunktion `workersJev` und der Typ `DecisionProvider` wurden entfernt. `workersProvider` generiert weiterhin Antworten. Entfernen Sie die Handler für die Fortschrittsphase `review`, für `tool.review`, `answer.review` und `verdict`.

Prüfen Sie jeden Aufruf mit `preview: false`. Diese Änderungen erfolgen ohne zweite Modellprüfung oder menschliche Bestätigung. Behalten Sie die sofortige Ausführung nur für Aktionen bei, die der Host unter diesen Bedingungen sicher autorisieren kann.

Die Eingabevalidierung kann sechs Gäste akzeptieren, obwohl der Nutzer vier angegeben hat. Zeigen Sie bei der [Freigabe](../typescript/approval.md#request-approval-in-chat) genau an, was geändert werden soll und zu welchen Bedingungen. Prüfen Sie bei der Ausführung erneut die Berechtigungen und Geschäftsregeln und bestätigen Sie die Änderung anhand des Dienstbelegs.
