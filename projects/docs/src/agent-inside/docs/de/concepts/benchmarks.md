---
title: "Benchmarks"
sourceRevision: 583643777d797c3aa3e12242102472af96ba131ac22bd5e0cce457395c33a42a
---

Verhindert die Prüfung eines vorgeschlagenen Aufrufs genug Fehler, um eine weitere Modellanfrage zu rechtfertigen? Vergleichen Sie Aufgabenergebnisse, Tokenverbrauch und Laufzeit unter gleichen Bedingungen.

## Skriptgesteuerte Prüfungen

Ein Kunde korrigiert „blau“ zu „rot“. Eine korrekte Endantwort kann eine unnötige Abfrage des blauen Bestands verdecken. [Regressionstests mit Promptfoo](../../BUILD.md#scripted-regressions-and-playground) prüfen Antwort und Aufrufe. Synthetische Tokenzahlen dienen nur zum Testen der Abrechnung.

## τ-bench text-v1

Der [Vergleich](../../BUILD.md#performance-on-τ-bench-text-v1) verwendet den offiziellen Evaluator mit eigener Orchestrierung. Er vergleicht Agent Inside, das Vercel AI SDK und den Standardagenten von τ-bench. Eine separate Variante akzeptiert alle vorgeschlagenen Aufrufe, um die Wirkung der Tool-Prüfung isoliert zu messen.

Der Simulator führt alle Vorgänge aus. Antwortprüfung, Hostautorisierung, menschliche Freigabe und Wiederherstellung werden in separaten Tests geprüft und sind hier nicht enthalten.

Nach der Einrichtung zeigt `npm run benchmark` eine Vorschau der Konfiguration. [Live-Tests](../../BUILD.md#paid-comparison) erfordern eine ausdrückliche Aktivierung und verursachen Kosten.
