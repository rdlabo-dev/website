---
title: "Modell-API-Referenz (Python)"
sourceRevision: b256a45aec48b802c48c9cd8acaee6f53fe22fdff0e1c1007166a113ca934b61
---

## Zulässige Werte für `model`

Übergeben Sie das von `create_openai(client)("gpt-4.1")` zurückgegebene Objekt. Die Zeichenkette wählt beim Anbieter ein Modell aus. Der Agent ruft Methoden des resultierenden Objekts auf.

| Argument | Python-Typannotation | Erforderliches Verhalten |
| --- | --- | --- |
| `model` | `object` | Stellen Sie `generate` für Vorschläge und Antworten sowie `review` bereit, wenn dasselbe Objekt die Prüfung übernimmt. Übergeben Sie für das [Routing](#route-questions-by-difficulty) ein Dictionary mit je einem Modell für `routine`, `reasoning` und `advanced`. |
| `reviewer` | `Any` | Stellen Sie `review` über einen Chat-Adapter, einen Entscheidungsadapter oder eine [eigene Implementierung](python-model-providers.md#custom-providers) bereit. |

- [Modellanbieter und unterstützte Funktionen](python-model-providers.md)
- [Dateien und typisierte Antworten](../python/agent.md#attach-images-and-pdfs)
- [Anfragekontext](context.md)

## Fragen nach Schwierigkeit weiterleiten

| Stufe | Beispielanfrage |
| --- | --- |
| `routine` | „Wann öffnet das Restaurant?“ |
| `reasoning` | „Welches Menü ist für sechs Personen einschließlich Bedienung günstiger?“ |
| `advanced` | „Plane drei Abendessen für sechs Gäste mit einem Budget von 300 Dollar. Berücksichtige Allergien und Öffnungszeiten.“ |

### So wählt das SDK ein Modell aus

Sind alle drei Stufen konfiguriert, ruft das SDK für jede neue Frage zusätzlich `routine` auf. Das kostet Zeit und verbraucht Token aus dem Budget. Die Klassifizierung berücksichtigt nur den Fragetext und kann daher Details in früheren Nachrichten, Dateien, Tools oder App-Anweisungen übersehen.

Liefert der Klassifikator ein ungültiges Ergebnis oder wählt er `routine` mit weniger als 80 % Konfidenz, verwendet das SDK `reasoning`.

Das gewählte Modell schlägt Aufrufe vor und formuliert die Antwort. Nach erfolgreicher Abfrage bleibt es beim selben Modell. Erfordert ein Vorschlag eine Korrektur, steigt der nächste Versuch um eine Stufe bis maximal `advanced`. Jede neue Frage startet die Auswahl neu, auch im selben Thread. Freigabe, Ablehnung und Wiederherstellung überspringen die Klassifizierung.

## Prüfer auswählen

### Reihenfolge bei der Prüferauswahl

Bei drei Stufen bezeichnet `model` in der folgenden Liste `routine`. Dieses Modell komprimiert auch den Verlauf. Bei einem Stufenwechsel innerhalb einer Runde bleibt der Prüfer derselbe.

1. Übergeben Sie `reviewer` an `Agent`, ruft das SDK dessen Methode `review` auf.
2. Andernfalls ruft das SDK `model.review` auf.

Das SDK wählt den Prüfer beim Erstellen des Agenten aus. Liefert der Prüfer kein gültiges Urteil, beendet das SDK die Runde ohne Prüferwechsel.

### `reviewer` überschreiben

Lassen Sie `reviewer` für die Standardeinstellung weg. Wählen Sie zum Überschreiben eine der folgenden Optionen.

| Prüfoption | Wert von `reviewer` | Bewertung eines Vorschlags |
| --- | --- | --- |
| Anderes Sprachmodell | `google("gemini-2.5-flash")` | Das Modell liest die Prüfanweisungen und fällt ein Urteil. |
| Entscheidungsmodell | `google.decision_model("gemini-decision-2")` | Der Decisions-Endpunkt wählt eine der vom SDK vorgegebenen Optionen. |

Wählen Sie für Anfragen mit Anhängen und verfügbaren Tools ein Sprachmodell, das die Dateiformate unterstützt. Bei einem reinen Textentscheidungsmodell lehnt das SDK die Anfrage ab, bevor es einen Vorschlag oder eine Antwort erzeugt. Bei drei Stufen können bereits Klassifizierungskosten angefallen sein.

### Was der Prüfer kontrolliert

- Bei Tool-Aufrufen kann der Prüfer Argumente wie sechs Gäste ablehnen, wenn der Nutzer vier angefragt hat. Das SDK überspringt den Aufruf und fordert das Modell auf, den Vorschlag zu korrigieren oder nachzufragen.
- Wenn Tools für Änderungen verfügbar sind, prüft der Prüfer auch, ob erzeugte Antworten fälschlich eine erfolgreiche Änderung melden. Er kann im verbleibenden Rundenbudget eine Korrektur anfordern. Ohne solche Tools entfällt diese Prüfung.

Die Prüfung zählt zum Rundenbudget. Der Prüfer sieht die Argumentbeschreibungen und bei Abfragen mit mehreren Tools die Namen und Felder anderer zulässiger Abfragen. Ein positives Urteil ersetzt bei Änderungen nicht die [Freigabe durch den Nutzer](../python/approval.md).


[Entscheidungsendpunkte und Anbieterkonfiguration](python-model-providers.md#decision-endpoint-support)
