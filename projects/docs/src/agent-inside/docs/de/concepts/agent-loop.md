---
title: "Agent Harness"
sourceRevision: 541dac549d510eb9ed82593611730905b8d561e56681400efd767cb0b0c5b587
---

„Was würde es für vier kosten?“ und „Ändern Sie meine Buchung auf vier Gäste“ können beide die Eingabe `{ "guests": 4 }` ergeben. Beide bestehen die Schemaprüfung. Nur die zweite Anfrage verlangt eine Änderung.

Agent Harness steuert, was das Modell sieht, wann ein vorgeschlagener Toolaufruf ausgeführt wird und wann der Ablauf endet. Eine Buchungsänderung über den integrierten Chat erfordert zwei Entscheidungen.

| Wer entscheidet? | Frage |
| --- | --- |
| Prüfer | Entspricht der Vorschlag des Modells dem Nutzerwunsch? |
| Nutzer | Soll die Buchung auf die vorgeschlagene Gästezahl zum genannten Preis geändert werden? |

Ohne gesonderten Prüfer gleicht meist das Modell, das den Aufruf vorschlägt, diesen selbst mit der Anfrage ab. Direkte Aufrufe und MCP-Aufrufe durchlaufen die Chatprüfung von Agent Inside nicht.

## Einen Toolaufruf prüfen

Angenommen, das Modell schlägt auf „Was würde es für vier kosten?“ eine Änderung der Gästezahl vor. Die Zahl stimmt, doch gefragt war der Preis. Auch wer die Buchung ändern darf, möchte vielleicht nur eine Preisauskunft.

Vor dem Toolaufruf lässt Agent Harness den Vorschlag mit dem Gespräch abgleichen. Bei Ablehnung kann das Modell ein Preistool wählen oder bei einer mehrdeutigen Anfrage nachfragen.

## Freigabe des Nutzers einholen

Betrachten wir nun „Ändern Sie meine Buchung auf vier Gäste“. Der Prüfer kann den Änderungswunsch bestätigen, doch der Nutzer hat den neuen Preis noch nicht gesehen.

Erfordert das Tool eine Freigabe, speichert Agent Harness den Vorschlag und wartet auf die Entscheidung des Nutzers.

```mermaid
flowchart TD
    Offer["Show the current total for four"] --> Choice{"User decision"}
    Choice -->|Reject| Stop["Keep the original booking"]
    Choice -->|Approve| Check{"Do the terms still match?"}
    Check -->|Yes| Save["App checks permissions and terms before updating"]
    Check -->|Terms changed| Offer
```

Steigt der Gesamtpreis während des Lesens von 200 auf 220 $, fragt Agent Harness trotz unveränderter Gästezahl erneut nach. Zum Speichern der freigegebenen Änderung ist kein weiterer Modellaufruf nötig.

## Aussagekraft einer Prüfung

Ein Prüfer kann sich irren. Die App prüft Buchungsinhaber und Verfügbarkeit und kontrolliert Rechte und Bedingungen unmittelbar vor dem Speichern erneut.

Ein Angebot belegt die Antwort „Der Gesamtpreis beträgt 200 $“. Es belegt keine Buchungsänderung. Agenten mit Änderungsfunktionen prüfen auch Antworten. Prüfen Sie zur Bestätigung der Änderung den [Beleg des Buchungsdienstes](../reference/errors.md#when-the-outcome-is-unknown).

Prüfungen kosten Zeit und Tokens und können gültige Vorschläge ablehnen. Die [Benchmarks](benchmarks.md) messen sowohl den Aufgabenerfolg als auch dessen Kosten.
