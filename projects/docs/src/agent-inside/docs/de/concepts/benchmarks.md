---
title: "Benchmarks"
sourceRevision: db537bdb3f6f48c0746d228ecbad05ffd7e2ef4f26b3f5716f5e4f2acc1c2588
---

Ein Kunde korrigiert „blau“ zu „rot“. Der Assistent meldet den richtigen Bestand. Hat er auch das falsche Produkt abgefragt?

## Skriptgesteuerte Prüfungen

[Regressionstests mit Promptfoo](../../CONTRIBUTING.md#scripted-regressions) prüfen Antwort und Reihenfolge der Abfragen getrennt.

| Fall | Erwartete Aufrufe |
| --- | --- |
| Der Kunde fragt nach Rot | Eine Abfrage für Rot |
| Die Farbe fehlt | Keine Abfrage bis zur Klärung durch den Kunden |
| Das Modell schlägt nach der Korrektur auf Rot Blau vor | Blau ablehnen und Rot abfragen |

Diese Prüfungen verwenden vorgegebene Antworten und simulierte Tokenzahlen. Sie zeigen, wie der Agent Harness mit einem bekannten Fehler umgeht. Wie häufig ein Modell diesen Fehler macht, lässt sich daraus nicht ableiten.

## τ-bench text-v1

Der Live-Vergleich nutzt den offiziellen Evaluator mit eigener Orchestrierung. Er führt das Vercel AI SDK, den Standardagenten von τ-bench und Agent Inside mit derselben Aufgabenauswahl aus. Um die Tool-Prüfung isoliert zu betrachten, vergleichen Sie Agent Inside mit einer Variante, die lokal alle Vorschläge akzeptiert.

### Ergebnisse auswerten

Vergleichen Sie Erfolge und Regressionen paarweise in `comparison.json`. Prüfen Sie neben den Aufgabenergebnissen Tokenverbrauch, Laufzeit und geschätzte Agentenkosten. Fehlende Messwerte sind unbekannt. Kosten für Simulator und Bewertungsmodell werden separat ausgewiesen.

### Durchlauf reproduzieren

Folgen Sie der [Einrichtung mit festen Versionen](../../benchmark/README.md). Mit `npm run benchmark` sehen Sie Ziele, Modelle und Aufgabenanzahl vorab. Nur [Live-Tests](../../benchmark/README.md#paid-comparison) verursachen Modellkosten. Vergleichen Sie Ziele innerhalb eines Profils und bewahren Sie Versionen und Testprotokolle auf.

### Grenzen

Nur der Simulator führt Vorgänge aus. Der Adapter bietet sie als Lesezugriffe an. Daher kann dieser Vergleich menschliche Freigabe, Wiederherstellung, Autorisierung und Antwortprüfung nicht messen. Dafür gibt es [separate Tests](../../CONTRIBUTING.md#approval-and-recovery).
