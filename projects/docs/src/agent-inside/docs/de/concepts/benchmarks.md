---
title: "Benchmarks"
sourceRevision: 8566fed55f51948f670e7a0add052137a508154984bb1cc34f15bcc791ca6e3c
---

Ein Nutzer korrigiert „blau“ zu „rot“ und der Assistent nennt den richtigen Bestand für Rot. Hat er dabei auch Blau abgefragt?

## Skriptgesteuerte Szenarien

Die [Promptfoo-Regressionstests](../../CONTRIBUTING.md#scripted-regressions) prüfen Antwort und Abfragefolge unabhängig voneinander.

| Szenario | Erwartete Aufrufe |
| --- | --- |
| Der Nutzer nennt Rot | Rot einmal abfragen |
| Der Nutzer nennt keine Farbe | Mit der Bestandsabfrage warten, bis der Nutzer eine Farbe nennt |
| Das Modell schlägt nach der Korrektur zu Rot Blau vor | Blau ablehnen und Rot abfragen |

Die Skripte liefern feste Antworten und Tokenzahlen. Sie zeigen, wie Agent Harness bekannte Fehler behandelt. Wie oft ein Modell diese Fehler macht, bleibt offen.

## τ-bench text-v1

Für Live-Messungen stellt ein eigener Testlauf dem Vercel AI SDK, dem Standardagenten von τ-bench und Agent Inside dieselben Aufgaben. Der offizielle Evaluator bewertet die Ergebnisse. Vergleichen Sie Agent Inside zur isolierten Betrachtung der Toolprüfung mit einer Konfiguration, die jeden Vorschlag lokal akzeptiert.

### Ergebnisse lesen

Vergleichen Sie in `comparison.json` Erfolge und Rückschritte bei denselben Aufgaben. Berücksichtigen Sie neben dem Erfolg Tokenverbrauch, Dauer und geschätzte Agentenkosten. Fehlende Messwerte gelten als unbekannt. Die Kosten für Simulator und Bewertungsmodell werden separat berechnet.

### Durchlauf reproduzieren

[Richten Sie die Umgebung mit festgelegten Versionen ein](../../benchmark/README.md) und prüfen Sie mit `npm run benchmark` Agenten, Modelle und Aufgabenanzahl. Nur ein [Live-Vergleich](../../benchmark/README.md#paid-comparison) verursacht Modellkosten. Vergleichen Sie innerhalb desselben Profils und bewahren Sie Versionen und Testprotokolle auf.

### Einschränkungen

Nur der Simulator führt Vorgänge aus. Der Adapter stellt jeden Vorgang als Abfrage bereit. Daher misst dieser Benchmark weder Nutzerfreigabe noch Wiederherstellung, Autorisierung oder Antwortprüfung. Dafür gibt es [separate Tests](../../CONTRIBUTING.md#approval-and-recovery).
