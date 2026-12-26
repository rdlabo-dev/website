---
title: "Modell-API-Referenz (TypeScript)"
sourceRevision: 9dc2214d11ac9e21215bb297338143c23e4f77cca831efbe34af701f5c5d9abf
---

## Zulässige Werte für `model`

Übergeben Sie das vom Anbieter zurückgegebene Modell als `model` an `createAgent()`. In `openai('gpt-4.1')` nimmt etwa die Funktion `openai()` einen Modellnamen entgegen. Der Agent ruft `doGenerate()` auf dem zurückgegebenen Objekt auf.

| Eigenschaft | Zulässige Typen |
| --- | --- |
| `model` | Ein `LanguageModelV4` aus `@ai-sdk/provider` oder eine Implementierung von `Pick<LanguageModelV4, 'doGenerate'>`. Beide können `reviewer?: DecisionProvider` enthalten. Weisen Sie für das [Routing](#route-questions-by-difficulty) jedem Schlüssel in `{ routine, reasoning, advanced }` ein Modell zu. |
| `reviewer` | Ein Sprachmodell, ein `Experimental_DecisionModelV4` des AI SDK oder eine Funktion vom Typ [`DecisionProvider`](typescript-model-providers.md#custom-decision-providers) aus `@agent-inside/core`. |

- [Modellanbieter und unterstützte Funktionen](typescript-model-providers.md)
- [Dateien und typisierte Antworten](../typescript/agent.md#attach-images-and-pdfs)
- [Anfragekontext](context.md)

## Fragen nach Schwierigkeit weiterleiten

Setzen Sie `model` auf ein Objekt mit allen drei Modellen `{ routine, reasoning, advanced }`. Jeder Wert erlaubt [dieselben Typen wie ein einzelnes Modell](#what-model-accepts).

| Stufe | Zweck |
| --- | --- |
| `routine` | Klassifizierung und einfache Abfragen |
| `reasoning` | Entscheidungen anhand mehrerer Ergebnisse |
| `advanced` | Planung unter mehreren Bedingungen |

### So wählt das SDK ein Modell aus

Sind alle drei Stufen konfiguriert, ruft das SDK für jede neue Frage zusätzlich `routine` auf. Das kostet Zeit und verbraucht Token aus dem Budget. Die Klassifizierung berücksichtigt nur den Fragetext und kann daher Details in früheren Nachrichten, Dateien, Tools oder App-Anweisungen übersehen.

Liefert der Klassifikator ein ungültiges Ergebnis oder wählt er `routine` mit weniger als 80 % Konfidenz, verwendet das SDK `reasoning`.

Das gewählte Modell schlägt Aufrufe vor und formuliert die Antwort. Nach erfolgreicher Abfrage bleibt es beim selben Modell. Erfordert ein Vorschlag eine Korrektur, steigt der nächste Versuch um eine Stufe bis maximal `advanced`. Jede neue Frage startet die Auswahl neu, auch im selben Thread. Freigabe, Ablehnung und Wiederherstellung überspringen die Klassifizierung.

## Prüfer auswählen

### Reihenfolge bei der Prüferauswahl

Bei drei Stufen bezeichnet `model` in der folgenden Liste `routine`. Dieses Modell komprimiert auch den Verlauf. Bei einem Stufenwechsel innerhalb einer Runde bleibt der Prüfer derselbe.

1. Ein explizit an den Agenten übergebener Wert für `reviewer` hat bei `createAgent` Vorrang.
2. Andernfalls verwendet das SDK `model.reviewer`, sofern der Anbieter wie `workersProvider` einen solchen bereitstellt.
3. Andernfalls prüft `model` die eigenen Vorschläge.

Das SDK wählt den Prüfer beim Erstellen des Agenten aus. Liefert der Prüfer kein gültiges Urteil, beendet das SDK die Runde ohne Prüferwechsel.

### `reviewer` überschreiben

Lassen Sie `reviewer` für die Standardeinstellung weg. Wählen Sie zum Überschreiben eine der folgenden Optionen.

| Prüfoption | Wert von `reviewer` | Bewertung eines Vorschlags |
| --- | --- | --- |
| Anderes Sprachmodell | `google('gemini-2.5-flash')` | Das Modell liest die Prüfanweisungen und fällt ein Urteil. |
| Entscheidungsmodell | `google.decisionModel('gemini-decision-2')` | Der Decisions-Endpunkt wählt eine der vom SDK vorgegebenen Optionen. |
| Eigener Entscheidungsdienst | Eine Funktion vom Typ `DecisionProvider` | Ihr Adapter ordnet die Dienstantwort einer Auswahlmöglichkeit aus den SDK-Kriterien zu. |

Wählen Sie für Anfragen mit Anhängen und verfügbaren Tools ein Sprachmodell, das die Dateiformate unterstützt. Bei einem reinen Textentscheidungsmodell lehnt das SDK die Anfrage ab, bevor es einen Vorschlag oder eine Antwort erzeugt. Bei drei Stufen können bereits Klassifizierungskosten angefallen sein.

### Was der Prüfer kontrolliert

- Bei Tool-Aufrufen kann der Prüfer Argumente wie sechs Gäste ablehnen, wenn der Nutzer vier angefragt hat. Das SDK überspringt den Aufruf und fordert das Modell auf, den Vorschlag zu korrigieren oder nachzufragen. Das SDK lässt nur eine weitere Prüfung derselben Abfrage zu. Wiederholt das Modell eine abgelehnte Änderung ohne neue Abfrage, fordert das SDK es auf, beim Nutzer nachzufragen oder die verbleibenden Unklarheiten zu erläutern.
- Wenn Tools für Änderungen verfügbar sind, prüft der Prüfer auch, ob erzeugte Antworten fälschlich eine erfolgreiche Änderung melden. Er kann im verbleibenden Rundenbudget eine Korrektur anfordern. Ohne solche Tools entfällt diese Prüfung.

Die Prüfung zählt zum Rundenbudget. Der Prüfer sieht die Argumentbeschreibungen und bei Abfragen mit mehreren Tools die Namen und Felder anderer zulässiger Abfragen. Ein positives Urteil ersetzt bei Änderungen nicht die [Freigabe durch den Nutzer](../typescript/approval.md).


[Entscheidungsendpunkte und Anbieterkonfiguration](typescript-model-providers.md#decision-endpoint-support)
