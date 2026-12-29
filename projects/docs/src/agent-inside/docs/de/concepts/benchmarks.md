---
title: "Benchmarks"
sourceRevision: 67ad63ceee1415f6d9b30132932c58bbef02a3d7c1fa3f74dd02a5d30ff88804
---

Der Assistent nennt den richtigen Lagerbestand für Rot. Wie oft hat er den Bestandsdienst abgefragt?

## Skriptgesteuerte Szenarien

Die [Promptfoo-Regressionstests](../../CONTRIBUTING.md#scripted-regressions) prüfen Antwort und Abfragefolge unabhängig voneinander.

| Szenario | Erwartete Aufrufe |
| --- | --- |
| Der Nutzer nennt Rot | Rot einmal abfragen |
| Der Nutzer nennt keine Farbe | Mit der Bestandsabfrage warten, bis der Nutzer eine Farbe nennt |
| Das Modell schlägt erst eine nicht unterstützte Farbe vor, dann Rot | Ungültige Eingabe ablehnen und den Bestand für Rot einmal abfragen |

Die Skripte geben Antworten und Tokenzahlen vor. Sie testen die Schemavalidierung und die Wiederholungsversuche. Sowohl Rot als auch Blau sind gültige Eingaben. Die Validierung allein erkennt daher nicht, wenn das Modell Blau abfragt, obwohl der Nutzer nach Rot gefragt hat. Die Skripte geben keinen Aufschluss darüber, wie oft einem Modell dieser Fehler unterläuft.

## Toolbeschreibungen

Die [Studie zu Toolbeschreibungen](../../benchmark/tool-descriptions/README.md) vergleicht den Aufgabenerfolg, die Latenz und den Tokenverbrauch je nachdem, welche Details des Schemas das SDK dem Modell vor einer Abfrage zeigt.

## τ-bench text-v1

Für Live-Messungen stellt ein eigener Testläufer dem Vercel AI SDK, dem Standardagenten von τ-bench und Agent Inside dieselben Aufgaben. Das offizielle Auswertungsprogramm vergibt die Punkte. Das optionale Testziel `router-agent` misst den Zusatzaufwand für die Klassifizierung mit demselben Modell auf allen drei Stufen.

### Ergebnisse lesen

Der [Bericht vom Dezember 2026](../../benchmark/results.md) vergleicht zwei Entwicklungsstände von Agent Inside anhand derselben 900 Aufgaben mit dem Standardagenten von τ-bench, Mastra, dem Vercel AI SDK und dem OpenAI Agents SDK.

Damals übernahm unser Adapter für das Vercel AI SDK nur den letzten Schritt in die nächste Runde. Inzwischen behält er alle Schritte einschließlich früherer Tool-Ergebnisse bei. Wie sich das auf die Punktzahl auswirkt, ist unbekannt.

Vergleichen Sie in `comparison.json` Erfolge und Rückschritte bei denselben Aufgaben. Berücksichtigen Sie neben dem Erfolg Tokenverbrauch, Dauer und geschätzte Agentenkosten. Fehlende Messwerte gelten als unbekannt. Die Kosten für Simulator und Bewertungsmodell werden separat berechnet.

### Durchlauf reproduzieren

[Richten Sie die Umgebung mit festgelegten Versionen ein](../../benchmark/README.md) und prüfen Sie mit `npm run benchmark` Agenten, Modelle und Aufgabenanzahl. Nur ein [Live-Vergleich](../../benchmark/README.md#paid-comparison) verursacht Modellkosten. Vergleichen Sie innerhalb desselben Profils und bewahren Sie Versionen und Testprotokolle auf.

### Einschränkungen

Nur der Simulator führt Vorgänge aus. Der Adapter stellt jeden Vorgang als Abfrage bereit. Deshalb kann dieser Benchmark weder Nutzerfreigaben noch Wiederherstellung oder Autorisierung messen. [Separate Tests](../../CONTRIBUTING.md#approval-and-recovery) decken diese Fälle ab.
